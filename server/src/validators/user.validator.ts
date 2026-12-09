import { z } from 'zod';
import { isValidSafeUrl } from '../utils/url';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  avatar: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .refine((val) => isValidSafeUrl(val), { message: 'Avatar URL must start with http:// or https://' }),
  timezone: z.string().trim().min(1).max(80).optional(),
  preferences: z
    .object({
      preferredRoles: z.array(z.string().trim().max(80)).max(20).optional(),
      preferredLocations: z.array(z.string().trim().max(80)).max(20).optional(),
      preferredWorkMode: z.enum(['Remote', 'Hybrid', 'On-site', 'Any']).optional(),
      theme: z.enum(['light', 'dark', 'system']).optional(),
    })
    .optional(),
  notificationSettings: z
    .object({
      emailReminders: z.boolean().optional(),
      inAppReminders: z.boolean().optional(),
      digestFrequency: z.enum(['none', 'daily', 'weekly']).optional(),
    })
    .optional(),
});
