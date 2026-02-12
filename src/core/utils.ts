import { v4 as uuidv4 } from 'uuid';
import type { Job } from './types.js';
import type { JobResponseDTO } from './dto.js';

// ─── ID Generation ──────────────────────────────────────────────────────────

export function generateId(): string {
    return uuidv4();
}

// ─── Exponential Backoff Calculator ─────────────────────────────────────────

export function calculateBackoff(attempt: number, baseMs: number): number {
    const jitter = Math.random() * 0.3 * baseMs;
    return Math.min(baseMs * Math.pow(2, attempt) + jitter, 3600000); // cap at 1 hour
}

// ─── Job → DTO Mapper ───────────────────────────────────────────────────────

export function toJobDTO(job: Job): JobResponseDTO {
    return {
        id: job.id,
        name: job.name,
        type: job.type,
        payload: job.payload,
        status: job.status,
        priority: job.priority,
        cronExpression: job.cronExpression,
        maxRetries: job.maxRetries,
        retryCount: job.retryCount,
        timeoutMs: job.timeoutMs,
        scheduledAt: job.scheduledAt?.toISOString() ?? null,
        startedAt: job.startedAt?.toISOString() ?? null,
        completedAt: job.completedAt?.toISOString() ?? null,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString(),
    };
}

// ─── Sleep ──────────────────────────────────────────────────────────────────

export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Timestamp Helpers ──────────────────────────────────────────────────────

export function isStale(lastHeartbeat: Date, thresholdMs: number): boolean {
    return Date.now() - lastHeartbeat.getTime() > thresholdMs;
}
