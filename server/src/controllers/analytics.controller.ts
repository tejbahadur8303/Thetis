import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Application, APPLICATION_STATUSES } from '../models/Application';

function buildDateFilter(from?: string, to?: string): Record<string, Date> | null {
  if (!from && !to) return null;
  const range: Record<string, Date> = {};
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) range.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      range.$lte = d;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

export async function getAnalyticsOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userObjId = new mongoose.Types.ObjectId(req.user!.userId);
    const { from, to } = req.query as { from?: string; to?: string };
    const dateRange = buildDateFilter(from, to);

    const match: Record<string, unknown> = { userId: userObjId, isArchived: false };
    if (dateRange) {
      match.$or = [{ appliedAt: dateRange }, { appliedAt: null, createdAt: dateRange }];
    }

    const apps = await Application.find(match).lean();
    const totalApplications = apps.length;

    const statusCounts: Record<string, number> = {};
    for (const s of APPLICATION_STATUSES) statusCounts[s] = 0;
    for (const app of apps) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
    }

    // Submitted excludes Wishlist; terminal excludes active/pending stages when measuring outcome rates
    const submittedApps = apps.filter((a) => a.status !== 'Wishlist');
    const submittedCount = submittedApps.length;
    const finalizedApps = submittedApps.filter((a) =>
      ['Offer', 'Rejected', 'Withdrawn'].includes(a.status)
    );
    const finalizedCount = finalizedApps.length;

    const reachedAssessment = apps.filter((a) =>
      ['Assessment', 'Interview', 'Offer'].includes(a.status)
    ).length;
    const reachedInterview = apps.filter((a) => ['Interview', 'Offer'].includes(a.status)).length;
    const offersCount = statusCounts.Offer || 0;
    const rejectedCount = statusCounts.Rejected || 0;

    // Average days between appliedAt and firstResponseAt (or status change)
    let totalResponseDays = 0;
    let responseSampleSize = 0;
    for (const app of apps) {
      if (app.appliedAt && app.firstResponseAt) {
        const diffMs = new Date(app.firstResponseAt).getTime() - new Date(app.appliedAt).getTime();
        if (diffMs >= 0) {
          totalResponseDays += diffMs / (1000 * 60 * 60 * 24);
          responseSampleSize += 1;
        }
      }
    }

    const avgResponseDays =
      responseSampleSize > 0 ? Number((totalResponseDays / responseSampleSize).toFixed(1)) : null;

    // Applications per week / month over observed span
    let appsPerWeek = 0;
    let appsPerMonth = 0;
    if (submittedCount > 0) {
      const dates = submittedApps
        .map((a) => new Date(a.appliedAt || a.createdAt).getTime())
        .sort((a, b) => a - b);
      const minDate = dates[0];
      const maxDate = dates[dates.length - 1];
      const spanDays = Math.max(7, (maxDate - minDate) / (1000 * 60 * 60 * 24) + 1);
      appsPerWeek = Number(((submittedCount / spanDays) * 7).toFixed(1));
      appsPerMonth = Number(((submittedCount / spanDays) * 30).toFixed(1));
    }

    const byJobTypeMap = new Map<string, number>();
    const byLocationMap = new Map<string, number>();
    for (const app of apps) {
      byJobTypeMap.set(app.jobType || 'Other', (byJobTypeMap.get(app.jobType || 'Other') || 0) + 1);
      const loc = app.location?.trim() || app.workMode || 'Unspecified';
      byLocationMap.set(loc, (byLocationMap.get(loc) || 0) + 1);
    }

    res.json({
      success: true,
      data: {
        totalApplications,
        submittedCount,
        finalizedCount,
        appsPerWeek,
        appsPerMonth,
        avgResponseDays,
        responseSampleSize,
        rates: {
          assessmentConversion: {
            value: submittedCount > 0 ? Number(((reachedAssessment / submittedCount) * 100).toFixed(1)) : 0,
            numerator: reachedAssessment,
            denominator: submittedCount,
            definition: 'Applications reaching Assessment, Interview, or Offer out of submitted (non-Wishlist) applications',
          },
          interviewRate: {
            value: submittedCount > 0 ? Number(((reachedInterview / submittedCount) * 100).toFixed(1)) : 0,
            numerator: reachedInterview,
            denominator: submittedCount,
            definition: 'Applications reaching Interview or Offer out of submitted (non-Wishlist) applications',
          },
          offerRate: {
            value: finalizedCount > 0 ? Number(((offersCount / finalizedCount) * 100).toFixed(1)) : 0,
            numerator: offersCount,
            denominator: finalizedCount,
            definition: 'Offers out of finalized applications (Offer, Rejected, Withdrawn), excluding active applications',
          },
          rejectionRate: {
            value: finalizedCount > 0 ? Number(((rejectedCount / finalizedCount) * 100).toFixed(1)) : 0,
            numerator: rejectedCount,
            denominator: finalizedCount,
            definition: 'Rejections out of finalized applications (Offer, Rejected, Withdrawn), excluding active applications',
          },
        },
        statusBreakdown: APPLICATION_STATUSES.map((s) => ({ status: s, count: statusCounts[s] })),
        byJobType: Array.from(byJobTypeMap.entries()).map(([jobType, count]) => ({ jobType, count })),
        byLocation: Array.from(byLocationMap.entries())
          .map(([location, count]) => ({ location, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsTrends(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userObjId = new mongoose.Types.ObjectId(req.user!.userId);
    const { from, to } = req.query as { from?: string; to?: string };
    const dateRange = buildDateFilter(from, to);

    const match: Record<string, unknown> = { userId: userObjId, isArchived: false };
    if (dateRange) {
      match.$or = [{ appliedAt: dateRange }, { appliedAt: null, createdAt: dateRange }];
    }

    const apps = await Application.find(match).select('appliedAt createdAt status').lean();

    const byMonth = new Map<string, { period: string; total: number; interviews: number; offers: number }>();
    const byWeek = new Map<string, { week: string; count: number }>();

    for (const app of apps) {
      const d = new Date(app.appliedAt || app.createdAt);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existingMonth = byMonth.get(monthKey) || {
        period: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
        total: 0,
        interviews: 0,
        offers: 0,
      };
      existingMonth.total += 1;
      if (['Interview', 'Offer'].includes(app.status)) existingMonth.interviews += 1;
      if (app.status === 'Offer') existingMonth.offers += 1;
      byMonth.set(monthKey, existingMonth);

      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const weekKey = weekStart.toISOString().slice(0, 10);
      const existingWeek = byWeek.get(weekKey) || { week: weekKey, count: 0 };
      existingWeek.count += 1;
      byWeek.set(weekKey, existingWeek);
    }

    const monthly = Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);

    const weekly = Array.from(byWeek.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);

    res.json({ success: true, data: { monthly, weekly } });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsSources(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userObjId = new mongoose.Types.ObjectId(req.user!.userId);
    const { from, to } = req.query as { from?: string; to?: string };
    const dateRange = buildDateFilter(from, to);

    const match: Record<string, unknown> = { userId: userObjId, isArchived: false };
    if (dateRange) {
      match.$or = [{ appliedAt: dateRange }, { appliedAt: null, createdAt: dateRange }];
    }

    const rows = await Application.aggregate<{
      _id: string;
      total: number;
      interviews: number;
      offers: number;
    }>([
      { $match: match },
      {
        $group: {
          _id: '$source',
          total: { $sum: 1 },
          interviews: {
            $sum: { $cond: [{ $in: ['$status', ['Interview', 'Offer']] }, 1, 0] },
          },
          offers: {
            $sum: { $cond: [{ $eq: ['$status', 'Offer'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
    ]);

    res.json({
      success: true,
      data: {
        items: rows.map((r) => ({
          source: r._id || 'Other',
          total: r.total,
          interviews: r.interviews,
          offers: r.offers,
          interviewRate: r.total > 0 ? Number(((r.interviews / r.total) * 100).toFixed(1)) : 0,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}
