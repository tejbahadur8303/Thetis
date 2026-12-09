import { Router } from 'express';
import {
  checkDuplicateApplication,
  createApplication,
  deleteApplication,
  duplicateApplication,
  exportApplicationsCsv,
  getApplicationById,
  listApplications,
  updateApplication,
} from '../controllers/application.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  checkDuplicateSchema,
  createApplicationSchema,
  updateApplicationSchema,
} from '../validators/application.validator';

const router = Router();

router.use(requireAuth);
router.get('/export/csv', exportApplicationsCsv);
router.post('/check-duplicate', validateBody(checkDuplicateSchema), checkDuplicateApplication);
router.get('/', listApplications);
router.post('/', validateBody(createApplicationSchema), createApplication);
router.get('/:id', getApplicationById);
router.patch('/:id', validateBody(updateApplicationSchema), updateApplication);
router.post('/:id/duplicate', duplicateApplication);
router.delete('/:id', deleteApplication);

export default router;
