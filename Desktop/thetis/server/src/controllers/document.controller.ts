import { NextFunction, Request, Response } from 'express';
import path from 'path';
import { Application } from '../models/Application';
import { DOCUMENT_TYPES, DocumentRecord } from '../models/Document';
import {
  deleteStoredDocument,
  getCloudinaryDownloadUrl,
  readLocalDocumentBuffer,
  saveDocumentFile,
} from '../services/storage.service';
import { AppError } from '../utils/errors';

const ALLOWED_MIME_TO_TYPE: Record<string, 'PDF' | 'DOCX'> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
};

export async function listDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const docs = await DocumentRecord.find({ userId }).sort({ createdAt: -1 }).lean();

    const usageCounts = await Application.aggregate<{ _id: string; count: number }>([
      { $match: { userId: docs[0]?.userId || undefined } },
      { $project: { docIds: ['$resumeId', '$coverLetterId'] } },
      { $unwind: '$docIds' },
      { $match: { docIds: { $ne: null } } },
      { $group: { _id: { $toString: '$docIds' }, count: { $sum: 1 } } },
    ]);

    const usageMap = new Map(usageCounts.map((u) => [u._id, u.count]));
    const items = docs.map((doc) => ({
      ...doc,
      usageCount: usageMap.get(String(doc._id)) || 0,
    }));

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function uploadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const file = req.file;
    if (!file) {
      throw new AppError(400, 'Please select a PDF or DOCX file to upload', 'FILE_REQUIRED');
    }

    const ext = path.extname(file.originalname).toLowerCase();
    let fileType = ALLOWED_MIME_TO_TYPE[file.mimetype];
    if (!fileType) {
      if (ext === '.pdf') fileType = 'PDF';
      else if (ext === '.docx') fileType = 'DOCX';
    }
    if (!fileType) {
      throw new AppError(400, 'Only PDF and DOCX documents are supported', 'UNSUPPORTED_FILE_TYPE');
    }

    const requestedType = req.body.type as (typeof DOCUMENT_TYPES)[number];
    const docType = DOCUMENT_TYPES.includes(requestedType) ? requestedType : 'Resume';
    const customName = typeof req.body.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 180)
      : path.basename(file.originalname, ext).slice(0, 180);
    const versionLabel = typeof req.body.versionLabel === 'string' && req.body.versionLabel.trim()
      ? req.body.versionLabel.trim().slice(0, 40)
      : 'v1';

    const stored = await saveDocumentFile(file.buffer, userId, file.originalname, fileType);

    const doc = await DocumentRecord.create({
      userId,
      name: customName,
      originalName: file.originalname,
      type: docType,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      fileUrl: stored.fileUrl,
      mimeType:
        fileType === 'PDF'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileType,
      fileSize: file.size,
      versionLabel,
    });

    res.status(201).json({ success: true, data: { document: doc } });
  } catch (err) {
    next(err);
  }
}

export async function renameDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const doc = await DocumentRecord.findOne({ _id: req.params.id, userId });
    if (!doc) {
      throw new AppError(404, 'Document not found', 'DOCUMENT_NOT_FOUND');
    }

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      doc.name = req.body.name.trim().slice(0, 180);
    }
    if (typeof req.body.versionLabel === 'string' && req.body.versionLabel.trim()) {
      doc.versionLabel = req.body.versionLabel.trim().slice(0, 40);
    }
    if (req.body.type && DOCUMENT_TYPES.includes(req.body.type)) {
      doc.type = req.body.type;
    }

    await doc.save();
    res.json({ success: true, data: { document: doc } });
  } catch (err) {
    next(err);
  }
}

export async function downloadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const doc = await DocumentRecord.findOne({ _id: req.params.id, userId });
    if (!doc) {
      throw new AppError(404, 'Document not found', 'DOCUMENT_NOT_FOUND');
    }

    const inline = req.query.inline === 'true' && doc.fileType === 'PDF';

    if (doc.storageProvider === 'cloudinary') {
      const signedUrl = getCloudinaryDownloadUrl(doc.storageKey);
      res.redirect(signedUrl);
      return;
    }

    const buffer = await readLocalDocumentBuffer(doc.storageKey);
    const safeFilename = doc.originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename="${safeFilename}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const doc = await DocumentRecord.findOneAndDelete({ _id: req.params.id, userId });
    if (!doc) {
      throw new AppError(404, 'Document not found', 'DOCUMENT_NOT_FOUND');
    }

    await Promise.all([
      deleteStoredDocument(doc.storageProvider, doc.storageKey),
      Application.updateMany({ userId, resumeId: doc._id }, { $set: { resumeId: null } }),
      Application.updateMany({ userId, coverLetterId: doc._id }, { $set: { coverLetterId: null } }),
    ]);

    res.json({ success: true, data: { deletedId: String(doc._id) } });
  } catch (err) {
    next(err);
  }
}
