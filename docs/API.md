# Orchestra API Reference

Base URL: `http://localhost:3000/api/v1`

## 1. Jobs

### Submit a Job
Create a one-time or recurring job.

- **Endpoint**: `POST /jobs`
- **Body**:
  ```json
  {
    "name": "string (required)",
    "type": "string (required, e.g. 'email', 'report')",
    "payload": "object (optional)",
    "priority": "'critical' | 'high' | 'normal' | 'low' (default: 'normal')",
    "cronExpression": "string (optional, e.g. '0 9 * * 1')",
    "retryPolicy": {
      "maxRetries": "number (default: 3)",
      "backoffMs": "number (default: 1000)"
    },
    "timeoutMs": "number (default: 300000)"
  }
  ```

### List Jobs
Get a paginated list of jobs.

- **Endpoint**: `GET /jobs`
- **Query Params**:
  - `page`: number (default: 1)
  - `limit`: number (default: 20)
  - `status`: string (pending, running, completed, failed, etc.)
  - `type`: string
- **Response**:
  ```json
  {
    "data": [ ... ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5
    }
  }
  ```

### Get Job Details
- **Endpoint**: `GET /jobs/:id`

### Cancel Job
Cancel a pending or scheduled job.

- **Endpoint**: `POST /jobs/:id/cancel`

### Get Job Runs
View execution history for a specific job.

- **Endpoint**: `GET /jobs/:id/runs`

---

## 2. Workers

### List Active Workers
- **Endpoint**: `GET /workers`
- **Response**:
  ```json
  {
    "data": [
      {
        "id": "uuid",
        "hostname": "worker-1",
        "status": "active",
        "currentLoad": 5
      }
    ]
  }
  ```

---

## 3. System

### Health Check
- **Endpoint**: `GET /health`
- **Response**: `200 OK` if DB and Redis are connected.

### Metrics
- **Endpoint**: `GET /metrics`
- **Format**: Prometheus text format.
