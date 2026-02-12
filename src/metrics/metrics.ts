import client, { Registry, Counter, Histogram, Gauge } from 'prom-client';

// ─── Custom Registry ────────────────────────────────────────────────────────

export const registry = new Registry();
client.collectDefaultMetrics({ register: registry });

// ─── Job Metrics ────────────────────────────────────────────────────────────

const jobsSubmitted = new Counter({
    name: 'orchestra_jobs_submitted_total',
    help: 'Total number of jobs submitted',
    labelNames: ['type', 'priority'] as const,
    registers: [registry],
});

const jobsCompleted = new Counter({
    name: 'orchestra_jobs_completed_total',
    help: 'Total number of jobs completed successfully',
    labelNames: ['type'] as const,
    registers: [registry],
});

const jobsFailed = new Counter({
    name: 'orchestra_jobs_failed_total',
    help: 'Total number of jobs that permanently failed',
    labelNames: ['type'] as const,
    registers: [registry],
});

const jobsRetried = new Counter({
    name: 'orchestra_jobs_retried_total',
    help: 'Total number of job retry attempts',
    labelNames: ['type'] as const,
    registers: [registry],
});

const jobsCancelled = new Counter({
    name: 'orchestra_jobs_cancelled_total',
    help: 'Total number of jobs cancelled',
    registers: [registry],
});

const jobDuration = new Histogram({
    name: 'orchestra_job_duration_seconds',
    help: 'Duration of job execution in seconds',
    labelNames: ['type'] as const,
    buckets: [0.1, 0.5, 1, 5, 10, 30, 60, 120, 300],
    registers: [registry],
});

// ─── Worker Metrics ─────────────────────────────────────────────────────────

const activeWorkers = new Gauge({
    name: 'orchestra_active_workers',
    help: 'Number of currently active workers',
    registers: [registry],
});

const workerLoad = new Gauge({
    name: 'orchestra_worker_current_load',
    help: 'Current load on workers',
    labelNames: ['worker_id'] as const,
    registers: [registry],
});

// ─── HTTP Metrics ───────────────────────────────────────────────────────────

const httpRequestDuration = new Histogram({
    name: 'orchestra_http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'] as const,
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3],
    registers: [registry],
});

const httpRequestsTotal = new Counter({
    name: 'orchestra_http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'] as const,
    registers: [registry],
});

// ─── Collector Object ───────────────────────────────────────────────────────

export const metricsCollector = {
    jobSubmitted(type: string, priority: string) {
        jobsSubmitted.inc({ type, priority });
    },
    jobCompleted(type: string, durationMs: number) {
        jobsCompleted.inc({ type });
        jobDuration.observe({ type }, durationMs / 1000);
    },
    jobFailed(type: string) {
        jobsFailed.inc({ type });
    },
    jobRetried(type: string) {
        jobsRetried.inc({ type });
    },
    jobCancelled() {
        jobsCancelled.inc();
    },
    setActiveWorkers(count: number) {
        activeWorkers.set(count);
    },
    setWorkerLoad(workerId: string, load: number) {
        workerLoad.set({ worker_id: workerId }, load);
    },
    httpRequest(method: string, route: string, statusCode: number, durationMs: number) {
        httpRequestDuration.observe({ method, route, status_code: statusCode.toString() }, durationMs / 1000);
        httpRequestsTotal.inc({ method, route, status_code: statusCode.toString() });
    },
};
