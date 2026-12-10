import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Briefcase,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  Kanban,
  LayoutGrid,
  Plus,
  Search,
  Send,
  Star,
  Table2,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApplicationFormModal } from '@/components/applications/ApplicationFormModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { apiRequest } from '@/services/api';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  Application,
  ApplicationStatus,
  JOB_TYPES,
  PRIORITIES,
} from '@/types';
import { cn, formatDate, isSafeExternalUrl, PRIORITY_STYLES, STATUS_STYLES } from '@/utils/format';

interface ApplicationsListResponse {
  items: Application[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function ApplicationsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const [jobType, setJobType] = useState('all');
  const [priority, setPriority] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [appliedFrom, setAppliedFrom] = useState('');
  const [deadlineBefore, setDeadlineBefore] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);

  const queryParams = new URLSearchParams({
    sort,
    page: String(page),
    limit: '12',
    isArchived: String(showArchived),
  });
  if (search.trim()) queryParams.set('search', search.trim());
  if (status !== 'all') queryParams.set('status', status);
  if (source !== 'all') queryParams.set('source', source);
  if (jobType !== 'all') queryParams.set('jobType', jobType);
  if (priority !== 'all') queryParams.set('priority', priority);
  if (locationFilter.trim()) queryParams.set('location', locationFilter.trim());
  if (appliedFrom) queryParams.set('appliedFrom', appliedFrom);
  if (deadlineBefore) queryParams.set('deadlineBefore', deadlineBefore);
  if (onlyFavorites) queryParams.set('isFavorite', 'true');

  const { data, isLoading } = useQuery({
    queryKey: ['applications', queryParams.toString()],
    queryFn: () => apiRequest<ApplicationsListResponse>(`/applications?${queryParams.toString()}`),
  });

