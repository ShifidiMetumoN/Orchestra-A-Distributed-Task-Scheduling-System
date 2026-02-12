import { z } from 'zod';

// ─── Create Job Request ─────────────────────────────────────────────────────

export const CreateJobSchema = z.object({
    name: z
        .string()
        .min(1, 'Job name is required')
        .max(255, 'Job name must be at most 255 characters'),
    type: z
        .string()
        .min(1, 'Job type is required')
        .max(100, 'Job type must be at most 100 characters'),
    payload: z.record(z.unknown()).default({}),
    priority: z.enum(['critical', 'high', 'normal', 'low']).default('normal'),
    cronExpression: z
        .string()
        .max(100)
        .nullable()
        .optional()
        .default(null),
    retryPolicy: z
        .object({
            maxRetries: z.number().int().min(0).max(20).default(3),
            backoffMs: z.number().int().min(100).max(3600000).default(1000),
        })
        .optional()
        .default({ maxRetries: 3, backoffMs: 1000 }),
    timeoutMs: z
        .number()
        .int()
        .min(1000)
        .max(86400000)
        .optional()
        .default(300000),
    scheduledAt: z.string().datetime().nullable().optional().default(null),
});

export type CreateJobInput = z.infer<typeof CreateJobSchema>;

// ─── List Jobs Query ────────────────────────────────────────────────────────

export const ListJobsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(['pending', 'scheduled', 'running', 'completed', 'failed', 'cancelled', 'retrying']).optional(),
    type: z.string().optional(),
    priority: z.enum(['critical', 'high', 'normal', 'low']).optional(),
    sortBy: z.enum(['created_at', 'updated_at', 'scheduled_at', 'priority']).default('created_at'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ListJobsQuery = z.infer<typeof ListJobsQuerySchema>;

// ─── Response DTOs ──────────────────────────────────────────────────────────

export interface JobResponseDTO {
    id: string;
    name: string;
    type: string;
    payload: Record<string, unknown>;
    status: string;
    priority: string;
    cronExpression: string | null;
    maxRetries: number;
    retryCount: number;
    timeoutMs: number;
    scheduledAt: string | null;
    startedAt: string | null;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface JobRunResponseDTO {
    id: string;
    jobId: string;
    workerId: string | null;
    attempt: number;
    status: string;
    startedAt: string;
    completedAt: string | null;
    error: string | null;
    result: Record<string, unknown> | null;
    durationMs: number | null;
}

export interface WorkerResponseDTO {
    id: string;
    hostname: string;
    pid: number;
    status: string;
    lastHeartbeat: string;
    maxConcurrency: number;
    currentLoad: number;
    registeredAt: string;
}

export interface HealthResponse {
    status: 'healthy' | 'degraded' | 'unhealthy';
    version: string;
    uptime: number;
    timestamp: string;
    services: {
        database: 'connected' | 'disconnected';
        redis: 'connected' | 'disconnected';
    };
}
