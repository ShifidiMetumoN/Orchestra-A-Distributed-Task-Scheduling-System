import { pool } from '../pool.js';
import type { Job, JobStatus, PaginatedResponse } from '../../core/types.js';
import type { ListJobsQuery } from '../../core/dto.js';

// ─── Row → Job Mapper ───────────────────────────────────────────────────────

function rowToJob(row: Record<string, unknown>): Job {
    return {
        id: row.id as string,
        name: row.name as string,
        type: row.type as string,
        payload: (row.payload as Record<string, unknown>) || {},
        status: row.status as JobStatus,
        priority: row.priority as string as Job['priority'],
        cronExpression: (row.cron_expression as string) || null,
        maxRetries: row.max_retries as number,
        retryCount: row.retry_count as number,
        backoffMs: row.backoff_ms as number,
        timeoutMs: row.timeout_ms as number,
        scheduledAt: row.scheduled_at ? new Date(row.scheduled_at as string) : null,
        startedAt: row.started_at ? new Date(row.started_at as string) : null,
        completedAt: row.completed_at ? new Date(row.completed_at as string) : null,
        createdAt: new Date(row.created_at as string),
        updatedAt: new Date(row.updated_at as string),
    };
}

// ─── Job Repository ─────────────────────────────────────────────────────────

export class JobRepository {
    async create(params: {
        id: string;
        name: string;
        type: string;
        payload: Record<string, unknown>;
        priority: string;
        cronExpression: string | null;
        maxRetries: number;
        backoffMs: number;
        timeoutMs: number;
        status: string;
        scheduledAt: Date | null;
    }): Promise<Job> {
        const result = await pool.query(
            `INSERT INTO jobs (id, name, type, payload, priority, cron_expression, max_retries, backoff_ms, timeout_ms, status, scheduled_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
            [
                params.id,
                params.name,
                params.type,
                JSON.stringify(params.payload),
                params.priority,
                params.cronExpression,
                params.maxRetries,
                params.backoffMs,
                params.timeoutMs,
                params.status,
                params.scheduledAt,
            ],
        );
        return rowToJob(result.rows[0]);
    }

    async findById(id: string): Promise<Job | null> {
        const result = await pool.query('SELECT * FROM jobs WHERE id = $1', [id]);
        return result.rows.length > 0 ? rowToJob(result.rows[0]) : null;
    }

    async list(query: ListJobsQuery): Promise<PaginatedResponse<Job>> {
        const conditions: string[] = [];
        const params: unknown[] = [];
        let paramIndex = 1;

        if (query.status) {
            conditions.push(`status = $${paramIndex++}`);
            params.push(query.status);
        }
        if (query.type) {
            conditions.push(`type = $${paramIndex++}`);
            params.push(query.type);
        }
        if (query.priority) {
            conditions.push(`priority = $${paramIndex++}`);
            params.push(query.priority);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const allowedSortColumns = ['created_at', 'updated_at', 'scheduled_at', 'priority'];
        const sortBy = allowedSortColumns.includes(query.sortBy) ? query.sortBy : 'created_at';
        const sortOrder = query.sortOrder === 'asc' ? 'ASC' : 'DESC';

        // Count total
        const countResult = await pool.query(
            `SELECT COUNT(*) as total FROM jobs ${whereClause}`,
            params,
        );
        const total = parseInt(countResult.rows[0].total, 10);

        // Fetch paginated
        const offset = (query.page - 1) * query.limit;
        const dataResult = await pool.query(
            `SELECT * FROM jobs ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
            [...params, query.limit, offset],
        );

        return {
            data: dataResult.rows.map(rowToJob),
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    async updateStatus(
        id: string,
        status: JobStatus,
        extra: Partial<{ startedAt: Date; completedAt: Date; retryCount: number }> = {},
    ): Promise<Job | null> {
        const setClauses: string[] = ['status = $2'];
        const params: unknown[] = [id, status];
        let paramIndex = 3;

        if (extra.startedAt) {
            setClauses.push(`started_at = $${paramIndex++}`);
            params.push(extra.startedAt);
        }
        if (extra.completedAt) {
            setClauses.push(`completed_at = $${paramIndex++}`);
            params.push(extra.completedAt);
        }
        if (extra.retryCount !== undefined) {
            setClauses.push(`retry_count = $${paramIndex++}`);
            params.push(extra.retryCount);
        }

        const result = await pool.query(
            `UPDATE jobs SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
            params,
        );
        return result.rows.length > 0 ? rowToJob(result.rows[0]) : null;
    }

    async findByStatus(status: JobStatus, limit: number = 50): Promise<Job[]> {
        const result = await pool.query(
            'SELECT * FROM jobs WHERE status = $1 ORDER BY priority ASC, created_at ASC LIMIT $2',
            [status, limit],
        );
        return result.rows.map(rowToJob);
    }

    async findScheduledJobs(): Promise<Job[]> {
        const result = await pool.query(
            `SELECT * FROM jobs 
       WHERE status = 'scheduled' AND scheduled_at <= NOW()
       ORDER BY priority ASC, scheduled_at ASC`,
        );
        return result.rows.map(rowToJob);
    }

    async findRecurringJobs(): Promise<Job[]> {
        const result = await pool.query(
            `SELECT * FROM jobs 
       WHERE cron_expression IS NOT NULL AND status NOT IN ('cancelled', 'failed')
       ORDER BY created_at ASC`,
        );
        return result.rows.map(rowToJob);
    }
}

export const jobRepository = new JobRepository();
