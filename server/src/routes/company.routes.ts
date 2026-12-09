import { Router } from 'express';
import {
  createCompany,
  deleteCompany,
  getCompanyById,
  listCompanies,
  updateCompany,
} from '../controllers/company.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createCompanySchema, updateCompanySchema } from '../validators/company.validator';

const router = Router();

router.use(requireAuth);
router.get('/', listCompanies);
router.post('/', validateBody(createCompanySchema), createCompany);
router.get('/:id', getCompanyById);
router.patch('/:id', validateBody(updateCompanySchema), updateCompany);
router.delete('/:id', deleteCompany);

export default router;
