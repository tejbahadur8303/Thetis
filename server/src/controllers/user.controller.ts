import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { Application } from '../models/Application';
import { Company } from '../models/Company';
import { DocumentRecord } from '../models/Document';
import { Interview } from '../models/Interview';
import { Notification } from '../models/Notification';
import { Reminder } from '../models/Reminder';
import { User } from '../models/User';
import { deleteStoredDocument } from '../services/storage.service';
import { AppError } from '../utils/errors';

export async function updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    const { name, email, avatar, timezone, preferences, notificationSettings } = req.body;

    if (email && email !== user.email) {
      const existing = await User.findOne({ email, _id: { $ne: userId } });
      if (existing) {
        throw new AppError(409, 'Email is already in use by another account', 'EMAIL_EXISTS');
      }
      user.email = email;
    }

    if (name !== undefined) user.name = name;
    if (avatar !== undefined) user.avatar = avatar;
    if (timezone !== undefined) user.timezone = timezone;
    if (preferences) {
      user.preferences = {
        ...user.preferences,
        ...preferences,
      };
    }
    if (notificationSettings) {
      user.notificationSettings = {
        ...user.notificationSettings,
        ...notificationSettings,
      };
    }

    await user.save();
    res.json({ success: true, data: { user: user.toJSON() } });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    const user = await User.findById(req.user!.userId);
    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ success: true, data: { message: 'Password updated successfully' } });
  } catch (err) {
    next(err);
  }
}

export async function exportAccountData(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const [user, applications, companies, reminders, interviews, documents] = await Promise.all([
      User.findById(userId),
      Application.find({ userId }).lean(),
      Company.find({ userId }).lean(),
      Reminder.find({ userId }).lean(),
      Interview.find({ userId }).lean(),
      DocumentRecord.find({ userId }).lean(),
    ]);

    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      user: user.toJSON(),
      applications,
      companies,
      reminders,
      interviews,
      documents,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="thetis-export.json"');
    res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const docs = await DocumentRecord.find({ userId });
    await Promise.all(docs.map((d) => deleteStoredDocument(d.storageProvider, d.storageKey)));

    await Promise.all([
      Application.deleteMany({ userId }),
      Company.deleteMany({ userId }),
      Reminder.deleteMany({ userId }),
      Interview.deleteMany({ userId }),
      DocumentRecord.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    res.clearCookie('thetis_access', { path: '/' });
    res.clearCookie('thetis_refresh', { path: '/api/auth' });
    res.json({ success: true, data: { message: 'Account and all associated data deleted' } });
  } catch (err) {
    next(err);
  }
}
