import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';
import { createLogger } from '../core/logger.js';

const logger = createLogger('migrator');
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function ensureMigrationsTable(): Promise<void> {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function getExecutedMigrations(): Promise<string[]> {
    const result = await pool.query('SELECT name FROM _migrations ORDER BY id');
    return result.rows.map((row: { name: string }) => row.name);
}

async function runMigrations(): Promise<void> {
    logger.info('Starting database migration...');

    await ensureMigrationsTable();
    const executed = await getExecutedMigrations();

    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith('.sql'))
        .sort();

    let applied = 0;

    for (const file of files) {
        if (executed.includes(file)) {
            logger.debug(`Skipping already-applied migration: ${file}`);
            continue;
        }

        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
        const client = await pool.connect();

        try {
            await client.query('BEGIN');
            await client.query(sql);
            await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
            await client.query('COMMIT');
            logger.info(`Applied migration: ${file}`);
            applied++;
        } catch (error) {
            await client.query('ROLLBACK');
            logger.error(`Migration failed: ${file}`, { error: (error as Error).message });
            throw error;
        } finally {
            client.release();
        }
    }

    logger.info(`Migration complete. Applied ${applied} new migration(s).`);
}

// ─── Run if executed directly ───────────────────────────────────────────────

runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
        logger.error('Migration failed', { error: err.message });
        process.exit(1);
    });
