import type { Request, Response, NextFunction } from 'express';
import { workerService } from '../services/worker.service.js';
import type { WorkerResponseDTO } from '../../core/dto.js';

export class WorkerController {
    // GET /api/v1/workers
    async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const workers = await workerService.listWorkers();
            const dtos: WorkerResponseDTO[] = workers.map((w) => ({
                id: w.id,
                hostname: w.hostname,
                pid: w.pid,
                status: w.status,
                lastHeartbeat: w.lastHeartbeat.toISOString(),
                maxConcurrency: w.maxConcurrency,
                currentLoad: w.currentLoad,
                registeredAt: w.registeredAt.toISOString(),
            }));
            res.json({ data: dtos });
        } catch (error) {
            next(error);
        }
    }
}

export const workerController = new WorkerController();
