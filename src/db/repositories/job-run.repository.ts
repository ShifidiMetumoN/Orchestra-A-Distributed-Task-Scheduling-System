import { pool } from '../pool.js';
import type { JobRun, JobStatus } from '../../core/types.js';

function rowToJobRun(row: Record<string, unknown>): JobRun {
    return {
        id: row.id as string,
        jobId: row.job_id as string,
        workerId: (row.worker_id as string) || null,
        attempt: row.attempt as number,
        status: row.status as JobStatus,
        startedAt: new Date(row.started_at as string),
        completedAt: row.completed_at ? new Date(row.completed_at as string) : null,
        error: (row.error as string) || null,
        result: (row.result as Record<string, unknown>) || null,
        durationMs: (row.duration_ms as number) || null,
    };
}

export class JobRunRepository {
    async create(params: {
        id: string;
        jobId: string;
        workerId: string;
        attempt: number;
    }): Promise<JobRun> {
        const result = await pool.query(
            `INSERT INTO job_runs (id, job_id, worker_id, attempt) VALUES ($1, $2, $3, $4) RETURNING *`,
            [params.id, params.jobId, params.workerId, params.attempt],
        );
        return rowToJobRun(result.rows[0]);
    }

    async complete(
        id: string,
        result: Record<string, unknown> | null,
        durationMs: number,
    ): Promise<JobRun | null> {
        const res = await pool.query(
            `UPDATE job_runs SET status = 'completed', completed_at = NOW(), result = $2, duration_ms = $3
       WHERE id = $1 RETURNING *`,
            [id, result ? JSON.stringify(result) : null, durationMs],
        );
        return res.rows.length > 0 ? rowToJobRun(res.rows[0]) : null;
    }

    async fail(id: string, error: string, durationMs: number): Promise<JobRun | null> {
        const res = await pool.query(
            `UPDATE job_runs SET status = 'failed', completed_at = NOW(), error = $2, duration_ms = $3
       WHERE id = $1 RETURNING *`,
            [id, error, durationMs],
        );
        return res.rows.length > 0 ? rowToJobRun(res.rows[0]) : null;
    }

    async findByJobId(jobId: string): Promise<JobRun[]> {
        const result = await pool.query(
            'SELECT * FROM job_runs WHERE job_id = $1 ORDER BY attempt ASC',
            [jobId],
        );
        return result.rows.map(rowToJobRun);
    }
}

export const jobRunRepository = new JobRunRepository();
