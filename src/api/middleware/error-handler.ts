import type { Request, Response, NextFunction } from 'express';
import { AppError, ValidationError } from '../../core/errors.js';
import { createLogger } from '../../core/logger.js';

const logger = createLogger('error-handler');

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
    if (err instanceof ValidationError) {
        res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
                errors: err.errors,
            },
        });
        return;
    }

    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
            },
        });
        return;
    }

    // Unexpected error
    logger.error('Unhandled error', {
        error: err.message,
        stack: err.stack,
    });

    res.status(500).json({
        error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
        },
    });
}
