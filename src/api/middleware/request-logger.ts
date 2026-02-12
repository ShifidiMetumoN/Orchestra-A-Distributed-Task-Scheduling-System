import type { Request, Response, NextFunction } from 'express';
import { createLogger } from '../../core/logger.js';
import { metricsCollector } from '../../metrics/metrics.js';

const logger = createLogger('http');

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();

    res.on('finish', () => {
        const durationMs = Date.now() - start;
        const route = req.route?.path || req.path;

        logger.info('HTTP request', {
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            durationMs,
            contentLength: res.get('content-length'),
            userAgent: req.get('user-agent'),
        });

        metricsCollector.httpRequest(req.method, route, res.statusCode, durationMs);
    });

    next();
}
