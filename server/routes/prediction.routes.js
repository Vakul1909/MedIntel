import { Router } from 'express';
import { query } from 'express-validator';
import * as pc from '../controllers/prediction.controller.js';
import { predictLimiter, requireDb, validate } from '../middleware/common.js';
import { validatePredictionInput } from '../middleware/predictionInput.js';

const router = Router();

// Every prediction route needs the database
router.use(requireDb);

router.post('/diabetes', predictLimiter, validatePredictionInput('diabetes'), pc.predictDiabetes);
router.post('/cancer', predictLimiter, validatePredictionInput('cancer'), pc.predictCancer);

router.get(
  '/history',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50.'),
    query('disease').optional({ values: 'falsy' }).isIn(['diabetes', 'cancer']).withMessage('disease must be diabetes or cancer.'),
    query('result').optional({ values: 'falsy' }).isIn(['Positive', 'Negative', 'Benign', 'Malignant']).withMessage('Invalid result filter.'),
    query('from').optional({ values: 'falsy' }).isISO8601().withMessage('from must be a date (YYYY-MM-DD).'),
    query('to').optional({ values: 'falsy' }).isISO8601().withMessage('to must be a date (YYYY-MM-DD).'),
    query('search').optional().isString().isLength({ max: 60 }).withMessage('Search is too long.'),
  ],
  validate,
  pc.history,
);
router.get('/stats', pc.stats);
router.delete('/', pc.removeAll);
router.get('/:id', pc.getOne);
router.delete('/:id', pc.removeOne);

export default router;
