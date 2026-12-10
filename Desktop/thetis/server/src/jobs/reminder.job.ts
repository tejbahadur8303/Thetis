import cron, { ScheduledTask } from 'node-cron';
import { integrationStatus } from '../config/env';
import { Notification } from '../models/Notification';
import { Reminder } from '../models/Reminder';
import { User } from '../models/User';
import { sendEmail } from '../services/email.service';
import { logger } from '../utils/logger';

/**
 * Processes due, incomplete reminders that have not yet generated a notification.
 * Uses unique index on (userId, reminderId) + atomic update to avoid duplicates.
 */
export async function processDueReminders(): Promise<number> {
  const now = new Date();
  const dueReminders = await Reminder.find({
    isCompleted: false,
    notificationSent: false,
    dueAt: { $lte: now },
  }).limit(50);

  let processed = 0;

  for (const reminder of dueReminders) {
    try {
      const user = await User.findById(reminder.userId);
      if (!user) {
        reminder.notificationSent = true;
        await reminder.save();
        continue;
      }

      if (user.notificationSettings?.inAppReminders !== false) {
        await Notification.updateOne(
          { userId: reminder.userId, reminderId: reminder._id },
          {
            $setOnInsert: {
              userId: reminder.userId,
              reminderId: reminder._id,
              title: reminder.title,
              message: `${reminder.type}: Due ${reminder.dueAt.toISOString().split('T')[0]}`,
              type: 'reminder',
              isRead: false,
              link: '/app/reminders',
            },
          },
          { upsert: true }
        );
      }

      if (integrationStatus.email && user.notificationSettings?.emailReminders) {
        const res = await sendEmail(
          user.email,
          `[Thetis Reminder] ${reminder.title}`,
          `Your ${reminder.type} reminder "${reminder.title}" is due now.\n\n${reminder.description || ''}`
        );
        if (res.sent) {
          reminder.emailSent = true;
        }
      }

      reminder.notificationSent = true;
      await reminder.save();
      processed += 1;
    } catch (err) {
      logger.warn('Failed processing due reminder', {
        reminderId: String(reminder._id),
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return processed;
}

let reminderTask: ScheduledTask | null = null;

export function startReminderJob(): void {
  if (reminderTask) return;
  reminderTask = cron.schedule('* * * * *', () => {
    void processDueReminders();
  });
  logger.info('Reminder scheduler started (every minute)');
}

export function stopReminderJob(): void {
  if (reminderTask) {
    reminderTask.stop();
    reminderTask = null;
  }
}
