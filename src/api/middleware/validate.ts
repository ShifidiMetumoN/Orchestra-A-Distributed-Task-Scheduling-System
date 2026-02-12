import type { Request, Response, NextFunction } from 'express';
import { z, type ZodSchema } from 'zod';
import { ValidationError } from '../../core/errors.js';

type ValidateTarget = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, target: ValidateTarget = 'body') {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            const data = schema.parse(req[target]);
            req[target] = data; // Replace with parsed/transformed data
            next();
        } catch (error) {
            if (error instanceof z.ZodError) {
                const fieldErrors: Record<string, string[]> = {};
                for (const issue of error.issues) {
                    const field = issue.path.join('.');
                    if (!fieldErrors[field]) {
                        fieldErrors[field] = [];
                    }
                    fieldErrors[field].push(issue.message);
                }
                next(new ValidationError('Request validation failed', fieldErrors));
            } else {
                next(error);
            }
        }
    };
}
