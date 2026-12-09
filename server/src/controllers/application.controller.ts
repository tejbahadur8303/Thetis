import { NextFunction, Request, Response } from 'express';
import mongoose, { FilterQuery } from 'mongoose';
import { Application, IApplication } from '../models/Application';
import { Company } from '../models/Company';
import { DocumentRecord } from '../models/Document';
import { Interview } from '../models/Interview';
import { Reminder } from '../models/Reminder';
import { AppError } from '../utils/errors';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listApplications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const {
      search,
      status,
      source,
      jobType,
      workMode,
      priority,
      location,
      isFavorite,
      isArchived,
      appliedFrom,
      appliedTo,
      deadlineBefore,
      sort = 'newest',
      page = '1',
      limit = '20',
    } = req.query as Record<string, string | undefined>;

    const filter: FilterQuery<IApplication> = {
      userId: new mongoose.Types.ObjectId(userId),
      isArchived: isArchived === 'true',
    };

    if (status && status !== 'all') {
      const statuses = status.split(',').map((s) => s.trim()).filter(Boolean);
      filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
    }
    if (source && source !== 'all') filter.source = source;
    if (jobType && jobType !== 'all') filter.jobType = jobType;
    if (workMode && workMode !== 'all') filter.workMode = workMode;
    if (priority && priority !== 'all') filter.priority = priority;
    if (isFavorite === 'true') filter.isFavorite = true;
    if (location) {
      filter.location = { $regex: escapeRegex(location), $options: 'i' };
    }

    if (appliedFrom || appliedTo) {
      filter.appliedAt = {};
      if (appliedFrom) filter.appliedAt.$gte = new Date(appliedFrom);
      if (appliedTo) filter.appliedAt.$lte = new Date(appliedTo);
    }

    if (deadlineBefore) {
      filter.deadline = { $lte: new Date(deadlineBefore), $ne: null };
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { companyName: regex },
        { jobTitle: regex },
        { location: regex },
        { notes: regex },
        { tags: regex },
        { 'recruiter.name': regex },
      ];
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      newest: { appliedAt: -1, createdAt: -1 },
      oldest: { appliedAt: 1, createdAt: 1 },
      company: { companyName: 1, createdAt: -1 },
      deadline: { deadline: 1, createdAt: -1 },
      status: { status: 1, createdAt: -1 },
    };

    const pageNum = Math.max(1, Number.parseInt(page || '1', 10) || 1);
    const limitNum = Math.min(200, Math.max(1, Number.parseInt(limit || '20', 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Application.find(filter)
        .populate('resumeId', 'name fileType versionLabel')
        .populate('coverLetterId', 'name fileType versionLabel')
        .sort(sortMap[sort] || sortMap.newest)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Application.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const app = await Application.findOne({ _id: req.params.id, userId })
      .populate('companyId')
      .populate('resumeId', 'name fileType versionLabel createdAt')
      .populate('coverLetterId', 'name fileType versionLabel createdAt');

    if (!app) {
      throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
    }

    const [interviews, reminders] = await Promise.all([
      Interview.find({ userId, applicationId: app._id }).sort({ date: 1 }),
      Reminder.find({ userId, applicationId: app._id }).sort({ dueAt: 1 }),
    ]);

    res.json({
      success: true,
      data: {
        application: app,
        interviews,
        reminders,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkDuplicateApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { companyName, jobTitle, originalJobUrl } = req.body as {
      companyName: string;
      jobTitle: string;
      originalJobUrl?: string;
    };

    const orClauses: FilterQuery<IApplication>[] = [
      {
        companyName: new RegExp(`^${escapeRegex(companyName.trim())}$`, 'i'),
        jobTitle: new RegExp(`^${escapeRegex(jobTitle.trim())}$`, 'i'),
      },
    ];

    if (originalJobUrl && originalJobUrl.trim()) {
      orClauses.push({ originalJobUrl: originalJobUrl.trim() });
    }

    const matches = await Application.find({
      userId,
      isArchived: false,
      $or: orClauses,
    })
      .select('companyName jobTitle originalJobUrl status appliedAt')
      .limit(5)
      .lean();

    res.json({
      success: true,
      data: {
        isDuplicate: matches.length > 0,
        matches,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const body = req.body;

    // Validate ownership of referenced documents or company if provided
    let resolvedCompanyId: mongoose.Types.ObjectId | null = null;
    if (body.companyId) {
      const company = await Company.findOne({ _id: body.companyId, userId });
      if (!company) {
        throw new AppError(404, 'Referenced company not found', 'COMPANY_NOT_FOUND');
      }
      resolvedCompanyId = company._id as mongoose.Types.ObjectId;
    } else if (body.companyName) {
      const normalized = body.companyName.trim().toLowerCase();
      const existingCompany = await Company.findOne({ userId, normalizedName: normalized });
      if (existingCompany) {
        resolvedCompanyId = existingCompany._id as mongoose.Types.ObjectId;
      }
    }

    if (body.resumeId) {
      const doc = await DocumentRecord.findOne({ _id: body.resumeId, userId });
      if (!doc) {
        throw new AppError(404, 'Referenced resume not found', 'DOCUMENT_NOT_FOUND');
      }
    }
    if (body.coverLetterId) {
      const doc = await DocumentRecord.findOne({ _id: body.coverLetterId, userId });
      if (!doc) {
        throw new AppError(404, 'Referenced cover letter not found', 'DOCUMENT_NOT_FOUND');
      }
    }

    if (!body.allowDuplicate) {
      const orClauses: FilterQuery<IApplication>[] = [
        {
          companyName: new RegExp(`^${escapeRegex(body.companyName.trim())}$`, 'i'),
          jobTitle: new RegExp(`^${escapeRegex(body.jobTitle.trim())}$`, 'i'),
        },
      ];
      if (body.originalJobUrl && body.originalJobUrl.trim()) {
        orClauses.push({ originalJobUrl: body.originalJobUrl.trim() });
      }
      const duplicate = await Application.findOne({ userId, isArchived: false, $or: orClauses }).lean();
      if (duplicate) {
        throw new AppError(
          409,
          `A similar application for ${duplicate.jobTitle} at ${duplicate.companyName} already exists.`,
          'DUPLICATE_APPLICATION',
          { existingId: duplicate._id }
        );
      }
    }

    const appliedAt =
      body.appliedAt !== undefined
        ? body.appliedAt
        : body.status && body.status !== 'Wishlist'
          ? new Date()
          : null;

    const app = await Application.create({
      ...body,
      userId,
      companyId: resolvedCompanyId,
      resumeId: body.resumeId || null,
      coverLetterId: body.coverLetterId || null,
      appliedAt,
      statusHistory: [{ status: body.status || 'Applied', changedAt: new Date() }],
    });

    res.status(201).json({ success: true, data: { application: app } });
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const existing = await Application.findOne({ _id: req.params.id, userId });
    if (!existing) {
      throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
    }

    const updates = { ...req.body };
    delete updates.userId;
    delete updates.allowDuplicate;

    if (updates.companyId) {
      const company = await Company.findOne({ _id: updates.companyId, userId });
      if (!company) {
        throw new AppError(404, 'Referenced company not found', 'COMPANY_NOT_FOUND');
      }
    }

    if (updates.resumeId) {
      const doc = await DocumentRecord.findOne({ _id: updates.resumeId, userId });
      if (!doc) throw new AppError(404, 'Referenced resume not found', 'DOCUMENT_NOT_FOUND');
    }
    if (updates.coverLetterId) {
      const doc = await DocumentRecord.findOne({ _id: updates.coverLetterId, userId });
      if (!doc) throw new AppError(404, 'Referenced cover letter not found', 'DOCUMENT_NOT_FOUND');
    }

    if (updates.status && updates.status !== existing.status) {
      existing.statusHistory.push({ status: updates.status, changedAt: new Date() });
      if (
        ['Assessment', 'Interview', 'Offer', 'Rejected'].includes(updates.status) &&
        !existing.firstResponseAt
      ) {
        existing.firstResponseAt = new Date();
      }
      if (updates.status !== 'Wishlist' && !existing.appliedAt && !updates.appliedAt) {
        existing.appliedAt = new Date();
      }
    }

    Object.assign(existing, updates);
    await existing.save();

    res.json({ success: true, data: { application: existing } });
  } catch (err) {
    next(err);
  }
}

export async function duplicateApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const source = await Application.findOne({ _id: req.params.id, userId }).lean();
    if (!source) {
      throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
    }

    const { _id, createdAt, updatedAt, statusHistory, ...rest } = source;
    const copy = await Application.create({
      ...rest,
      userId,
      jobTitle: `${source.jobTitle} (Copy)`,
      status: 'Wishlist',
      isArchived: false,
      firstResponseAt: null,
      statusHistory: [{ status: 'Wishlist', changedAt: new Date() }],
    });

    res.status(201).json({ success: true, data: { application: copy } });
  } catch (err) {
    next(err);
  }
}

export async function deleteApplication(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const app = await Application.findOneAndDelete({ _id: req.params.id, userId });
    if (!app) {
      throw new AppError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
    }

    await Promise.all([
      Interview.deleteMany({ userId, applicationId: app._id }),
      Reminder.updateMany({ userId, applicationId: app._id }, { $set: { applicationId: null } }),
    ]);

    res.json({ success: true, data: { deletedId: String(app._id) } });
  } catch (err) {
    next(err);
  }
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportApplicationsCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const apps = await Application.find({ userId }).sort({ createdAt: -1 }).lean();

    const headers = [
      'Company',
      'Job Title',
      'Status',
      'Job Type',
      'Work Mode',
      'Location',
      'Source',
      'Applied Date',
      'Deadline',
      'Priority',
      'Salary',
      'Currency',
      'Original Job URL',
      'Company Website',
      'Application URL',
      'Tags',
      'Notes',
    ];

    const rows = apps.map((a) => [
      a.companyName,
      a.jobTitle,
      a.status,
      a.jobType,
      a.workMode,
      a.location,
      a.source,
      a.appliedAt ? new Date(a.appliedAt).toISOString().split('T')[0] : '',
      a.deadline ? new Date(a.deadline).toISOString().split('T')[0] : '',
      a.priority,
      a.salary ?? '',
      a.currency,
      a.originalJobUrl,
      a.companyWebsite,
      a.applicationUrl,
      (a.tags || []).join('; '),
      a.notes,
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="thetis-applications.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
