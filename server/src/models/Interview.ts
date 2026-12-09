import mongoose, { Document, Schema, Types } from 'mongoose';

export const INTERVIEW_MODES = ['Online', 'Phone', 'In-person'] as const;
export const INTERVIEW_RESULTS = ['Scheduled', 'Completed', 'Passed', 'Failed', 'Cancelled'] as const;

export interface IInterview extends Document {
  userId: Types.ObjectId;
  applicationId: Types.ObjectId;
  companyName: string;
  position: string;
  round: string;
  date: Date;
  startTime: string;
  endTime: string;
  timezone: string;
  mode: (typeof INTERVIEW_MODES)[number];
  meetingUrl: string;
  interviewer: string;
  notes: string;
  feedback: string;
  result: (typeof INTERVIEW_RESULTS)[number];
  createdAt: Date;
  updatedAt: Date;
}

const interviewSchema = new Schema<IInterview>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
    companyName: { type: String, required: true, trim: true, maxlength: 140 },
    position: { type: String, required: true, trim: true, maxlength: 160 },
    round: { type: String, required: true, trim: true, maxlength: 100 },
    date: { type: Date, required: true, index: true },
    startTime: { type: String, required: true, trim: true, maxlength: 20 },
    endTime: { type: String, default: '', trim: true, maxlength: 20 },
    timezone: { type: String, default: 'UTC' },
    mode: { type: String, enum: INTERVIEW_MODES, default: 'Online' },
    meetingUrl: { type: String, default: '' },
    interviewer: { type: String, default: '', trim: true, maxlength: 160 },
    notes: { type: String, default: '', maxlength: 5000 },
    feedback: { type: String, default: '', maxlength: 5000 },
    result: { type: String, enum: INTERVIEW_RESULTS, default: 'Scheduled' },
  },
  { timestamps: true }
);

interviewSchema.index({ userId: 1, date: 1 });

export const Interview = mongoose.model<IInterview>('Interview', interviewSchema);
