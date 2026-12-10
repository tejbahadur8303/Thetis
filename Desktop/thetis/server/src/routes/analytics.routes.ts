import { Router } from 'express';
import {
  getAnalyticsOverview,
  getAnalyticsSources,
  getAnalyticsTrends,
} from '../controllers/analytics.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/overview', getAnalyticsOverview);
router.get('/trends', getAnalyticsTrends);
router.get('/sources', getAnalyticsSources);

export default router;
