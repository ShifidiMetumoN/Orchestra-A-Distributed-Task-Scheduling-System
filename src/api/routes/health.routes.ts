import { Router } from 'express';
import { testConnection } from '../../db/pool.js';
import { testRedisConnection } from '../../queue/connection.js';
import type { HealthResponse } from '../../core/dto.js';

const router = Router();
const startTime = Date.now();

// GET /health — Basic health check
router.get('/health', async (_req, res) => {
    const [dbOk, redisOk] = await Promise.all([testConnection(), testRedisConnection()]);

    const status = dbOk && redisOk ? 'healthy' : dbOk || redisOk ? 'degraded' : 'unhealthy';
    const statusCode = status === 'healthy' ? 200 : status === 'degraded' ? 200 : 503;

    const response: HealthResponse = {
        status,
        version: '1.0.0',
        uptime: Math.floor((Date.now() - startTime) / 1000),
        timestamp: new Date().toISOString(),
        services: {
            database: dbOk ? 'connected' : 'disconnected',
            redis: redisOk ? 'connected' : 'disconnected',
        },
    };

    res.status(statusCode).json(response);
});

// GET /ready — Readiness probe (for Kubernetes / load balancers)
router.get('/ready', async (_req, res) => {
    const [dbOk, redisOk] = await Promise.all([testConnection(), testRedisConnection()]);

    if (dbOk && redisOk) {
        res.status(200).json({ ready: true });
    } else {
        res.status(503).json({ ready: false, database: dbOk, redis: redisOk });
    }
});

export default router;
