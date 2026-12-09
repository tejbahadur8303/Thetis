import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { apiDownload, apiRequest } from '@/services/api';

interface RateMetric {
  value: number;
  numerator: number;
  denominator: number;
  definition: string;
}

interface AnalyticsOverview {
  totalApplications: number;
  submittedCount: number;
  finalizedCount: number;
  appsPerWeek: number;
  appsPerMonth: number;
  avgResponseDays: number | null;
  responseSampleSize: number;
  rates: {
    assessmentConversion: RateMetric;
    interviewRate: RateMetric;
    offerRate: RateMetric;
    rejectionRate: RateMetric;
  };
  byJobType: Array<{ jobType: string; count: number }>;
  byLocation: Array<{ location: string; count: number }>;
}

interface AnalyticsTrends {
  monthly: Array<{ period: string; total: number; interviews: number; offers: number }>;
  weekly: Array<{ week: string; count: number }>;
}

interface AnalyticsSources {
  items: Array<{
    source: string;
    total: number;
    interviews: number;
    offers: number;
    interviewRate: number;
  }>;
}

export function AnalyticsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);
  const queryStr = qs.toString() ? `?${qs.toString()}` : '';

  const { data: overview, isLoading } = useQuery({
    queryKey: ['analytics', 'overview', queryStr],
    queryFn: () => apiRequest<AnalyticsOverview>(`/analytics/overview${queryStr}`),
  });

  const { data: trends } = useQuery({
    queryKey: ['analytics', 'trends', queryStr],
    queryFn: () => apiRequest<AnalyticsTrends>(`/analytics/trends${queryStr}`),
  });

  const { data: sources } = useQuery({
    queryKey: ['analytics', 'sources', queryStr],
    queryFn: () => apiRequest<AnalyticsSources>(`/analytics/sources${queryStr}`),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Conversion metrics and application trends calculated strictly from your database records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-600 dark:text-slate-300">
            From:{' '}
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="ml-1 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300">
            To:{' '}
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="ml-1 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void apiDownload('/applications/export/csv', 'thetis-applications.csv')}
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : !overview || overview.totalApplications === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics data in this range"
          description="Add applications or clear the date range filter to view conversion rates and trends."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Total Applications</p>
              <p className="mt-2 text-2xl font-bold">{overview.totalApplications}</p>
              <p className="mt-1 text-xs text-slate-500">
                {overview.appsPerWeek}/week • {overview.appsPerMonth}/month
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Interview Rate</p>
              <p className="mt-2 text-2xl font-bold">{overview.rates.interviewRate.value}%</p>
              <p className="mt-1 text-xs text-slate-500">
                {overview.rates.interviewRate.numerator} of {overview.rates.interviewRate.denominator} submitted
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Offer Rate (Finalized)</p>
              <p className="mt-2 text-2xl font-bold">{overview.rates.offerRate.value}%</p>
              <p className="mt-1 text-xs text-slate-500">
                {overview.rates.offerRate.numerator} of {overview.rates.offerRate.denominator} decided
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-slate-500">Avg. Time to First Response</p>
              <p className="mt-2 text-2xl font-bold">
                {overview.avgResponseDays !== null ? `${overview.avgResponseDays} days` : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Based on {overview.responseSampleSize} application(s) with responses
              </p>
            </Card>
          </div>

          {/* Transparent Rate Definitions */}
          <Card className="p-4 text-xs text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Conversion Definitions</p>
            <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
              <li>
                • <strong>Assessment Conversion ({overview.rates.assessmentConversion.value}%):</strong>{' '}
                {overview.rates.assessmentConversion.definition}
              </li>
              <li>
                • <strong>Rejection Rate ({overview.rates.rejectionRate.value}%):</strong>{' '}
                {overview.rates.rejectionRate.definition}
              </li>
            </ul>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold">Monthly Application &amp; Interview Trend</h2>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trends?.monthly || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="total" name="Total" stroke="#4338ca" strokeWidth={2} />
                    <Line type="monotone" dataKey="interviews" name="Interviews" stroke="#8b5cf6" strokeWidth={2} />
                    <Line type="monotone" dataKey="offers" name="Offers" stroke="#10b981" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold">Performance by Platform</h2>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sources?.items || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="source" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Applied" fill="#4338ca" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="interviews" name="Interviews" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold">Applications by Job Type</h2>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.byJobType}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="jobType" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Applications" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold">Top Locations</h2>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm">
                  {overview.byLocation.map((loc) => (
                    <li key={loc.location} className="flex items-center justify-between">
                      <span className="text-slate-700 dark:text-slate-300">{loc.location}</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{loc.count}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
