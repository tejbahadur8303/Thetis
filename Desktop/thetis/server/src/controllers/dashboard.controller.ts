import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { APPLICATION_STATUSES, Application } from '../models/Application';
import { Company } from '../models/Company';
import { Interview } from '../models/Interview';
import { Reminder } from '../models/Reminder';

export async function getDashboardStats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userObjId = new mongoose.Types.ObjectId(req.user!.userId);

    const statusAggregation = await Application.aggregate<{ _id: string; count: number }>([
      { $match: { userId: userObjId, isArchived: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of APPLICATION_STATUSES) statusCounts[s] = 0;
    for (const row of statusAggregation) {
      statusCounts[row._id] = row.count;
    }

    const totalApplications = Object.values(statusCounts).reduce((acc, n) => acc + n, 0);
    const inProgress = statusCounts.Applied + statusCounts.Assessment + statusCounts.Interview;

    // Applications by platform
    const byPlatform = await Application.aggregate<{ _id: string; count: number }>([
      { $match: { userId: userObjId, isArchived: false } },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Monthly & over-time application activity (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const appsForTimeline = await Application.find({
      userId: userObjId,
      isArchived: false,
      $or: [{ appliedAt: { $gte: sixMonthsAgo } }, { createdAt: { $gte: sixMonthsAgo } }],
    })
      .select('appliedAt createdAt status')
      .lean();

    const monthlyMap = new Map<string, { month: string; applications: number; interviews: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, { month: label, applications: 0, interviews: 0 });
    }

    for (const item of appsForTimeline) {
      const d = new Date(item.appliedAt || item.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthlyMap.get(key);
      if (bucket) {
        bucket.applications += 1;
        if (['Interview', 'Offer'].includes(item.status)) {
          bucket.interviews += 1;
        }
      }
    }

    // Conversion rate: decided or progressed applications out of submitted (non-Wishlist)
    const submittedApps = totalApplications - statusCounts.Wishlist;
    const reachedInterview = statusCounts.Interview + statusCounts.Offer;
    const interviewConversionRate =
      submittedApps > 0 ? Number(((reachedInterview / submittedApps) * 100).toFixed(1)) : 0;

    res.json({
      success: true,
      data: {
        counts: {
          total: totalApplications,
          wishlist: statusCounts.Wishlist,
          applied: statusCounts.Applied,
          inProgress,
          assessments: statusCounts.Assessment,
          interviews: statusCounts.Interview,
          offers: statusCounts.Offer,
          rejected: statusCounts.Rejected,
          withdrawn: statusCounts.Withdrawn,
        },
        interviewConversionRate,
        submittedDenominator: submittedApps,
        charts: {
          byStatus: APPLICATION_STATUSES.map((s) => ({ status: s, count: statusCounts[s] })),
          byPlatform: byPlatform.map((p) => ({ platform: p._id || 'Other', count: p.count })),
          monthlyActivity: Array.from(monthlyMap.values()),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardActivity(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;

    const [recentlyAdded, recentlyUpdated, recentlySavedCompanies] = await Promise.all([
      Application.find({ userId, isArchived: false })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('companyName jobTitle status appliedAt location createdAt')
        .lean(),
      Application.find({ userId, isArchived: false })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select('companyName jobTitle status updatedAt')
        .lean(),
      Company.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name industry location website createdAt')
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        recentlyAdded,
        recentlyUpdated,
        recentlySavedCompanies,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardUpcoming(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const [upcomingInterviews, upcomingAssessments, pendingFollowUps, overdueReminders] = await Promise.all([
      Interview.find({ userId, date: { $gte: startOfToday }, result: 'Scheduled' })
        .sort({ date: 1, startTime: 1 })
        .limit(6)
        .lean(),
      Application.find({
        userId,
        isArchived: false,
        status: 'Assessment',
      })
        .sort({ deadline: 1, updatedAt: -1 })
        .limit(5)
        .select('companyName jobTitle deadline originalJobUrl')
        .lean(),
      Reminder.find({
        userId,
        isCompleted: false,
        dueAt: { $gte: now },
      })
        .populate('applicationId', 'companyName jobTitle')
        .sort({ dueAt: 1 })
        .limit(6)
        .lean(),
      Reminder.find({
        userId,
        isCompleted: false,
        dueAt: { $lt: now },
      })
        .populate('applicationId', 'companyName jobTitle')
        .sort({ dueAt: 1 })
        .limit(5)
        .lean(),
    ]);

    res.json({
      success: true,
      data: {
        upcomingInterviews,
        upcomingAssessments,
        pendingFollowUps,
        overdueReminders,
      },
    });
  } catch (err) {
    next(err);
  }
}
