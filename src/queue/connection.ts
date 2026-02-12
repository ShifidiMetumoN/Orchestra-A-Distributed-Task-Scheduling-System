import { Redis } from 'ioredis';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';

const logger = createLogger('redis');

export function createRedisConnection(): Redis {
    const connection = new Redis({
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
        maxRetriesPerRequest: null, // Required for BullMQ
        enableReadyCheck: false,
        retryStrategy(times: number) {
            const delay = Math.min(times * 200, 5000);
            logger.warn(`Redis reconnecting in ${delay}ms (attempt ${times})`);
            return delay;
        },
    });

    connection.on('connect', () => logger.info('Redis connected'));
    connection.on('error', (err) => logger.error('Redis error', { error: err.message }));

    return connection;
}

// Shared connection instance
let _connection: Redis | null = null;

export function getRedisConnection(): Redis {
    if (!_connection) {
        _connection = createRedisConnection();
    }
    return _connection;
}

export async function closeRedisConnection(): Promise<void> {
    if (_connection) {
        await _connection.quit();
        _connection = null;
        logger.info('Redis connection closed');
    }
}

export async function testRedisConnection(): Promise<boolean> {
    try {
        const conn = getRedisConnection();
        const pong = await conn.ping();
        return pong === 'PONG';
    } catch {
        return false;
    }
}
