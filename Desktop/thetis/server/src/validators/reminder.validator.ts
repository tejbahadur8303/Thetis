import { z } from 'zod';
import { REMINDER_TYPES } from '../models/Reminder';

export const createReminderSchema = z.object({
  applicationId: z.string().trim().optional().nullable(),
  title: z.string().trim().min(1, 'Reminder title is required').max(180),
  description: z.string().max(2000).optional().default(''),
  type: z.enum(REMINDER_TYPES).optional().default('Application follow-up'),
  dueAt: z.string().refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Valid due date and time are required',
  }),
  timezone: z.string().trim().max(80).optional().default('UTC'),
  priority: z.enum(['Low', 'Medium', 'High']).optional().default('Medium'),
  isCompleted: z.boolean().optional().default(false),
});

export const updateReminderSchema = createReminderSchema.partial().extend({
  snoozeMinutes: z.coerce.number().int().positive().max(43200).optional(),
});
