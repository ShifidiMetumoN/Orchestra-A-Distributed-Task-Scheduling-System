import { WorkerProcess } from './worker.js';
import { createLogger } from '../core/logger.js';

const logger = createLogger('worker-entry');

async function main() {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  Orchestra Worker Service Starting...');
    logger.info('═══════════════════════════════════════════════════');

    const worker = new WorkerProcess();
    await worker.start();
}

main().catch((err) => {
    logger.error('Worker failed to start', { error: err.message, stack: err.stack });
    process.exit(1);
});
