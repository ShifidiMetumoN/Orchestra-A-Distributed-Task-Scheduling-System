import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { jobRepository } from '../db/repositories/job.repository.js';
import { workerRepository } from '../db/repositories/worker.repository.js';
import { dispatchJob } from '../queue/producer.js';
import { JobStatus, type JobQueuePayload, type JobPriority } from '../core/types.js';
import { metricsCollector } from '../metrics/metrics.js';

const logger = createLogger('scheduler');

export class SchedulerService {
    private pollInterval: NodeJS.Timeout | null = null;
    private staleCheckInterval: NodeJS.Timeout | null = null;
    private isRunning = false;

    async start(): Promise<void> {
        if (this.isRunning) return;
        this.isRunning = true;

        logger.info('Scheduler service started');

        // Poll for scheduled jobs every 5 seconds
        this.pollInterval = setInterval(() => this.pollScheduledJobs(), 5000);

        // Check for stale workers every 30 seconds
        this.staleCheckInterval = setInterval(() => this.checkStaleWorkers(), 30000);

        // Run immediately on start
        await this.pollScheduledJobs();
        await this.checkStaleWorkers();
    }

    async stop(): Promise<void> {
        this.isRunning = false;
        if (this.pollInterval) clearInterval(this.pollInterval);
        if (this.staleCheckInterval) clearInterval(this.staleCheckInterval);
        logger.info('Scheduler service stopped');
    }

    private async pollScheduledJobs(): Promise<void> {
        try {
            const jobs = await jobRepository.findScheduledJobs();

            for (const job of jobs) {
                const payload: JobQueuePayload = {
                    jobId: job.id,
                    type: job.type,
                    payload: job.payload,
                    attempt: job.retryCount,
                    maxRetries: job.maxRetries,
                    backoffMs: job.backoffMs,
                    timeoutMs: job.timeoutMs,
                };

                await dispatchJob(payload, job.priority as JobPriority);
                await jobRepository.updateStatus(job.id, JobStatus.PENDING);

                logger.info('Dispatched scheduled job', { jobId: job.id, type: job.type });
            }

            if (jobs.length > 0) {
                logger.debug(`Dispatched ${jobs.length} scheduled job(s)`);
            }
        } catch (error) {
            logger.error('Error polling scheduled jobs', { error: (error as Error).message });
        }
    }

    private async checkStaleWorkers(): Promise<void> {
        try {
            const stale = await workerRepository.findStaleWorkers(config.worker.staleThresholdMs);

            for (const worker of stale) {
                await workerRepository.markOffline(worker.id);
                logger.warn('Marked stale worker as offline', {
                    workerId: worker.id,
                    hostname: worker.hostname,
                    lastHeartbeat: worker.lastHeartbeat.toISOString(),
                });
            }

            // Update active worker count metric
            const active = await workerRepository.listActive();
            metricsCollector.setActiveWorkers(active.length);
        } catch (error) {
            logger.error('Error checking stale workers', { error: (error as Error).message });
        }
    }
}

export const schedulerService = new SchedulerService();
