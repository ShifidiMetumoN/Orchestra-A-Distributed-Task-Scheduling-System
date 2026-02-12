# Design Trade-offs & Decisions

Every architectural choice involves a trade-off. This document outlines the key decisions made for Orchestra and the reasoning behind them.

## 1. Redis vs. PostgreSQL for Queues

**Decision**: We use **Redis (via BullMQ)** for the job queue and **PostgreSQL** for job metadata/history.

| Option | Pros | Cons |
|:---|:---|:---|
| **PostgreSQL Only** | - Single source of truth<br>- ACID transactions<br>- Simplifies infrastructure (no Redis needed) | - Polling adds DB load<br>- Lower throughput for high-frequency jobs<br>- Locking table rows can be slow at scale |
| **Redis Only** | - Extremely fast<br>- Native locking/atomic operations<br>- Designed for ephemeral data | - Risk of data loss (if not configured for persistence)<br>- Memory limited (RAM is expensive)<br>- Weak querying capabilities |
| **Hybrid (Chosen)** | - Best of both worlds: Speed of Redis, Durability of Postgres | - More complex infrastructure (two databases) |

**Reasoning**: We need high throughput for job processing (Redis) but also need to query historical data like "show me all jobs from last month" (PostgreSQL).

---

## 2. Polling vs. Events (WebSockets)

**Decision**: The Worker polls Redis (long-polling automatically handled by BullMQ).

- **Trade-off**: WebSockets would provide "instant" updates to the UI, but they add significant complexity (managing connections, state).
- **Resolution**: Verification of job status via API polling is sufficient for this version.

---

## 3. At-Least-Once Delivery

**Decision**: The system guarantees **at-least-once** delivery.

- **Consequence**: A job *might* be processed twice in rare crash scenarios (e.g., worker dies after processing but before ack).
- **Mitigation**: Job handlers should be idempotent where possible.

---

## 4. Short IDs (UUID vs NanoID)

**Decision**: **UUID v4**.

- **Trade-off**: UUIDs are long and take more storage/index space than integer IDs.
- **Reasoning**: Distributed systems allow ID generation without coordination (no central counter needed), preventing collisions across independently scaled API nodes.

---

## 5. Horizontal Scaling Limit

**Decision**: Auto-scaling Workers.

- **Limitation**: `postgres` connection limit.
- **Mitigation**: We use `pg-pool` to manage connections, but eventually, a customized connection pooler (like PgBouncer) would be needed if scaling to thousands of concurrent workers.
- **Redis Limits**: A single Redis instance can handle ~50k-100k ops/sec. For scale beyond that, Redis Cluster would be required.
