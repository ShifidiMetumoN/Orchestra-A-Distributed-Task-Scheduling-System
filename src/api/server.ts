import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from '../core/config.js';
import { createLogger } from '../core/logger.js';
import { requestLogger } from './middleware/request-logger.js';
import { errorHandler } from './middleware/error-handler.js';
import { registry } from '../metrics/metrics.js';
import jobRoutes from './routes/job.routes.js';
import workerRoutes from './routes/worker.routes.js';
import healthRoutes from './routes/health.routes.js';

const logger = createLogger('api-server');

// ─── Create Express App ─────────────────────────────────────────────────────

const app = express();

// ─── Global Middleware ──────────────────────────────────────────────────────

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);

// ─── Health / Readiness (no prefix) ─────────────────────────────────────────

app.use('/', healthRoutes);

// ─── Prometheus Metrics Endpoint ────────────────────────────────────────────

app.get('/metrics', async (_req, res) => {
    try {
        res.set('Content-Type', registry.contentType);
        res.end(await registry.metrics());
    } catch {
        res.status(500).end();
    }
});

// ─── API Routes ─────────────────────────────────────────────────────────────

app.use('/api/v1/jobs', jobRoutes);
app.use('/api/v1/workers', workerRoutes);

// ─── 404 Handler ────────────────────────────────────────────────────────────

app.use((_req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: 'The requested endpoint does not exist',
        },
    });
});

// ─── Error Handler ──────────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Start Server ───────────────────────────────────────────────────────────

const server = app.listen(config.port, () => {
    logger.info(`Orchestra API Server running on port ${config.port}`, {
        environment: config.env,
        port: config.port,
    });
});

// ─── Graceful Shutdown ──────────────────────────────────────────────────────

async function shutdown(signal: string) {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);

    server.close(async () => {
        logger.info('HTTP server closed');

        const { closePool } = await import('../db/pool.js');
        const { closeRedisConnection } = await import('../queue/connection.js');

        await closePool();
        await closeRedisConnection();

        logger.info('All connections closed. Exiting.');
        process.exit(0);
    });

    // Force exit after 30s
    setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
    }, 30000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default app;
