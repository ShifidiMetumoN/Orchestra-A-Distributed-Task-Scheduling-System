import { jobRepository } from '../../db/repositories/job.repository.js';
import { jobRunRepository } from '../../db/repositories/job-run.repository.js';
import { auditRepository } from '../../db/repositories/audit.repository.js';
import { dispatchJob, scheduleRepeatableJob, removeRepeatableJob } from '../../queue/producer.js';
import { generateId } from '../../core/utils.js';
import { JobStatus, JobPriority } from '../../core/types.js';
import type { Job, JobRun, PaginatedResponse, JobQueuePayload } from '../../core/types.js';
import type { CreateJobInput, ListJobsQuery } from '../../core/dto.js';
import { NotFoundError, JobNotCancellableError } from '../../core/errors.js';
import { metricsCollector } from '../../metrics/metrics.js';
import { createLogger } from '../../core/logger.js';

const logger = createLogger('job-service');

export class JobService {
    // ─── Submit a new job ───────────────────────────────────────────────────

    async createJob(input: CreateJobInput): Promise<Job> {
        const id = generateId();
        const hasCron = !!input.cronExpression;
        const hasScheduledAt = !!input.scheduledAt;

        const status = hasCron
            ? JobStatus.SCHEDULED
            : hasScheduledAt
                ? JobStatus.SCHEDULED
                : JobStatus.PENDING;

        const job = await jobRepository.create({
            id,
            name: input.name,
            type: input.type,
            payload: input.payload,
            priority: input.priority,
            cronExpression: input.cronExpression ?? null,
            maxRetries: input.retryPolicy?.maxRetries ?? 3,
            backoffMs: input.retryPolicy?.backoffMs ?? 1000,
            timeoutMs: input.timeoutMs ?? 300000,
            status,
            scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
        });

        // Dispatch to queue
        if (hasCron) {
            await scheduleRepeatableJob(
                id,
                input.type,
                input.payload,
                input.cronExpression!,
                input.priority as JobPriority,
            );
        } else {
            const delay = hasScheduledAt
                ? Math.max(0, new Date(input.scheduledAt!).getTime() - Date.now())
                : 0;

            const queuePayload: JobQueuePayload = {
                jobId: id,
                type: input.type,
                payload: input.payload,
                attempt: 0,
                maxRetries: input.retryPolicy?.maxRetries ?? 3,
                backoffMs: input.retryPolicy?.backoffMs ?? 1000,
                timeoutMs: input.timeoutMs ?? 300000,
            };

            await dispatchJob(queuePayload, input.priority as JobPriority, delay);
        }

        // Audit log
        await auditRepository.create({
            entityType: 'job',
            entityId: id,
            action: 'created',
            details: { name: input.name, type: input.type, priority: input.priority },
        });

        metricsCollector.jobSubmitted(input.type, input.priority);
        logger.info('Job created', { jobId: id, name: input.name, type: input.type });

        return job;
    }

    // ─── Get job by ID ──────────────────────────────────────────────────────

    async getJob(id: string): Promise<Job> {
        const job = await jobRepository.findById(id);
        if (!job) {
            throw new NotFoundError('Job', id);
        }
        return job;
    }

    // ─── List jobs ──────────────────────────────────────────────────────────

    async listJobs(query: ListJobsQuery): Promise<PaginatedResponse<Job>> {
        return jobRepository.list(query);
    }

    // ─── Cancel a job ───────────────────────────────────────────────────────

    async cancelJob(id: string): Promise<Job> {
        const job = await jobRepository.findById(id);
        if (!job) {
            throw new NotFoundError('Job', id);
        }

        const cancellable: JobStatus[] = [JobStatus.PENDING, JobStatus.SCHEDULED, JobStatus.RETRYING];
        if (!cancellable.includes(job.status)) {
            throw new JobNotCancellableError(id, job.status);
        }

        // Remove from queue if it's a cron job
        if (job.cronExpression) {
            await removeRepeatableJob(job.type, job.cronExpression);
        }

        const updated = await jobRepository.updateStatus(id, JobStatus.CANCELLED, {
            completedAt: new Date(),
        });

        await auditRepository.create({
            entityType: 'job',
            entityId: id,
            action: 'cancelled',
            details: { previousStatus: job.status },
        });

        metricsCollector.jobCancelled();
        logger.info('Job cancelled', { jobId: id });

        return updated!;
    }

    // ─── Get job runs ──────────────────────────────────────────────────────

    async getJobRuns(jobId: string): Promise<JobRun[]> {
        const job = await jobRepository.findById(jobId);
        if (!job) {
            throw new NotFoundError('Job', jobId);
        }
        return jobRunRepository.findByJobId(jobId);
    }
}

export const jobService = new JobService();
