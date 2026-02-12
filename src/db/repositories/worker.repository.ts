import { pool } from '../pool.js';
import type { Worker, WorkerStatus } from '../../core/types.js';

function rowToWorker(row: Record<string, unknown>): Worker {
    return {
        id: row.id as string,
        hostname: row.hostname as string,
        pid: row.pid as number,
        status: row.status as WorkerStatus,
        lastHeartbeat: new Date(row.last_heartbeat as string),
        maxConcurrency: row.max_concurrency as number,
        currentLoad: row.current_load as number,
        registeredAt: new Date(row.registered_at as string),
    };
}

export class WorkerRepository {
    async register(params: {
        id: string;
        hostname: string;
        pid: number;
        maxConcurrency: number;
    }): Promise<Worker> {
        const result = await pool.query(
            `INSERT INTO workers (id, hostname, pid, max_concurrency)
       VALUES ($1, $2, $3, $4) RETURNING *`,
            [params.id, params.hostname, params.pid, params.maxConcurrency],
        );
        return rowToWorker(result.rows[0]);
    }

    async heartbeat(id: string, currentLoad: number): Promise<Worker | null> {
        const result = await pool.query(
            `UPDATE workers SET last_heartbeat = NOW(), current_load = $2
       WHERE id = $1 RETURNING *`,
            [id, currentLoad],
        );
        return result.rows.length > 0 ? rowToWorker(result.rows[0]) : null;
    }

    async updateStatus(id: string, status: WorkerStatus): Promise<void> {
        await pool.query('UPDATE workers SET status = $2 WHERE id = $1', [id, status]);
    }

    async findById(id: string): Promise<Worker | null> {
        const result = await pool.query('SELECT * FROM workers WHERE id = $1', [id]);
        return result.rows.length > 0 ? rowToWorker(result.rows[0]) : null;
    }

    async listActive(): Promise<Worker[]> {
        const result = await pool.query(
            "SELECT * FROM workers WHERE status IN ('active', 'idle') ORDER BY registered_at ASC",
        );
        return result.rows.map(rowToWorker);
    }

    async findStaleWorkers(thresholdMs: number): Promise<Worker[]> {
        const result = await pool.query(
            `SELECT * FROM workers 
       WHERE status IN ('active', 'idle') 
       AND last_heartbeat < NOW() - INTERVAL '1 millisecond' * $1`,
            [thresholdMs],
        );
        return result.rows.map(rowToWorker);
    }

    async markOffline(id: string): Promise<void> {
        await pool.query(
            "UPDATE workers SET status = 'offline', current_load = 0 WHERE id = $1",
            [id],
        );
    }
}

export const workerRepository = new WorkerRepository();
