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
export const REMINDER_TYPES = [
  'Application follow-up',
  'Interview',
  'Online assessment',
  'Assignment submission',
  'Application deadline',
  'Recruiter follow-up',
  'Custom reminder',
] as const;
export const INTERVIEW_MODES = ['Online', 'Phone', 'In-person'] as const;
export const INTERVIEW_RESULTS = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'] as const;
export const DOCUMENT_TYPES = ['Resume', 'Cover letter', 'Certificate', 'Portfolio', 'Other'] as const;

export type JobType = (typeof JOB_TYPES)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type ApplicationSource = (typeof APPLICATION_SOURCES)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ReminderType = (typeof REMINDER_TYPES)[number];
export type InterviewMode = (typeof INTERVIEW_MODES)[number];
export type InterviewResult = (typeof INTERVIEW_RESULTS)[number];
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export interface User {
  _id: string;
  name: string;
  email: string;
  avatar: string;
  timezone: string;
  preferences: {
    preferredRoles: string[];
    preferredLocations: string[];
    preferredWorkMode: 'Remote' | 'Hybrid' | 'On-site' | 'Any';
    theme: 'light' | 'dark' | 'system';
  };
  notificationSettings: {
    emailReminders: boolean;
    inAppReminders: boolean;
    digestFrequency: 'none' | 'daily' | 'weekly';
  };
  createdAt: string;
}

export interface DocumentRef {
  _id: string;
  name: string;
  originalName?: string;
  type: DocumentType;
  fileType: 'PDF' | 'DOCX';
  fileSize: number;
  versionLabel: string;
  usageCount?: number;
  createdAt: string;
}

export interface Company {
  _id: string;
  name: string;
  logo: string;
  website: string;
  careersPage: string;
  linkedIn: string;
  glassdoor: string;
  location: string;
  industry: string;
  description: string;
  notes: string;
  contactInfo: string;
  isFavorite: boolean;
  applicationCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  _id: string;
  companyId?: string | Company | null;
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
  dateDiscovered?: string | null;
  appliedAt?: string | null;
  deadline?: string | null;
  status: ApplicationStatus;
  firstResponseAt?: string | null;
  resumeId?: string | DocumentRef | null;
  coverLetterId?: string | DocumentRef | null;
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
  statusHistory?: Array<{ status: ApplicationStatus; changedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  _id: string;
  applicationId?: { _id: string; companyName: string; jobTitle: string; status: ApplicationStatus } | string | null;
  title: string;
  description: string;
  type: ReminderType;
  dueAt: string;
  timezone: string;
  priority: Priority;
  isCompleted: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface Interview {
  _id: string;
  applicationId: { _id: string; companyName: string; jobTitle: string; status: ApplicationStatus; originalJobUrl?: string } | string;
  companyName: string;
  position: string;
  round: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  mode: InterviewMode;
  meetingUrl: string;
  interviewer: string;
  notes: string;
  feedback: string;
  result: InterviewResult;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'reminder' | 'interview' | 'system';
  isRead: boolean;
  link?: string;
  createdAt: string;
}
