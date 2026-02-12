import { workerRepository } from '../../db/repositories/worker.repository.js';
import { config } from '../../core/config.js';
import { metricsCollector } from '../../metrics/metrics.js';
import { createLogger } from '../../core/logger.js';
import type { Worker } from '../../core/types.js';

const logger = createLogger('worker-service');

export class WorkerService {
    async listWorkers(): Promise<Worker[]> {
        const workers = await workerRepository.listActive();
        metricsCollector.setActiveWorkers(workers.length);
        return workers;
    }

    async cleanupStaleWorkers(): Promise<number> {
        const stale = await workerRepository.findStaleWorkers(config.worker.staleThresholdMs);

        for (const worker of stale) {
            await workerRepository.markOffline(worker.id);
            logger.warn('Marked stale worker as offline', {
                workerId: worker.id,
                hostname: worker.hostname,
                lastHeartbeat: worker.lastHeartbeat.toISOString(),
            });
        }

        if (stale.length > 0) {
            logger.info(`Cleaned up ${stale.length} stale worker(s)`);
        }

        return stale.length;
    }
}

export const workerService = new WorkerService();
