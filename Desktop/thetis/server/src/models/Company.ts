import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICompany extends Document {
  userId: Types.ObjectId;
  name: string;
  normalizedName: string;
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
  createdAt: Date;
  updatedAt: Date;
}

const companySchema = new Schema<ICompany>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    logo: { type: String, default: '' },
    website: { type: String, default: '' },
    careersPage: { type: String, default: '' },
    linkedIn: { type: String, default: '' },
    glassdoor: { type: String, default: '' },
    location: { type: String, default: '', trim: true, maxlength: 140 },
    industry: { type: String, default: '', trim: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 3000 },
    notes: { type: String, default: '', maxlength: 5000 },
    contactInfo: { type: String, default: '', maxlength: 500 },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

companySchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

export const Company = mongoose.model<ICompany>('Company', companySchema);
