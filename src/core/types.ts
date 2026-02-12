// ─── Job Status ─────────────────────────────────────────────────────────────

export enum JobStatus {
    PENDING = 'pending',
    SCHEDULED = 'scheduled',
    RUNNING = 'running',
    COMPLETED = 'completed',
    FAILED = 'failed',
    CANCELLED = 'cancelled',
    RETRYING = 'retrying',
}

// ─── Job Priority ───────────────────────────────────────────────────────────

export enum JobPriority {
    CRITICAL = 'critical',
    HIGH = 'high',
    NORMAL = 'normal',
    LOW = 'low',
}

export const PRIORITY_WEIGHT: Record<JobPriority, number> = {
    [JobPriority.CRITICAL]: 1,
    [JobPriority.HIGH]: 2,
    [JobPriority.NORMAL]: 3,
    [JobPriority.LOW]: 4,
};

// ─── Retry Policy ───────────────────────────────────────────────────────────

export interface RetryPolicy {
    maxRetries: number;
    backoffMs: number;
}

// ─── Job ────────────────────────────────────────────────────────────────────

export interface Job {
    id: string;
    name: string;
    type: string;
    payload: Record<string, unknown>;
    status: JobStatus;
    priority: JobPriority;
    cronExpression: string | null;
    maxRetries: number;
    retryCount: number;
    backoffMs: number;
    timeoutMs: number;
    scheduledAt: Date | null;
    startedAt: Date | null;
    completedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

// ─── Job Run ────────────────────────────────────────────────────────────────

export interface JobRun {
    id: string;
    jobId: string;
    workerId: string | null;
    attempt: number;
    status: JobStatus;
    startedAt: Date;
    completedAt: Date | null;
    error: string | null;
    result: Record<string, unknown> | null;
    durationMs: number | null;
}

// ─── Worker ─────────────────────────────────────────────────────────────────

export interface Worker {
    id: string;
    hostname: string;
    pid: number;
    status: WorkerStatus;
    lastHeartbeat: Date;
    maxConcurrency: number;
    currentLoad: number;
    registeredAt: Date;
}

export enum WorkerStatus {
    ACTIVE = 'active',
    IDLE = 'idle',
    DRAINING = 'draining',
    OFFLINE = 'offline',
}

// ─── Audit Log ──────────────────────────────────────────────────────────────

export interface AuditLog {
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    details: Record<string, unknown> | null;
    createdAt: Date;
}

// ─── API Types ──────────────────────────────────────────────────────────────

export interface PaginationParams {
    page: number;
    limit: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// ─── Queue Types ────────────────────────────────────────────────────────────

export interface JobQueuePayload {
    jobId: string;
    type: string;
    payload: Record<string, unknown>;
    attempt: number;
    maxRetries: number;
    backoffMs: number;
    timeoutMs: number;
}
