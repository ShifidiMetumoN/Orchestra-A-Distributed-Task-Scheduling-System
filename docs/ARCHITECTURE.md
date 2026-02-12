# System Architecture

Orchestra follows a distributed microservices-like architecture designed for reliability and scalability.

## High-Level Design

```mermaid
graph TB
    subgraph "Client Layer"
        CLI["CLI / HTTP Client"]
    end

    subgraph "API Gateway"
        API["API Server<br/>(Express + Node.js)"]
    end

    subgraph "Queue Broker"
        REDIS[("Redis")]
        BQ["BullMQ"]
    end

    subgraph "Orchestration"
        SCHED["Scheduler Service"]
    end

    subgraph "Worker Pool"
        W1["Worker Node 1"]
        W2["Worker Node 2"]
    end

    subgraph "Data Layer"
        PG[("PostgreSQL")]
    end

    subgraph "Observability"
        PROM["Prometheus"]
        GRAF["Grafana"]
    end

    CLI --> API
    API --> PG
    API --> BQ
    SCHED --> BQ
    BQ --> REDIS
    BQ --> W1 & W2
    W1 & W2 --> PG
    W1 & W2 --> PROM
    API --> PROM
    PROM --> GRAF
```

### 1. API Server (Producer)
- **Role**: Accepts job submissions, queries status, and manages metadata.
- **Tech**: Node.js, Express, Zod.
- **Responsibility**: 
  - Validates requests.
  - Persists job metadata to PostgreSQL (`jobs` table).
  - Pushes job payloads to Redis (BullMQ).
  - Exposes metrics for Prometheus.

### 2. Redis (Message Broker)
- **Role**: Durable priority queue.
- **Tech**: Redis 7, BullMQ.
- **Responsibility**:
  - Stores pending job payloads.
  - Handles scheduling (delayed jobs) and retries.
  - Manages concurrency and locking.

### 3. Worker Service (Consumer)
- **Role**: Executes the actual business logic.
- **Tech**: Node.js, BullMQ Worker.
- **Responsibility**:
  - Polls Redis for new jobs.
  - Executes registered handlers (e.g., `email`, `report`).
  - Reports status updates (running, completed, failed) to PostgreSQL (`job_runs` table).
  - Sends heartbeats to the database.

### 4. Scheduler Service (Orchestrator)
- **Role**: System maintenance and cron management.
- **Tech**: Node.js.
- **Responsibility**:
  - Detecting stale/crashed workers.
  - Syncing complex schedule patterns.
  - System-wide housekeeping.

### 5. PostgreSQL (State Store)
- **Role**: Persistent system of record.
- **Tech**: PostgreSQL 16.
- **Schema**:
  - `jobs`: Definition and current status.
  - `job_runs`: History of every execution attempt.
  - `workers`: Registered nodes and health status.
  - `audit_logs`: Audit trail of critical actions.

## Scaling Strategy

- **API Layer**: Stateless. Scale horizontally behind a load balancer.
- **Worker Layer**: Stateless. Scale horizontally to increase throughput. 
  - Simply add more worker containers/processes.
  - Redis handles the distribution and locking automatically.
- **Database**: Vertical scaling or read replicas for high read load.
- **Redis**: Redis Cluster for very high throughput (though single instance handles thousands of jobs/sec).

## Failure Handling

1. **Job Failure**:
   - If a handler throws an error, the worker catches it.
   - The job is marked as `failed` in the run history.
   - BullMQ automatically schedules a retry based on the `exponential backoff` policy.
   - If `maxRetries` is exhausted, the job moves to `Dead Letter Queue (DLQ)` status.

2. **Worker Crash**:
   - If a worker process dies mid-job, the job stalls in Redis.
   - BullMQ's "stalled job checker" (or our Scheduler) detects this after a timeout.
   - The job is re-queued for another worker to pick up.

3. **Database Outage**:
   - API will return 503 Service Unavailable.
   - Workers will pause processing (as they cannot report status).
   - Redis queues will buffer incoming jobs if the API manages to stay up (though API depends on DB for metadata).
