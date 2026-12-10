import { z } from 'zod';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  JOB_TYPES,
  PRIORITIES,
  WORK_MODES,
} from '@/types';
import { isSafeExternalUrl } from '@/utils/format';

const optionalSafeUrl = z
  .string()
  .trim()
  .refine((val) => !val || isSafeExternalUrl(val), {
    message: 'Enter a valid URL starting with http:// or https://',
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const quickAddApplicationSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required'),
  jobTitle: z.string().trim().min(1, 'Role / Job title is required'),
  originalJobUrl: optionalSafeUrl,
  applicationUrl: optionalSafeUrl,
  companyWebsite: optionalSafeUrl,
  source: z.enum(APPLICATION_SOURCES),
  location: z.string().trim(),
  jobType: z.enum(JOB_TYPES),
  workMode: z.enum(WORK_MODES),
  appliedAt: z.string(),
  status: z.enum(APPLICATION_STATUSES),
  priority: z.enum(PRIORITIES),
  notes: z.string(),
});

export const companySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required'),
  website: optionalSafeUrl,
  careersPage: optionalSafeUrl,
  linkedIn: optionalSafeUrl,
  glassdoor: optionalSafeUrl,
  logo: optionalSafeUrl,
  location: z.string().trim(),
  industry: z.string().trim(),
  description: z.string(),
  notes: z.string(),
  contactInfo: z.string(),
});
