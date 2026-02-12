import { createLogger } from '../../core/logger.js';
import { sleep } from '../../core/utils.js';

const logger = createLogger('job-handlers');

// ─── Handler Type ───────────────────────────────────────────────────────────

export interface HandlerPayload {
    [key: string]: unknown;
}

export type JobHandler<T extends HandlerPayload = HandlerPayload> = (payload: T) => Promise<Record<string, unknown>>;

// ─── Example Handlers ───────────────────────────────────────────────────────

interface EmailPayload extends HandlerPayload {
    to: string;
    template: string;
}

const emailHandler: JobHandler<EmailPayload> = async (payload) => {
    const { to, template } = payload;
    logger.info('Sending email', { to, template });

    // Simulate email sending
    await sleep(1000 + Math.random() * 2000);

    return { sent: true, to, template, sentAt: new Date().toISOString() };
};

interface DataProcessingPayload extends HandlerPayload {
    source: string;
    operation: string;
}

const dataProcessingHandler: JobHandler<DataProcessingPayload> = async (payload) => {
    const { source, operation } = payload;
    logger.info('Processing data', { source, operation });

    // Simulate data processing
    await sleep(2000 + Math.random() * 3000);
    const recordsProcessed = Math.floor(Math.random() * 10000);

    return { source, operation, recordsProcessed, completedAt: new Date().toISOString() };
};

interface WebhookPayload extends HandlerPayload {
    url: string;
    method: string;
}

const webhookHandler: JobHandler<WebhookPayload> = async (payload) => {
    const { url, method } = payload;
    logger.info('Calling webhook', { url, method });

    // Simulate HTTP request
    await sleep(500 + Math.random() * 1500);

    return { url, method, statusCode: 200, respondedAt: new Date().toISOString() };
};

interface ReportPayload extends HandlerPayload {
    reportType: string;
    format: string;
}

const reportHandler: JobHandler<ReportPayload> = async (payload) => {
    const { reportType, format } = payload;
    logger.info('Generating report', { reportType, format });

    // Simulate report generation
    await sleep(3000 + Math.random() * 5000);

    return {
        reportType,
        format,
        fileSize: Math.floor(Math.random() * 5000000),
        generatedAt: new Date().toISOString(),
    };
};

interface CleanupPayload extends HandlerPayload {
    target: string;
    olderThanDays: number;
}

const cleanupHandler: JobHandler<CleanupPayload> = async (payload) => {
    const { target, olderThanDays } = payload;
    logger.info('Running cleanup', { target, olderThanDays });

    await sleep(1000 + Math.random() * 2000);
    const deletedCount = Math.floor(Math.random() * 500);

    return { target, olderThanDays, deletedCount, completedAt: new Date().toISOString() };
};

// ─── Handler Registry ───────────────────────────────────────────────────────

// ─── Handler Registry ───────────────────────────────────────────────────────

const handlers = new Map<string, JobHandler<HandlerPayload>>();

handlers.set('email', emailHandler as JobHandler);
handlers.set('data-processing', dataProcessingHandler as JobHandler);
handlers.set('webhook', webhookHandler as JobHandler);
handlers.set('report', reportHandler as JobHandler);
handlers.set('cleanup', cleanupHandler as JobHandler);

export function getHandler(type: string): JobHandler | undefined {
    return handlers.get(type);
}

export function registerHandler(type: string, handler: JobHandler): void {
    handlers.set(type, handler);
    logger.info(`Registered handler for job type: ${type}`);
}

export function listHandlerTypes(): string[] {
    return Array.from(handlers.keys());
}
