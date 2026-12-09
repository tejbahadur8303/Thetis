import { Router } from 'express';
import {
  changePassword,
  deleteAccount,
  exportAccountData,
  updateProfile,
} from '../controllers/user.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { changePasswordSchema } from '../validators/auth.validator';
import { updateProfileSchema } from '../validators/user.validator';

const router = Router();

router.use(requireAuth);
router.patch('/profile', validateBody(updateProfileSchema), updateProfile);
router.post('/change-password', validateBody(changePasswordSchema), changePassword);
router.get('/export', exportAccountData);
router.delete('/account', deleteAccount);

export default router;
