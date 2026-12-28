import { Router } from 'express';
import * as sys from '../controllers/system.controller.js';

const router = Router();

router.get('/health', sys.health);
// Model information and evaluation reports contain no personal data -> public (rate-limited)
router.get('/models/info', sys.modelInfo);
router.get('/models/metrics/:disease', sys.metrics);

export default router;
