import { z } from 'zod';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  JOB_TYPES,
  PRIORITIES,
  WORK_MODES,
} from '../models/Application';
import { isValidSafeUrl } from '../utils/url';

const safeUrlField = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .default('')
  .refine((val) => isValidSafeUrl(val), {
    message: 'URL must start with http:// or https://',
  });

const optionalDateField = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (!val || val === '') return null;
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const createApplicationSchema = z.object({
  companyId: z.string().trim().optional().nullable(),
  companyName: z.string().trim().min(1, 'Company name is required').max(140),
  companyLogo: safeUrlField,
  jobTitle: z.string().trim().min(1, 'Job title is required').max(160),
  description: z.string().max(10000).optional().default(''),
  jobType: z.enum(JOB_TYPES).optional().default('Full-time'),
  employmentType: z.string().trim().max(80).optional().default(''),
  workMode: z.enum(WORK_MODES).optional().default('Hybrid'),
  location: z.string().trim().max(140).optional().default(''),
  country: z.string().trim().max(100).optional().default(''),
  salary: z.union([z.coerce.number().min(0), z.literal(''), z.null()]).optional().transform((v) => (v === '' || v === undefined ? null : v)),
  currency: z.string().trim().max(10).optional().default('USD'),
  source: z.enum(APPLICATION_SOURCES).optional().default('Company Careers Page'),
  originalJobUrl: safeUrlField,
  companyWebsite: safeUrlField,
  applicationUrl: safeUrlField,
  dateDiscovered: optionalDateField,
  appliedAt: optionalDateField,
  deadline: optionalDateField,
  status: z.enum(APPLICATION_STATUSES).optional().default('Applied'),
  resumeId: z.string().trim().optional().nullable(),
  coverLetterId: z.string().trim().optional().nullable(),
  coverLetterText: z.string().max(10000).optional().default(''),
  recruiter: z
    .object({
      name: z.string().trim().max(120).optional().default(''),
      email: z.string().trim().max(160).optional().default(''),
    })
    .optional()
    .default({ name: '', email: '' }),
  notes: z.string().max(10000).optional().default(''),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  isFavorite: z.boolean().optional().default(false),
  isArchived: z.boolean().optional().default(false),
  allowDuplicate: z.boolean().optional().default(false),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const checkDuplicateSchema = z.object({
  companyName: z.string().trim().min(1),
  jobTitle: z.string().trim().min(1),
  originalJobUrl: z.string().trim().optional().default(''),
});
