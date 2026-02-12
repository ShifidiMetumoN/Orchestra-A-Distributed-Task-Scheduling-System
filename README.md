# Orchestra — Distributed Job Scheduler Platform

![CI](https://github.com/organization/orchestra/workflows/CI/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-v5.0-blue.svg)

> **"Mini Kubernetes for Background Jobs"**

Orchestra is a production-grade distributed task scheduling system built with Node.js, TypeScript, Redis, and PostgreSQL. It features a robust API, horizontal scaling, cron support, exponential backoff retries, and full observability with Prometheus and Grafana.

## Key Features

- **Distributed Architecture**: Decoupled API, Scheduler, and Worker nodes.
- **Reliable Queuing**: Powered by Redis + BullMQ for high throughput and durability.
- **Smart Retries**: Automatic exponential backoff for failed jobs.
- **Cron Scheduling**: Recurring job support with standard cron syntax.
- **Observability**: Built-in Prometheus metrics and Grafana dashboards.
- **Type Safety**: End-to-end TypeScript with Zod validation.
- **Scalability**: Add more worker nodes horizontally as load increases.

## 🏗 Architecture

The system consists of three main components:

1. **API Server**: REST API for job submission and management.
2. **Scheduler**: Manages recurring jobs and system health.
3. **Worker Pool**: Executes jobs (supports multiple concurrent workers).

Data is persisted in **PostgreSQL** (metadata) and **Redis** (queues).

## 🛠 Quick Start (Local Development)

### Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development outside Docker)

### Run Full Stack

Start the entire system (API, Workers, Postgres, Redis, Monitoring) with a single command:

```bash
docker-compose up -d
```

| Service | URL | Description |
|---------|-----|-------------|
| **API** | http://localhost:3000 | REST API |

## Observability

- **Prometheus**: [http://localhost:9090](http://localhost:9090)
- **Grafana**: [http://localhost:3001](http://localhost:3001) (Credentials: `admin`/`orchestra`)

👉 **[Read the Step-by-Step Grafana Guide](docs/GRAFANA_GUIDE.md)** for instructions on setting up your first dashboard.

### API Usage Example

Submit a new job:

```bash
curl -X POST http://localhost:3000/api/v1/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "name": "send-email",
    "type": "email",
    "payload": { "to": "user@example.com" },
    "priority": "high"
  }'
```

Health check:

```bash
curl http://localhost:3000/health
```

## Project Structure

```
src/
├── api/          # Express API server (Controllers, Routes, Middleware)
├── core/         # Shared types, config, logger, utils
├── db/           # Database pool, migrations, repositories
├── metrics/      # Prometheus metrics configuration
├── queue/        # BullMQ producer/consumer logic
├── scheduler/    # Cron scheduler service
└── workers/      # Worker process and job handlers
    └── handlers/ # Job implementation logic
```

## 🧪 Running Tests

```bash
# Run unit tests
npm test

# Run with coverage
npm run test:coverage
```

## 📜 License

MIT License © 2024 Orchestra Team
