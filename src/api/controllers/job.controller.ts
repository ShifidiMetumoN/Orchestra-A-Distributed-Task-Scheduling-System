import type { Request, Response, NextFunction } from 'express';
import { jobService } from '../services/job.service.js';
import { toJobDTO } from '../../core/utils.js';
import type { CreateJobInput, ListJobsQuery, JobRunResponseDTO } from '../../core/dto.js';

export class JobController {
    // POST /api/v1/jobs
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const input = req.body as CreateJobInput;
            const job = await jobService.createJob(input);
            res.status(201).json({ data: toJobDTO(job) });
        } catch (error) {
            next(error);
        }
    }

    // GET /api/v1/jobs/:id
    async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const job = await jobService.getJob(req.params.id);
            res.json({ data: toJobDTO(job) });
        } catch (error) {
            next(error);
        }
    }

    // GET /api/v1/jobs
    async list(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const query = req.query as unknown as ListJobsQuery;
            const result = await jobService.listJobs(query);
            res.json({
                data: result.data.map(toJobDTO),
                pagination: result.pagination,
            });
        } catch (error) {
            next(error);
        }
    }

    // POST /api/v1/jobs/:id/cancel
    async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const job = await jobService.cancelJob(req.params.id);
            res.json({ data: toJobDTO(job) });
        } catch (error) {
            next(error);
        }
    }

    // GET /api/v1/jobs/:id/runs
    async getRuns(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const runs = await jobService.getJobRuns(req.params.id);
            const dtos: JobRunResponseDTO[] = runs.map((run) => ({
                id: run.id,
                jobId: run.jobId,
                workerId: run.workerId,
                attempt: run.attempt,
                status: run.status,
                startedAt: run.startedAt.toISOString(),
                completedAt: run.completedAt?.toISOString() ?? null,
                error: run.error,
                result: run.result,
                durationMs: run.durationMs,
            }));
            res.json({ data: dtos });
        } catch (error) {
            next(error);
        }
    }
}

export const jobController = new JobController();
