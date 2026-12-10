import { z } from 'zod';
import { INTERVIEW_MODES, INTERVIEW_RESULTS } from '../models/Interview';
import { isValidSafeUrl } from '../utils/url';

export const createInterviewSchema = z.object({
  applicationId: z.string().trim().min(1, 'Related application is required'),
  companyName: z.string().trim().max(140).optional(),
  position: z.string().trim().max(160).optional(),
  round: z.string().trim().min(1, 'Interview round is required').max(100),
  date: z.string().refine((val) => !Number.isNaN(new Date(val).getTime()), {
    message: 'Valid interview date is required',
  }),
  startTime: z.string().trim().min(1, 'Start time is required').max(20),
  endTime: z.string().trim().max(20).optional().default(''),
  timezone: z.string().trim().max(80).optional().default('UTC'),
  mode: z.enum(INTERVIEW_MODES).optional().default('Online'),
  meetingUrl: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default('')
    .refine((val) => isValidSafeUrl(val), { message: 'Meeting URL must start with http:// or https://' }),
  interviewer: z.string().trim().max(160).optional().default(''),
  notes: z.string().max(5000).optional().default(''),
  feedback: z.string().max(5000).optional().default(''),
  result: z.enum(INTERVIEW_RESULTS).optional().default('Scheduled'),
});

export const updateInterviewSchema = createInterviewSchema.partial();
