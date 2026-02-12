import { Router } from 'express';
import { jobController } from '../controllers/job.controller.js';
import { validate } from '../middleware/validate.js';
import { CreateJobSchema, ListJobsQuerySchema } from '../../core/dto.js';

const router = Router();

// POST /api/v1/jobs — Submit a new job
router.post('/', validate(CreateJobSchema, 'body'), (req, res, next) =>
    jobController.create(req, res, next),
);

// GET /api/v1/jobs — List jobs (paginated + filtered)
router.get('/', validate(ListJobsQuerySchema, 'query'), (req, res, next) =>
    jobController.list(req, res, next),
);

// GET /api/v1/jobs/:id — Get job by ID
router.get('/:id', (req, res, next) => jobController.getById(req, res, next));

// POST /api/v1/jobs/:id/cancel — Cancel a job
router.post('/:id/cancel', (req, res, next) => jobController.cancel(req, res, next));

// GET /api/v1/jobs/:id/runs — Get execution history
router.get('/:id/runs', (req, res, next) => jobController.getRuns(req, res, next));

export default router;
