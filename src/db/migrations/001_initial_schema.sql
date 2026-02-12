-- Orchestra Distributed Job Scheduler — Initial Schema
-- Migration: 001_initial_schema.sql

-- ═══════════════════════════════════════════════════════════════════════════
-- EXTENSIONS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ═══════════════════════════════════════════════════════════════════════════
-- ENUMS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TYPE job_status AS ENUM (
  'pending',
  'scheduled',
  'running',
  'completed',
  'failed',
  'cancelled',
  'retrying'
);

CREATE TYPE job_priority AS ENUM (
  'critical',
  'high',
  'normal',
  'low'
);

CREATE TYPE worker_status AS ENUM (
  'active',
  'idle',
  'draining',
  'offline'
);

-- ═══════════════════════════════════════════════════════════════════════════
-- WORKERS TABLE (created first due to foreign key dependency)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE workers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hostname        VARCHAR(255) NOT NULL,
  pid             INT NOT NULL,
  status          worker_status NOT NULL DEFAULT 'active',
  last_heartbeat  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  max_concurrency INT NOT NULL DEFAULT 5,
  current_load    INT NOT NULL DEFAULT 0,
  registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata        JSONB DEFAULT '{}'
);

-- ═══════════════════════════════════════════════════════════════════════════
-- JOBS TABLE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(255) NOT NULL,
  type            VARCHAR(100) NOT NULL,
  payload         JSONB NOT NULL DEFAULT '{}',
  status          job_status NOT NULL DEFAULT 'pending',
  priority        job_priority NOT NULL DEFAULT 'normal',
  cron_expression VARCHAR(100),
  max_retries     INT NOT NULL DEFAULT 3,
  retry_count     INT NOT NULL DEFAULT 0,
  backoff_ms      INT NOT NULL DEFAULT 1000,
  timeout_ms      INT NOT NULL DEFAULT 300000,
  scheduled_at    TIMESTAMPTZ,
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════════════════
-- JOB RUNS TABLE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE job_runs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id        UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id     UUID REFERENCES workers(id) ON DELETE SET NULL,
  attempt       INT NOT NULL DEFAULT 1,
  status        job_status NOT NULL DEFAULT 'running',
  started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at  TIMESTAMPTZ,
  error         TEXT,
  result        JSONB,
  duration_ms   INT
);

-- ═══════════════════════════════════════════════════════════════════════════
-- AUDIT LOGS TABLE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50) NOT NULL,
  entity_id   UUID NOT NULL,
  action      VARCHAR(50) NOT NULL,
  details     JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ═══════════════════════════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════════════════════════

CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_type ON jobs(type);
CREATE INDEX idx_jobs_priority ON jobs(priority);
CREATE INDEX idx_jobs_scheduled_at ON jobs(scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX idx_jobs_cron ON jobs(cron_expression) WHERE cron_expression IS NOT NULL;
CREATE INDEX idx_jobs_created_at ON jobs(created_at);

CREATE INDEX idx_job_runs_job_id ON job_runs(job_id);
CREATE INDEX idx_job_runs_worker_id ON job_runs(worker_id) WHERE worker_id IS NOT NULL;
CREATE INDEX idx_job_runs_status ON job_runs(status);

CREATE INDEX idx_workers_status ON workers(status);
CREATE INDEX idx_workers_heartbeat ON workers(last_heartbeat);

CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- ═══════════════════════════════════════════════════════════════════════════
-- UPDATED_AT TRIGGER
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
