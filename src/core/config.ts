import dotenv from 'dotenv';
dotenv.config();

export const config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    logLevel: process.env.LOG_LEVEL || 'info',

    database: {
        url: process.env.DATABASE_URL || 'postgresql://orchestra:orchestra@localhost:5432/orchestra',
        poolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
        poolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),
    },

    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
    },

    worker: {
        concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5', 10),
        heartbeatIntervalMs: parseInt(process.env.WORKER_HEARTBEAT_INTERVAL_MS || '15000', 10),
        staleThresholdMs: parseInt(process.env.WORKER_STALE_THRESHOLD_MS || '60000', 10),
    },

    queue: {
        name: process.env.QUEUE_NAME || 'orchestra-jobs',
        defaultTimeoutMs: parseInt(process.env.QUEUE_DEFAULT_TIMEOUT_MS || '300000', 10),
    },

    metrics: {
        enabled: process.env.METRICS_ENABLED === 'true',
    },
} as const;
