import mongoose, { Document, Schema, Types } from 'mongoose';

export interface INotification extends Document {
  userId: Types.ObjectId;
  reminderId?: Types.ObjectId | null;
  title: string;
  message: string;
  type: 'reminder' | 'interview' | 'system';
  isRead: boolean;
  link?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reminderId: { type: Schema.Types.ObjectId, ref: 'Reminder', default: null },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    message: { type: String, required: true, maxlength: 500 },
    type: { type: String, enum: ['reminder', 'interview', 'system'], default: 'reminder' },
    isRead: { type: Boolean, default: false, index: true },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);

notificationSchema.index(
  { userId: 1, reminderId: 1 },
  { unique: true, partialFilterExpression: { reminderId: { $type: 'objectId' } } }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
