import mongoose, { Document, Schema, Types } from 'mongoose';

export const JOB_TYPES = ['Internship', 'Full-time', 'Part-time', 'Co-op', 'Contract', 'Freelance'] as const;
export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'] as const;
export const APPLICATION_SOURCES = [
  'LinkedIn',
  'Wellfound',
  'YC Work at a Startup',
  'Internshala',
  'Indeed',
  'Naukri',
  'Company Careers Page',
  'Referral',
  'Other',
] as const;
export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;

export type JobType = (typeof JOB_TYPES)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type ApplicationSource = (typeof APPLICATION_SOURCES)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

export interface IApplication extends Document {
  userId: Types.ObjectId;
  companyId?: Types.ObjectId | null;
  companyName: string;
  companyLogo: string;
  jobTitle: string;
  description: string;
  jobType: JobType;
  employmentType: string;
  workMode: WorkMode;
  location: string;
  country: string;
  salary?: number | null;
  currency: string;
  source: ApplicationSource;
  originalJobUrl: string;
  companyWebsite: string;
  applicationUrl: string;
  dateDiscovered?: Date | null;
  appliedAt?: Date | null;
  deadline?: Date | null;
  status: ApplicationStatus;
  firstResponseAt?: Date | null;
  resumeId?: Types.ObjectId | null;
  coverLetterId?: Types.ObjectId | null;
  coverLetterText: string;
  recruiter: {
    name: string;
    email: string;
  };
  notes: string;
  tags: string[];
  priority: Priority;
  isFavorite: boolean;
  isArchived: boolean;
  statusHistory: Array<{
    status: ApplicationStatus;
    changedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    companyName: { type: String, required: true, trim: true, maxlength: 140 },
    companyLogo: { type: String, default: '' },
    jobTitle: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 10000 },
    jobType: { type: String, enum: JOB_TYPES, default: 'Full-time' },
    employmentType: { type: String, default: '', trim: true, maxlength: 80 },
    workMode: { type: String, enum: WORK_MODES, default: 'Hybrid' },
    location: { type: String, default: '', trim: true, maxlength: 140 },
    country: { type: String, default: '', trim: true, maxlength: 100 },
    salary: { type: Number, default: null, min: 0 },
    currency: { type: String, default: 'USD', trim: true, maxlength: 10 },
    source: { type: String, enum: APPLICATION_SOURCES, default: 'Company Careers Page' },
    originalJobUrl: { type: String, default: '' },
    companyWebsite: { type: String, default: '' },
    applicationUrl: { type: String, default: '' },
    dateDiscovered: { type: Date, default: null },
    appliedAt: { type: Date, default: null },
    deadline: { type: Date, default: null },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'Applied', index: true },
    firstResponseAt: { type: Date, default: null },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Document', default: null },
    coverLetterId: { type: Schema.Types.ObjectId, ref: 'Document', default: null },
    coverLetterText: { type: String, default: '', maxlength: 10000 },
    recruiter: {
      name: { type: String, default: '', trim: true, maxlength: 120 },
      email: { type: String, default: '', trim: true, maxlength: 160 },
    },
    notes: { type: String, default: '', maxlength: 10000 },
    tags: { type: [String], default: [] },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    isFavorite: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false, index: true },
    statusHistory: {
      type: [
        {
          status: { type: String, enum: APPLICATION_STATUSES, required: true },
          changedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, status: 1, isArchived: 1 });
applicationSchema.index({ userId: 1, appliedAt: -1 });
applicationSchema.index({ userId: 1, deadline: 1 });
applicationSchema.index({ userId: 1, companyName: 1, jobTitle: 1 });

export const Application = mongoose.model<IApplication>('Application', applicationSchema);
