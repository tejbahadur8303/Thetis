import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileUp,
  Layers,
  Plus,
  Send,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { apiRequest } from '@/services/api';
import { ApplicationStatus } from '@/types';
import { formatDate, formatDateTime, STATUS_STYLES } from '@/utils/format';

interface DashboardStatsResponse {
  counts: {
    total: number;
    wishlist: number;
    applied: number;
    inProgress: number;
    assessments: number;
    interviews: number;
    offers: number;
    rejected: number;
    withdrawn: number;
  };
  interviewConversionRate: number;
  submittedDenominator: number;
  charts: {
    byStatus: Array<{ status: ApplicationStatus; count: number }>;
    byPlatform: Array<{ platform: string; count: number }>;
    monthlyActivity: Array<{ month: string; applications: number; interviews: number }>;
  };
}

interface DashboardActivityResponse {
  recentlyAdded: Array<{
    _id: string;
    companyName: string;
    jobTitle: string;
    status: ApplicationStatus;
    appliedAt?: string | null;
    createdAt: string;
  }>;
  recentlyUpdated: Array<{
    _id: string;
    companyName: string;
    jobTitle: string;
    status: ApplicationStatus;
    updatedAt: string;
  }>;
  recentlySavedCompanies: Array<{
    _id: string;
    name: string;
    industry: string;
    location: string;
  }>;
}

interface DashboardUpcomingResponse {
  upcomingInterviews: Array<{
    _id: string;
    applicationId: string;
    companyName: string;
    position: string;
    round: string;
    date: string;
    startTime: string;
    mode: string;
  }>;
  upcomingAssessments: Array<{
    _id: string;
    companyName: string;
    jobTitle: string;
    deadline?: string | null;
  }>;
  pendingFollowUps: Array<{
    _id: string;
    title: string;
    type: string;
    dueAt: string;
    applicationId?: { companyName: string; jobTitle: string } | null;
  }>;
  overdueReminders: Array<{
    _id: string;
    title: string;
    dueAt: string;
  }>;
}

const CHART_COLORS = ['#4338ca', '#6366f1', '#0ea5e9', '#8b5cf6', '#10b981', '#f43f5e', '#64748b'];

