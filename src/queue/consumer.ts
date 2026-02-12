import { Worker as BullWorker, type Job as BullJob } from 'bullmq';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { createRedisConnection } from './connection.js';
import type { JobQueuePayload } from '../core/types.js';
import { JobStatus } from '../core/types.js';
import { jobRepository } from '../db/repositories/job.repository.js';
import { jobRunRepository } from '../db/repositories/job-run.repository.js';
import { generateId } from '../core/utils.js';
import { executeJob } from '../workers/executor.js';
import { metricsCollector } from '../metrics/metrics.js';

const logger = createLogger('queue-consumer');

let _worker: BullWorker | null = null;

export function startConsumer(workerId: string, concurrency?: number): BullWorker {
    if (_worker) {
        return _worker;
    }

    _worker = new BullWorker<JobQueuePayload>(
        config.queue.name,
        async (bullJob: BullJob<JobQueuePayload>) => {
            const { jobId, type, payload, timeoutMs } = bullJob.data;
            const attempt = bullJob.attemptsMade + 1;
            const startTime = Date.now();

            logger.info('Processing job', { jobId, type, attempt, worker: workerId });

            // Create job run record
            const runId = generateId();
            await jobRunRepository.create({
                id: runId,
                jobId,
                workerId,
                attempt,
            });

            // Update job status to RUNNING
            await jobRepository.updateStatus(jobId, JobStatus.RUNNING, {
                startedAt: new Date(),
            });

            try {
                // Execute the job with timeout
                const result = await executeJob(type, payload, timeoutMs);
                const durationMs = Date.now() - startTime;

                // Mark run as completed
                await jobRunRepository.complete(runId, result, durationMs);

                // Update job status
                await jobRepository.updateStatus(jobId, JobStatus.COMPLETED, {
                    completedAt: new Date(),
                });

                metricsCollector.jobCompleted(type, durationMs);
                logger.info('Job completed', { jobId, type, durationMs });

                return result;
            } catch (error) {
                const durationMs = Date.now() - startTime;
                const errorMessage = error instanceof Error ? error.message : String(error);

                // Mark run as failed
                await jobRunRepository.fail(runId, errorMessage, durationMs);

                // Check if this was the last attempt
                const maxAttempts = bullJob.opts.attempts || 1;
                if (attempt >= maxAttempts) {
                    await jobRepository.updateStatus(jobId, JobStatus.FAILED, {
                        completedAt: new Date(),
                        retryCount: attempt,
                    });
                    metricsCollector.jobFailed(type);
                    logger.error('Job permanently failed', { jobId, type, attempt, error: errorMessage });
                } else {
                    await jobRepository.updateStatus(jobId, JobStatus.RETRYING, {
                        retryCount: attempt,
                    });
                    metricsCollector.jobRetried(type);
                    logger.warn('Job will be retried', { jobId, type, attempt, maxAttempts });
                }

                throw error; // Let BullMQ handle the retry
            }
        },
        {
            connection: createRedisConnection(),
            concurrency: concurrency || config.worker.concurrency,
            limiter: {
                max: 100,
                duration: 60000, // 100 jobs per minute max
            },
        },
    );

    _worker.on('error', (err: Error) => {
        logger.error('Worker error', { error: err.message });
    });

    logger.info('Queue consumer started', {
        queue: config.queue.name,
        concurrency: concurrency || config.worker.concurrency,
        workerId,
    });

    return _worker;
}

export async function stopConsumer(): Promise<void> {
    if (_worker) {
        await _worker.close();
        _worker = null;
        logger.info('Queue consumer stopped');
    }
}
