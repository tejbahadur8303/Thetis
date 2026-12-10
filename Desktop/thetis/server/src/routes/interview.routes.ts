import { Router } from 'express';
import {
  createInterview,
  deleteInterview,
  listInterviews,
  updateInterview,
} from '../controllers/interview.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createInterviewSchema, updateInterviewSchema } from '../validators/interview.validator';

const router = Router();

router.use(requireAuth);
router.get('/', listInterviews);
router.post('/', validateBody(createInterviewSchema), createInterview);
router.patch('/:id', validateBody(updateInterviewSchema), updateInterview);
router.delete('/:id', deleteInterview);

export default router;
