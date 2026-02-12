import pg from 'pg';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';

const logger = createLogger('database');

export const pool = new pg.Pool({
    connectionString: config.database.url,
    min: config.database.poolMin,
    max: config.database.poolMax,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

pool.on('connect', () => {
    logger.debug('New database connection established');
});

pool.on('error', (err) => {
    logger.error('Unexpected database pool error', { error: err.message });
});

export async function testConnection(): Promise<boolean> {
    try {
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        logger.info('Database connection verified');
        return true;
    } catch (error) {
        logger.error('Database connection failed', { error: (error as Error).message });
        return false;
    }
}

export async function closePool(): Promise<void> {
    await pool.end();
    logger.info('Database pool closed');
}
