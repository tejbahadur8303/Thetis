import { NextFunction, Request, Response } from 'express';
import { Application } from '../models/Application';
import { Company } from '../models/Company';
import { Interview } from '../models/Interview';
import { Reminder } from '../models/Reminder';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function globalSearch(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (!q) {
      res.json({
        success: true,
        data: { applications: [], companies: [], interviews: [], reminders: [] },
      });
      return;
    }

    const regex = new RegExp(escapeRegex(q), 'i');

    const [applications, companies, interviews, reminders] = await Promise.all([
      Application.find({
        userId,
        $or: [
          { companyName: regex },
          { jobTitle: regex },
          { 'recruiter.name': regex },
          { notes: regex },
          { tags: regex },
          { location: regex },
        ],
      })
        .sort({ updatedAt: -1 })
        .limit(8)
        .select('companyName jobTitle status location tags updatedAt')
        .lean(),
      Company.find({
        userId,
        $or: [{ name: regex }, { industry: regex }, { location: regex }, { notes: regex }],
      })
        .sort({ name: 1 })
        .limit(6)
        .select('name industry location website')
        .lean(),
      Interview.find({
        userId,
        $or: [{ companyName: regex }, { position: regex }, { round: regex }, { interviewer: regex }, { notes: regex }],
      })
        .sort({ date: -1 })
        .limit(5)
        .select('applicationId companyName position round date startTime')
        .lean(),
      Reminder.find({
        userId,
        $or: [{ title: regex }, { description: regex }],
      })
        .sort({ dueAt: 1 })
        .limit(5)
        .select('title type dueAt isCompleted applicationId')
        .lean(),
    ]);

    res.json({
      success: true,
      data: { applications, companies, interviews, reminders },
    });
  } catch (err) {
    next(err);
  }
}
