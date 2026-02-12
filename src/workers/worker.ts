import os from 'node:os';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { generateId } from '../core/utils.js';
import { workerRepository } from '../db/repositories/worker.repository.js';
import { startConsumer, stopConsumer } from '../queue/consumer.js';
import { startQueueEvents, stopQueueEvents } from '../queue/events.js';
import { closePool } from '../db/pool.js';
import { closeRedisConnection } from '../queue/connection.js';
import { metricsCollector } from '../metrics/metrics.js';

const logger = createLogger('worker');

export class WorkerProcess {
    private workerId: string;
    private heartbeatInterval: NodeJS.Timeout | null = null;
    private isShuttingDown = false;

    constructor() {
        this.workerId = generateId();
    }

    async start(): Promise<void> {
        logger.info('Starting worker process', {
            workerId: this.workerId,
            hostname: os.hostname(),
            pid: process.pid,
            concurrency: config.worker.concurrency,
        });

        // Register worker in database
        await workerRepository.register({
            id: this.workerId,
            hostname: os.hostname(),
            pid: process.pid,
            maxConcurrency: config.worker.concurrency,
        });

        // Start heartbeat
        this.startHeartbeat();

        // Start BullMQ consumer
        startConsumer(this.workerId, config.worker.concurrency);

        // Start queue events listener
        startQueueEvents();

        // Setup graceful shutdown
        this.setupShutdown();

        logger.info(`Worker ${this.workerId} is ready and listening for jobs`);
    }

    private startHeartbeat(): void {
        this.heartbeatInterval = setInterval(async () => {
            try {
                await workerRepository.heartbeat(this.workerId, 0); // TODO: track actual load
                metricsCollector.setWorkerLoad(this.workerId, 0);
            } catch (error) {
                logger.error('Heartbeat failed', { error: (error as Error).message });
            }
        }, config.worker.heartbeatIntervalMs);

        logger.debug('Heartbeat started', { intervalMs: config.worker.heartbeatIntervalMs });
    }

    private setupShutdown(): void {
        const shutdown = async (signal: string) => {
            if (this.isShuttingDown) return;
            this.isShuttingDown = true;

            logger.info(`Worker received ${signal}. Graceful shutdown starting...`);

            // Stop heartbeat
            if (this.heartbeatInterval) {
                clearInterval(this.heartbeatInterval);
            }

            // Mark worker as draining then offline
            try {
                await workerRepository.updateStatus(this.workerId, 'draining' as never);
            } catch {
                // Best effort
            }

            // Stop consuming new jobs (let in-progress finish)
            await stopConsumer();
            await stopQueueEvents();

            // Mark offline
            try {
                await workerRepository.markOffline(this.workerId);
            } catch {
                // Best effort
            }

            // Close connections
            await closePool();
            await closeRedisConnection();

            logger.info('Worker shutdown complete');
            process.exit(0);
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }
}
