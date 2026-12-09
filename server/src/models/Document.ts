import mongoose, { Document, Schema, Types } from 'mongoose';

export const DOCUMENT_TYPES = ['Resume', 'Cover letter', 'Certificate', 'Portfolio', 'Other'] as const;

export interface IDocumentRecord extends Document {
  userId: Types.ObjectId;
  name: string;
  originalName: string;
  type: (typeof DOCUMENT_TYPES)[number];
  storageProvider: 'local' | 'cloudinary';
  fileUrl: string;
  storageKey: string;
  mimeType: string;
  fileType: 'PDF' | 'DOCX';
  fileSize: number;
  versionLabel: string;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocumentRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    originalName: { type: String, required: true, trim: true, maxlength: 240 },
    type: { type: String, enum: DOCUMENT_TYPES, default: 'Resume' },
    storageProvider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    fileUrl: { type: String, default: '' },
    storageKey: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileType: { type: String, enum: ['PDF', 'DOCX'], required: true },
    fileSize: { type: Number, required: true, min: 1 },
    versionLabel: { type: String, default: 'v1', trim: true, maxlength: 40 },
  },
  { timestamps: true }
);

documentSchema.index({ userId: 1, createdAt: -1 });

export const DocumentRecord = mongoose.model<IDocumentRecord>('Document', documentSchema);