  const patchMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      apiRequest(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/applications/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: 'Application duplicated', variant: 'success' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/applications/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({ title: 'Application deleted', variant: 'success' });
      setDeletingApp(null);
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination;

  const renderUrlButtons = (app: Application) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {isSafeExternalUrl(app.originalJobUrl) && (
        <a
          href={app.originalJobUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open original job listing"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ExternalLink className="h-3 w-3" /> Listing
        </a>
      )}
      {isSafeExternalUrl(app.companyWebsite) && (
        <a
          href={app.companyWebsite}
          target="_blank"
          rel="noopener noreferrer"
          title="Open company website"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Globe className="h-3 w-3" /> Site
        </a>
      )}
      {isSafeExternalUrl(app.applicationUrl) && (
        <a
          href={app.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open application submission page"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Send className="h-3 w-3" /> Portal
        </a>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Applications
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {pagination?.total ?? 0} {showArchived ? 'archived' : 'active'} application(s) tracked
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium',
                viewMode === 'table'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                  : 'text-slate-600 dark:text-slate-400'
              )}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium',
                viewMode === 'cards'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                  : 'text-slate-600 dark:text-slate-400'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
            <Link
              to="/app/kanban"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </Link>
          </div>

          <Button
            onClick={() => {
              setEditingApp(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New Application
          </Button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-4">
        <search>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <label htmlFor="app-search" className="visually-hidden">
                Search company, job title, notes, or tags
              </label>
              <input
                id="app-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search company, role, location, tags..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Statuses</option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by source"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Sources</option>
              {APPLICATION_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by job type"
              value={jobType}
              onChange={(e) => {
                setJobType(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Job Types</option>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort applications"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="newest">Most recently applied</option>
              <option value="oldest">Oldest applications</option>
              <option value="company">Company name (A–Z)</option>
              <option value="deadline">Upcoming deadline</option>
              <option value="status">Status</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>

            <input
              type="text"
              aria-label="Filter by location"
              placeholder="Location..."
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 w-36 rounded-lg border border-slate-300 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-950"
            />

            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              Applied after:
              <input
                type="date"
                value={appliedFrom}
                onChange={(e) => {
                  setAppliedFrom(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-lg border border-slate-300 bg-white px-2 dark:border-slate-700 dark:bg-slate-950"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              Deadline before:
              <input
                type="date"
                value={deadlineBefore}
                onChange={(e) => {
                  setDeadlineBefore(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-lg border border-slate-300 bg-white px-2 dark:border-slate-700 dark:bg-slate-950"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyFavorites}
                onChange={(e) => {
                  setOnlyFavorites(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded"
              />
              Favorites only
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => {
                  setShowArchived(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded"
              />
              Show archived
            </label>
          </div>
        </search>
      </Card>

      {/* Applications List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications match your filters"
          description="Create a new application or clear your active search filters."
          action={
            <Button
              onClick={() => {
                setEditingApp(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add Application
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card>
          <div
            tabIndex={0}
            role="region"
            aria-label="Job applications table"
            className="table-wrapper"
          >
            <table className="w-full border-collapse text-left text-sm">
              <caption className="visually-hidden">Job and internship applications</caption>
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                <tr>
                  <th scope="col" className="px-4 py-3">Company &amp; Role</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Source &amp; Type</th>
                  <th scope="col" className="px-4 py-3">Applied / Deadline</th>
                  <th scope="col" className="px-4 py-3">Links</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            patchMutation.mutate({ id: app._id, body: { isFavorite: !app.isFavorite } })
                          }
                          aria-label={app.isFavorite ? 'Remove favorite' : 'Mark as favorite'}
                          className="mt-0.5 text-slate-400 hover:text-amber-500"
                        >
                          <Star
                            className={cn(
                              'h-4 w-4',
                              app.isFavorite && 'fill-amber-400 text-amber-500'
                            )}
                          />
                        </button>
                        <div>
                          <Link
                            to={`/app/applications/${app._id}`}
                            className="font-semibold text-slate-900 hover:text-brand-700 hover:underline dark:text-white dark:hover:text-brand-400"
                          >
                            {app.jobTitle}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {app.companyName}
                            {app.location ? ` • ${app.location}` : ''}
                          </p>
                        </div>
                      </div>
                    </th>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Change status for ${app.jobTitle} at ${app.companyName}`}
                        value={app.status}
                        onChange={(e) =>
                          patchMutation.mutate({
                            id: app._id,
                            body: { status: e.target.value as ApplicationStatus },
                          })
                        }
                        className={cn(
                          'rounded-md border px-2 py-1 text-xs font-medium',
                          STATUS_STYLES[app.status]
                        )}
                      >
                        {APPLICATION_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{app.source}</p>
                      <p className="text-slate-400">
                        {app.jobType} • {app.workMode}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p>Applied: {formatDate(app.appliedAt)}</p>
                      {app.deadline && (
                        <p className="text-amber-700 dark:text-amber-300">
                          Due: {formatDate(app.deadline)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">{renderUrlButtons(app)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingApp(app);
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${app.jobTitle}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateMutation.mutate(app._id)}
                          aria-label={`Duplicate ${app.jobTitle}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patchMutation.mutate({
                              id: app._id,
                              body: { isArchived: !app.isArchived },
                            })
                          }
                          aria-label={app.isArchived ? `Unarchive ${app.jobTitle}` : `Archive ${app.jobTitle}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingApp(app)}
                          aria-label={`Delete ${app.jobTitle}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((app) => (
            <Card key={app._id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/app/applications/${app._id}`}
                      className="text-base font-semibold text-slate-900 hover:text-brand-700 hover:underline dark:text-white"
                    >
                      {app.jobTitle}
                    </Link>
                    <p className="text-sm text-slate-500">{app.companyName}</p>
                  </div>
                  <Badge className={STATUS_STYLES[app.status]}>{app.status}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  <Badge className={PRIORITY_STYLES[app.priority]}>{app.priority}</Badge>
                  <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {app.jobType}
                  </Badge>
                  <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {app.workMode}
                  </Badge>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p>Source: {app.source}</p>
                  <p>Applied: {formatDate(app.appliedAt)}</p>
                  {app.deadline && <p>Deadline: {formatDate(app.deadline)}</p>}
                </div>
                <div className="mt-3">{renderUrlButtons(app)}</div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <Link
                  to={`/app/applications/${app._id}`}
                  className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400"
                >
                  View details
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingApp(app);
                      setFormOpen(true);
                    }}
                    aria-label={`Edit ${app.jobTitle}`}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingApp(app)}
                    aria-label={`Delete ${app.jobTitle}`}
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <ApplicationFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingApp(null);
        }}
        application={editingApp}
      />

      <ConfirmDialog
        open={Boolean(deletingApp)}
        onClose={() => setDeletingApp(null)}
        onConfirm={() => deletingApp && deleteMutation.mutate(deletingApp._id)}
        title="Delete application?"
        message={`This will permanently remove "${deletingApp?.jobTitle}" at ${deletingApp?.companyName} and its scheduled interviews.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
