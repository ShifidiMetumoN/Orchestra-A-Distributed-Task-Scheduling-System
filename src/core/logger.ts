import winston from 'winston';
import { config } from './config.js';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// ─── Custom JSON Format ─────────────────────────────────────────────────────

const jsonFormat = printf(({ level, message, timestamp, service, ...meta }) => {
    return JSON.stringify({
        timestamp,
        level,
        service: service || 'orchestra',
        message,
        ...meta,
    });
});

// ─── Pretty Format (development) ───────────────────────────────────────────

const prettyFormat = printf(({ level, message, timestamp, service, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} [${service || 'orchestra'}] ${level}: ${message}${metaStr}`;
});

// ─── Logger Factory ─────────────────────────────────────────────────────────

export function createLogger(service: string): winston.Logger {
    const isDev = config.env === 'development';

    return winston.createLogger({
        level: config.logLevel,
        defaultMeta: { service },
        format: combine(
            timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
            errors({ stack: true }),
            isDev ? combine(colorize(), prettyFormat) : jsonFormat,
        ),
        transports: [new winston.transports.Console()],
    });
}

// ─── Default Logger ─────────────────────────────────────────────────────────

export const logger = createLogger('orchestra');
