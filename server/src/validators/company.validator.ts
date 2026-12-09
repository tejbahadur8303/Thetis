import { z } from 'zod';
import { isValidSafeUrl } from '../utils/url';

const safeUrl = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .default('')
  .refine((val) => isValidSafeUrl(val), {
    message: 'URL must start with http:// or https://',
  });

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(140),
  logo: safeUrl,
  website: safeUrl,
  careersPage: safeUrl,
  linkedIn: safeUrl,
  glassdoor: safeUrl,
  location: z.string().trim().max(140).optional().default(''),
  industry: z.string().trim().max(100).optional().default(''),
  description: z.string().max(3000).optional().default(''),
  notes: z.string().max(5000).optional().default(''),
  contactInfo: z.string().max(500).optional().default(''),
  isFavorite: z.boolean().optional().default(false),
});

export const updateCompanySchema = createCompanySchema.partial();
