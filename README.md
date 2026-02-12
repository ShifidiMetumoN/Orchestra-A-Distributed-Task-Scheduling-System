# Orchestra — Distributed Job Scheduler Platform

![CI](https://github.com/organization/orchestra/workflows/CI/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-v5.0-blue.svg)
![Docker](https://img.shields.io/badge/docker-v24-blue.svg)

> **"Mini Kubernetes for Background Jobs"**

Orchestra is a production-grade distributed task scheduling system built with Node.js, TypeScript, Redis, and PostgreSQL. It features a robust API, horizontal scaling, cron support, exponential backoff retries, and full observability with Prometheus and Grafana.

---

## 🏗 Architecture

The system is designed as a set of decoupled microservices:

```mermaid
graph LR
    Client[Client / CLI] --> API[API Server]
    API --> DB[(Postgres)]
    API --> Queue[(Redis Queue)]
    Scheduler[Scheduler Service] --> Queue
    Queue --> Worker1[Worker Node 1]
    Queue --> Worker2[Worker Node 2]
    Worker1 --> DB
    Worker2 --> DB
```

### Key Components
1. **API Server**: REST Interface for job management.
2. **Scheduler**: Handles cron jobs and system maintenance.
3. **Worker Pool**: Scalable fleet of workers executing jobs.
4. **Redis**: High-performance job queue broker.
5. **PostgreSQL**: Persistent storage for job history.

📚 **[Read the Full Architecture Guide](docs/ARCHITECTURE.md)**

---

## � Quick Start (Docker)

The easiest way to run Orchestra is with Docker Compose.

### 1. Start Services
```bash
docker-compose up -d
```
This spins up **API**, **Workers** (x2), **Scheduler**, **Postgres**, **Redis**, **Prometheus**, and **Grafana**.

### 2. Verify Installation
```bash
# Check if services are running
docker-compose ps

# Run the system smoke test
npm run test:smoke
```

### 3. Access Interfaces
| Service | URL | Credentials |
|:---|:---|:---|
| **API** | http://localhost:3000 | - |
| **Grafana** | http://localhost:3001 | `admin` / `orchestra` |
| **Prometheus** | http://localhost:9090 | - |

---

## 🧪 Testing

We use **Vitest** for unit testing and a custom script for end-to-end verification.

```bash
# Run Unit Tests
npm test

# Run with Coverage Report
npm run test:coverage

# Run End-to-End Smoke Test
npm run test:smoke
```

---

## 🔄 CI/CD Pipeline

The project includes a GitHub Actions workflow (`.github/workflows/ci.yml`) that runs on every push:

1. **Linting**: ESLint check for code quality.
2. **Type Checking**: `tsc --noEmit` to ensure type safety.
3. **Testing**: Runs unit tests.
4. **Build**: Compiles TypeScript to JavaScript.
5. **Docker Build**: Verifies the Dockerfile builds successfully.

---

## 📚 Documentation

- **[API Reference](docs/API.md)**: Full endpoint documentation.
- **[Architecture & Design](docs/ARCHITECTURE.md)**: Deep dive into system design.
- **[Design Trade-offs](docs/TRADEOFFS.md)**: Why we chose Redis vs Postgres, UUIDs, etc.
- **[Grafana Guide](docs/GRAFANA_GUIDE.md)**: How to monitor the system.

---

## ⚖️ Scalability & Trade-offs

Orchestra is designed to scale horizontally.
- **To scale workers**: `docker-compose up -d --scale worker=5`
- **Bottlenecks**: PostgreSQL connection limit (mitigated by pooling) and Redis throughput.
- **Consistency**: We favor **Availability** and **Partition Tolerance** (AP) for the queue, but partial **Consistency** (CP) for job metadata in Postgres.

👉 **[Read the full Trade-offs Discussion](docs/TRADEOFFS.md)**

---

## 📜 License

MIT License © 2026 Orchestra Team