export function DashboardPage() {
  const navigate = useNavigate();
  const outlet = useOutletContext<{ openQuickAdd?: () => void } | null>();

  const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => apiRequest<DashboardStatsResponse>('/dashboard/stats'),
  });

  const { data: activity, isLoading: activityLoading } = useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: () => apiRequest<DashboardActivityResponse>('/dashboard/activity'),
  });

  const { data: upcoming, isLoading: upcomingLoading } = useQuery({
    queryKey: ['dashboard', 'upcoming'],
    queryFn: () => apiRequest<DashboardUpcomingResponse>('/dashboard/upcoming'),
  });

  const statCards = [
    { label: 'Total Applications', value: stats?.counts.total ?? 0, icon: Briefcase, tone: 'text-brand-700 bg-brand-50 dark:bg-brand-950/60 dark:text-brand-300' },
    { label: 'Applied', value: stats?.counts.applied ?? 0, icon: Send, tone: 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300' },
    { label: 'In Progress', value: stats?.counts.inProgress ?? 0, icon: Layers, tone: 'text-sky-700 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300' },
    { label: 'Assessments', value: stats?.counts.assessments ?? 0, icon: ClipboardCheck, tone: 'text-amber-700 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300' },
    { label: 'Interviews', value: stats?.counts.interviews ?? 0, icon: Calendar, tone: 'text-violet-700 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300' },
    { label: 'Offers', value: stats?.counts.offers ?? 0, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300' },
    { label: 'Rejected', value: stats?.counts.rejected ?? 0, icon: XCircle, tone: 'text-rose-700 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300' },
  ];

  const nonZeroStatuses = (stats?.charts.byStatus || []).filter((s) => s.count > 0);
  const hasApplications = (stats?.counts.total ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Live overview of your job search pipeline, interviews, and follow-ups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => outlet?.openQuickAdd?.()}>
            <Plus className="h-4 w-4" /> Add Application
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/app/companies?new=1')}>
            <Building2 className="h-4 w-4" /> Add Company
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/app/interviews?new=1')}>
            <Calendar className="h-4 w-4" /> Schedule Interview
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/app/reminders?new=1')}>
            <Bell className="h-4 w-4" /> Add Reminder
          </Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/app/documents?upload=1')}>
            <FileUp className="h-4 w-4" /> Upload Resume
          </Button>
        </div>
      </div>

      {statsError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Failed to load dashboard statistics. Please refresh the page.
        </div>
      )}

      {/* 7 Statistic Cards */}
      <section aria-label="Application statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {statsLoading
          ? Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          : statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.label} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                </Card>
              );
            })}
      </section>

      {/* Charts */}
      {!statsLoading && !hasApplications ? (
        <EmptyState
          icon={Briefcase}
          title="Your career workspace is ready"
          description="Add your first job or internship application to unlock real-time pipeline analytics, charts, and activity tracking."
          action={
            <Button onClick={() => outlet?.openQuickAdd?.()}>
              <Plus className="h-4 w-4" /> Add Your First Application
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Applications over time & Monthly activity */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Applications &amp; Interviews Over Time
                </h2>
                <p className="text-xs text-slate-500">Monthly application volume and interview progression (last 6 months)</p>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                <TrendingUp className="h-3.5 w-3.5" />
                {stats?.interviewConversionRate ?? 0}% Interview Rate
                <span className="font-normal text-slate-500">
                  ({stats?.submittedDenominator ?? 0} submitted)
                </span>
              </div>
            </CardHeader>
            <CardContent className="h-72">
              {statsLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats?.charts.monthlyActivity || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="applications"
                      name="Applications"
                      stroke="#4338ca"
                      fill="#4338ca"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="interviews"
                      name="Reached Interview"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Applications by status */}
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Applications by Status
              </h2>
            </CardHeader>
            <CardContent className="h-72">
              {statsLoading ? (
                <Skeleton className="h-full w-full" />
              ) : nonZeroStatuses.length === 0 ? (
                <p className="pt-20 text-center text-sm text-slate-500">No status records yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroStatuses}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {nonZeroStatuses.map((entry, idx) => (
                        <Cell key={entry.status} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Applications by platform */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Applications by Platform
              </h2>
            </CardHeader>
            <CardContent className="h-60">
              {statsLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.charts.byPlatform || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="platform" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Applications" fill="#4338ca" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Activity & Upcoming Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Interviews & Assessments */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Interviews &amp; Assessments
            </h2>
            <Link to="/app/interviews" className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {upcomingLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <>
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Scheduled Interviews
                  </h3>
                  {upcoming?.upcomingInterviews.length ? (
                    <ul className="space-y-2">
                      {upcoming.upcomingInterviews.map((iv) => (
                        <li
                          key={iv._id}
                          className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
                        >
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">
                              {iv.companyName} — {iv.round}
                            </p>
                            <p className="text-xs text-slate-500">
                              {iv.position} • {iv.mode}
                            </p>
                          </div>
                          <span className="text-xs font-medium text-brand-700 dark:text-brand-400">
                            {formatDate(iv.date)} {iv.startTime}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No upcoming interviews scheduled.</p>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Active Assessments
                  </h3>
                  {upcoming?.upcomingAssessments.length ? (
                    <ul className="space-y-2">
                      {upcoming.upcomingAssessments.map((asmt) => (
                        <li
                          key={asmt._id}
                          className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
                        >
                          <Link to={`/app/applications/${asmt._id}`} className="font-medium hover:underline">
                            {asmt.companyName} — {asmt.jobTitle}
                          </Link>
                          <span className="text-xs text-amber-700 dark:text-amber-300">
                            Due {formatDate(asmt.deadline, 'No deadline')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No pending assessments.</p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Pending Follow-Ups & Overdue Reminders */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Pending Follow-Ups &amp; Reminders
            </h2>
            <Link to="/app/reminders" className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400">
              Manage reminders
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <>
                {(upcoming?.overdueReminders.length || 0) > 0 && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50/80 p-3 dark:border-rose-900 dark:bg-rose-950/30">
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Overdue ({upcoming?.overdueReminders.length})
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {upcoming?.overdueReminders.map((r) => (
                        <li key={r._id} className="flex items-center justify-between text-xs text-rose-800 dark:text-rose-200">
                          <span>{r.title}</span>
                          <span>{formatDate(r.dueAt)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {upcoming?.pendingFollowUps.length ? (
                  <ul className="space-y-2">
                    {upcoming.pendingFollowUps.map((r) => (
                      <li
                        key={r._id}
                        className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 text-slate-400" />
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{r.title}</p>
                            <p className="text-xs text-slate-500">
                              {r.type}
                              {r.applicationId ? ` • ${r.applicationId.companyName}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-slate-500">{formatDateTime(r.dueAt)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No upcoming follow-up reminders.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Recently Added & Updated Applications */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Application Activity
            </h2>
            <Link to="/app/applications" className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400">
              All applications
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {activityLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <>
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Recently Added
                  </h3>
                  {activity?.recentlyAdded.length ? (
                    <ul className="space-y-1.5">
                      {activity.recentlyAdded.map((a) => (
                        <li key={a._id} className="flex items-center justify-between text-sm">
                          <Link to={`/app/applications/${a._id}`} className="truncate font-medium hover:underline">
                            {a.companyName} — {a.jobTitle}
                          </Link>
                          <Badge className={STATUS_STYLES[a.status]}>{a.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No applications added yet.</p>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Recently Updated
                  </h3>
                  {activity?.recentlyUpdated.length ? (
                    <ul className="space-y-1.5">
                      {activity.recentlyUpdated.map((a) => (
                        <li key={a._id} className="flex items-center justify-between text-sm">
                          <Link to={`/app/applications/${a._id}`} className="truncate text-slate-700 hover:underline dark:text-slate-300">
                            {a.companyName} — {a.jobTitle}
                          </Link>
                          <span className="text-xs text-slate-400">{formatDate(a.updatedAt)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No recent updates.</p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Recently Saved Companies */}
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recently Saved Companies
            </h2>
            <Link to="/app/companies" className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400">
              Company directory
            </Link>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : activity?.recentlySavedCompanies.length ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activity.recentlySavedCompanies.map((c) => (
                  <li key={c._id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">
                        {c.industry || 'Industry unspecified'}
                        {c.location ? ` • ${c.location}` : ''}
                      </p>
                    </div>
                    <Link
                      to={`/app/companies?selected=${c._id}`}
                      className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400"
                    >
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-xs text-slate-500">
                No companies saved yet. Add target companies to track your research.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
