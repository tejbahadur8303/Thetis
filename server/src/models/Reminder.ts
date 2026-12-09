import mongoose, { Document, Schema, Types } from 'mongoose';

export const REMINDER_TYPES = [
  'Application follow-up',
  'Interview',
  'Online assessment',
  'Assignment submission',
  'Application deadline',
  'Recruiter follow-up',
  'Custom reminder',
] as const;

export type ReminderType = (typeof REMINDER_TYPES)[number];

export interface IReminder extends Document {
  userId: Types.ObjectId;
  applicationId?: Types.ObjectId | null;
  title: string;
  description: string;
  type: ReminderType;
  dueAt: Date;
  timezone: string;
  priority: 'Low' | 'Medium' | 'High';
  isCompleted: boolean;
  completedAt?: Date | null;
  notificationSent: boolean;
  emailSent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reminderSchema = new Schema<IReminder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', maxlength: 2000 },
    type: { type: String, enum: REMINDER_TYPES, default: 'Application follow-up' },
    dueAt: { type: Date, required: true, index: true },
    timezone: { type: String, default: 'UTC' },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    isCompleted: { type: Boolean, default: false, index: true },
    completedAt: { type: Date, default: null },
    notificationSent: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reminderSchema.index({ userId: 1, isCompleted: 1, dueAt: 1 });
reminderSchema.index({ isCompleted: 1, notificationSent: 1, dueAt: 1 });

export const Reminder = mongoose.model<IReminder>('Reminder', reminderSchema);
