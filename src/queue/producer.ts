import { Queue } from 'bullmq';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { createRedisConnection } from './connection.js';
import type { JobQueuePayload } from '../core/types.js';
import { PRIORITY_WEIGHT, type JobPriority } from '../core/types.js';

const logger = createLogger('queue-producer');

let _queue: Queue | null = null;

export function getQueue(): Queue {
    if (!_queue) {
        _queue = new Queue(config.queue.name, {
            connection: createRedisConnection(),
            defaultJobOptions: {
                removeOnComplete: { age: 86400, count: 1000 }, // keep 24h or 1000 jobs
                removeOnFail: { age: 604800, count: 5000 },    // keep 7 days or 5000 fails
            },
        });
        logger.info(`Queue initialized: ${config.queue.name}`);
    }
    return _queue;
}

// ─── Dispatch a one-time job ────────────────────────────────────────────────

export async function dispatchJob(
    payload: JobQueuePayload,
    priority: JobPriority,
    delay?: number,
): Promise<void> {
    const queue = getQueue();

    await queue.add(payload.type, payload, {
        jobId: payload.jobId,
        priority: PRIORITY_WEIGHT[priority],
        delay: delay || 0,
        attempts: payload.maxRetries + 1,
        backoff: {
            type: 'exponential',
            delay: payload.backoffMs,
        },
    });

    logger.info('Job dispatched to queue', {
        jobId: payload.jobId,
        type: payload.type,
        priority,
        delay: delay || 0,
    });
}

// ─── Schedule a repeatable (cron) job ───────────────────────────────────────

export async function scheduleRepeatableJob(
    jobId: string,
    type: string,
    payload: Record<string, unknown>,
    cronExpression: string,
    priority: JobPriority,
): Promise<void> {
    const queue = getQueue();

    await queue.add(
        type,
        { jobId, type, payload, attempt: 1, maxRetries: 3, backoffMs: 1000, timeoutMs: config.queue.defaultTimeoutMs } satisfies JobQueuePayload,
        {
            repeat: { pattern: cronExpression },
            priority: PRIORITY_WEIGHT[priority],
            jobId: `cron:${jobId}`,
        },
    );

    logger.info('Repeatable job scheduled', { jobId, type, cronExpression });
}

// ─── Remove a repeatable job ────────────────────────────────────────────────

export async function removeRepeatableJob(
    type: string,
    cronExpression: string,
): Promise<boolean> {
    const queue = getQueue();
    return queue.removeRepeatable(type, { pattern: cronExpression });
}

// ─── Close queue ────────────────────────────────────────────────────────────

export async function closeQueue(): Promise<void> {
    if (_queue) {
        await _queue.close();
        _queue = null;
        logger.info('Queue closed');
    }
}
