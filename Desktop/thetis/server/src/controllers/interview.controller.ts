import { NextFunction, Request, Response } from 'express';
import { Application } from '../models/Application';
import { Interview } from '../models/Interview';
import { AppError } from '../utils/errors';

export async function listInterviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { from, to, result } = req.query as { from?: string; to?: string; result?: string };

    const query: Record<string, unknown> = { userId };
    if (result && result !== 'all') query.result = result;
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lte = new Date(to);
      query.date = range;
    }

    const items = await Interview.find(query)
      .populate('applicationId', 'companyName jobTitle status originalJobUrl')
      .sort({ date: 1, startTime: 1 })
      .lean();

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function createInterview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const body = req.body;

    const app = await Application.findOne({ _id: body.applicationId, userId });
    if (!app) {
      throw new AppError(404, 'Related application not found', 'APPLICATION_NOT_FOUND');
    }

    const interview = await Interview.create({
      ...body,
      userId,
      applicationId: app._id,
      companyName: body.companyName?.trim() || app.companyName,
      position: body.position?.trim() || app.jobTitle,
      date: new Date(body.date),
    });

    if (['Wishlist', 'Applied', 'Assessment'].includes(app.status)) {
      app.status = 'Interview';
      if (!app.firstResponseAt) app.firstResponseAt = new Date();
      app.statusHistory.push({ status: 'Interview', changedAt: new Date() });
      await app.save();
    }

    res.status(201).json({ success: true, data: { interview } });
  } catch (err) {
    next(err);
  }
}

export async function updateInterview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const interview = await Interview.findOne({ _id: req.params.id, userId });
    if (!interview) {
      throw new AppError(404, 'Interview not found', 'INTERVIEW_NOT_FOUND');
    }

    const updates = { ...req.body };
    delete updates.userId;

    if (updates.applicationId) {
      const app = await Application.findOne({ _id: updates.applicationId, userId });
      if (!app) {
        throw new AppError(404, 'Related application not found', 'APPLICATION_NOT_FOUND');
      }
      updates.companyName = updates.companyName || app.companyName;
      updates.position = updates.position || app.jobTitle;
    }

    if (updates.date) {
      updates.date = new Date(updates.date);
    }

    Object.assign(interview, updates);
    await interview.save();

    res.json({ success: true, data: { interview } });
  } catch (err) {
    next(err);
  }
}

export async function deleteInterview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const interview = await Interview.findOneAndDelete({ _id: req.params.id, userId });
    if (!interview) {
      throw new AppError(404, 'Interview not found', 'INTERVIEW_NOT_FOUND');
    }

    res.json({ success: true, data: { deletedId: String(interview._id) } });
  } catch (err) {
    next(err);
  }
}
