import { NextFunction, Request, Response } from 'express';
import { Application } from '../models/Application';
import { Notification } from '../models/Notification';
import { Reminder } from '../models/Reminder';
import { AppError } from '../utils/errors';

export async function listReminders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { filter = 'all' } = req.query as { filter?: string };
    const now = new Date();

    const query: Record<string, unknown> = { userId };
    if (filter === 'overdue') {
      query.isCompleted = false;
      query.dueAt = { $lt: now };
    } else if (filter === 'upcoming') {
      query.isCompleted = false;
      query.dueAt = { $gte: now };
    } else if (filter === 'completed') {
      query.isCompleted = true;
    } else if (filter === 'pending') {
      query.isCompleted = false;
    }

    const items = await Reminder.find(query)
      .populate('applicationId', 'companyName jobTitle status')
      .sort({ isCompleted: 1, dueAt: 1 })
      .lean();

    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function createReminder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { applicationId, title, description, type, dueAt, timezone, priority, isCompleted } = req.body;

    if (applicationId) {
      const app = await Application.findOne({ _id: applicationId, userId });
      if (!app) {
        throw new AppError(404, 'Related application not found', 'APPLICATION_NOT_FOUND');
      }
    }

    const reminder = await Reminder.create({
      userId,
      applicationId: applicationId || null,
      title,
      description,
      type,
      dueAt: new Date(dueAt),
      timezone: timezone || 'UTC',
      priority,
      isCompleted: Boolean(isCompleted),
      completedAt: isCompleted ? new Date() : null,
    });

    const populated = await Reminder.findById(reminder._id).populate(
      'applicationId',
      'companyName jobTitle status'
    );

    res.status(201).json({ success: true, data: { reminder: populated } });
  } catch (err) {
    next(err);
  }
}

export async function updateReminder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const reminder = await Reminder.findOne({ _id: req.params.id, userId });
    if (!reminder) {
      throw new AppError(404, 'Reminder not found', 'REMINDER_NOT_FOUND');
    }

    const { snoozeMinutes, isCompleted, dueAt, applicationId, ...rest } = req.body;

    if (applicationId) {
      const app = await Application.findOne({ _id: applicationId, userId });
      if (!app) {
        throw new AppError(404, 'Related application not found', 'APPLICATION_NOT_FOUND');
      }
      reminder.applicationId = app._id as typeof reminder.applicationId;
    } else if (applicationId === null || applicationId === '') {
      reminder.applicationId = null;
    }

    if (typeof snoozeMinutes === 'number' && snoozeMinutes > 0) {
      const base = reminder.dueAt.getTime() > Date.now() ? reminder.dueAt.getTime() : Date.now();
      reminder.dueAt = new Date(base + snoozeMinutes * 60 * 1000);
      reminder.notificationSent = false;
      reminder.emailSent = false;
      await Notification.deleteMany({ userId, reminderId: reminder._id });
    } else if (dueAt) {
      reminder.dueAt = new Date(dueAt);
    }

    if (typeof isCompleted === 'boolean') {
      reminder.isCompleted = isCompleted;
      reminder.completedAt = isCompleted ? new Date() : null;
    }

    Object.assign(reminder, rest);
    await reminder.save();

    const populated = await Reminder.findById(reminder._id).populate(
      'applicationId',
      'companyName jobTitle status'
    );

    res.json({ success: true, data: { reminder: populated } });
  } catch (err) {
    next(err);
  }
}

export async function deleteReminder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, userId });
    if (!reminder) {
      throw new AppError(404, 'Reminder not found', 'REMINDER_NOT_FOUND');
    }
    await Notification.deleteMany({ userId, reminderId: reminder._id });
    res.json({ success: true, data: { deletedId: String(reminder._id) } });
  } catch (err) {
    next(err);
  }
}
