import { pool } from '../pool.js';
import type { AuditLog } from '../../core/types.js';

function rowToAuditLog(row: Record<string, unknown>): AuditLog {
    return {
        id: row.id as string,
        entityType: row.entity_type as string,
        entityId: row.entity_id as string,
        action: row.action as string,
        details: (row.details as Record<string, unknown>) || null,
        createdAt: new Date(row.created_at as string),
    };
}

export class AuditRepository {
    async create(params: {
        entityType: string;
        entityId: string;
        action: string;
        details?: Record<string, unknown>;
    }): Promise<AuditLog> {
        const result = await pool.query(
            `INSERT INTO audit_logs (entity_type, entity_id, action, details)
       VALUES ($1, $2, $3, $4) RETURNING *`,
            [params.entityType, params.entityId, params.action, JSON.stringify(params.details || {})],
        );
        return rowToAuditLog(result.rows[0]);
    }

    async findByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
        const result = await pool.query(
            'SELECT * FROM audit_logs WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC',
            [entityType, entityId],
        );
        return result.rows.map(rowToAuditLog);
    }
}

export const auditRepository = new AuditRepository();
