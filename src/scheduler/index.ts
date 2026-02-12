import { schedulerService } from './scheduler.js';
import { createLogger } from '../core/logger.js';
import { closePool } from '../db/pool.js';
import { closeRedisConnection } from '../queue/connection.js';
import { closeQueue } from '../queue/producer.js';

const logger = createLogger('scheduler-entry');

async function main() {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  Orchestra Scheduler Service Starting...');
    logger.info('═══════════════════════════════════════════════════');

    await schedulerService.start();

    // Graceful shutdown
    const shutdown = async (signal: string) => {
        logger.info(`Scheduler received ${signal}. Shutting down...`);
        await schedulerService.stop();
        await closeQueue();
        await closePool();
        await closeRedisConnection();
        logger.info('Scheduler shutdown complete');
        process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
    logger.error('Scheduler failed to start', { error: err.message, stack: err.stack });
    process.exit(1);
});
