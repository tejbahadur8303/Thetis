import mongoose, { Document, Schema } from 'mongoose';

export interface IUserPreferences {
  preferredRoles: string[];
  preferredLocations: string[];
  preferredWorkMode: 'Remote' | 'Hybrid' | 'On-site' | 'Any';
  theme: 'light' | 'dark' | 'system';
}

export interface INotificationSettings {
  emailReminders: boolean;
  inAppReminders: boolean;
  digestFrequency: 'none' | 'daily' | 'weekly';
}

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  avatar: string;
  timezone: string;
  preferences: IUserPreferences;
  notificationSettings: INotificationSettings;
  refreshTokenHash?: string | null;
  resetPasswordTokenHash?: string | null;
  resetPasswordExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    avatar: { type: String, default: '' },
    timezone: { type: String, default: 'UTC' },
    preferences: {
      preferredRoles: { type: [String], default: [] },
      preferredLocations: { type: [String], default: [] },
      preferredWorkMode: {
        type: String,
        enum: ['Remote', 'Hybrid', 'On-site', 'Any'],
        default: 'Any',
      },
      theme: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'system',
      },
    },
    notificationSettings: {
      emailReminders: { type: Boolean, default: false },
      inAppReminders: { type: Boolean, default: true },
      digestFrequency: {
        type: String,
        enum: ['none', 'daily', 'weekly'],
        default: 'daily',
      },
    },
    refreshTokenHash: { type: String, default: null },
    resetPasswordTokenHash: { type: String, default: null },
    resetPasswordExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform(_doc, ret) {
    const obj = { ...ret } as Record<string, unknown>;
    delete obj.passwordHash;
    delete obj.refreshTokenHash;
    delete obj.resetPasswordTokenHash;
    delete obj.resetPasswordExpiresAt;
    return obj;
  },
});

export const User = mongoose.model<IUser>('User', userSchema);
