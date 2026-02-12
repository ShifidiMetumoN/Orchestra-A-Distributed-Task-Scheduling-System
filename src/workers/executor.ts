import { createLogger } from '../core/logger.js';
import { getHandler } from './handlers/index.js';

const logger = createLogger('executor');

export async function executeJob(
    type: string,
    payload: Record<string, unknown>,
    timeoutMs: number,
): Promise<Record<string, unknown>> {
    const handler = getHandler(type);

    if (!handler) {
        throw new Error(`No handler registered for job type: ${type}`);
    }

    // Execute with timeout
    const result = await Promise.race([
        handler(payload),
        new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Job timed out after ${timeoutMs}ms`)), timeoutMs),
        ),
    ]);

    logger.info('Job executed successfully', { type });
    return result;
}
