import { Router } from 'express';
import {
  createReminder,
  deleteReminder,
  listReminders,
  updateReminder,
} from '../controllers/reminder.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createReminderSchema, updateReminderSchema } from '../validators/reminder.validator';

const router = Router();

router.use(requireAuth);
router.get('/', listReminders);
router.post('/', validateBody(createReminderSchema), createReminder);
router.patch('/:id', validateBody(updateReminderSchema), updateReminder);
router.delete('/:id', deleteReminder);

export default router;
