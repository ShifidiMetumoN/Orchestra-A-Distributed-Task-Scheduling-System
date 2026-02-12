import { QueueEvents } from 'bullmq';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { createRedisConnection } from './connection.js';

const logger = createLogger('queue-events');

let _events: QueueEvents | null = null;

export function startQueueEvents(): QueueEvents {
    if (_events) return _events;

    _events = new QueueEvents(config.queue.name, {
        connection: createRedisConnection(),
    });

    _events.on('waiting', ({ jobId }: { jobId: string }) => {
        logger.debug('Job waiting in queue', { jobId });
    });

    _events.on('active', ({ jobId }: { jobId: string }) => {
        logger.debug('Job active', { jobId });
    });

    _events.on('completed', ({ jobId, returnvalue }: { jobId: string; returnvalue: string }) => {
        logger.debug('Job completed via event', { jobId, returnvalue });
    });

    _events.on('failed', ({ jobId, failedReason }: { jobId: string; failedReason: string }) => {
        logger.warn('Job failed via event', { jobId, failedReason });
    });

    _events.on('stalled', ({ jobId }: { jobId: string }) => {
        logger.error('Job stalled', { jobId });
    });

    logger.info('Queue events listener started');
    return _events;
}

export async function stopQueueEvents(): Promise<void> {
    if (_events) {
        await _events.close();
        _events = null;
        logger.info('Queue events listener stopped');
    }
}
