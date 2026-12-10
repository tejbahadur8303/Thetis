import { NextFunction, Request, Response } from 'express';
import { Notification } from '../models/Notification';
import { AppError } from '../utils/errors';

export async function listNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const [items, unreadCount] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ userId, isRead: false }),
    ]);
    res.json({ success: true, data: { items, unreadCount } });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notif) {
      throw new AppError(404, 'Notification not found', 'NOTIFICATION_NOT_FOUND');
    }
    res.json({ success: true, data: { notification: notif } });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, data: { message: 'All notifications marked as read' } });
  } catch (err) {
    next(err);
  }
}
