import { Router } from 'express';
import { workerController } from '../controllers/worker.controller.js';

const router = Router();

// GET /api/v1/workers — List active workers
router.get('/', (req, res, next) => workerController.list(req, res, next));

export default router;
