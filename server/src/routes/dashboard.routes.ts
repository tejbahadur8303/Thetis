import { Router } from 'express';
import {
  getDashboardActivity,
  getDashboardStats,
  getDashboardUpcoming,
} from '../controllers/dashboard.controller';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/stats', getDashboardStats);
router.get('/activity', getDashboardActivity);
router.get('/upcoming', getDashboardUpcoming);

export default router;
