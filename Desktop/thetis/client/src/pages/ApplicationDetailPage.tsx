import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApplicationFormModal } from '@/components/applications/ApplicationFormModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { apiDownload, apiRequest } from '@/services/api';
import {
  APPLICATION_STATUSES,
  Application,
  ApplicationStatus,
  DocumentRef,
  Interview,
  Reminder,
} from '@/types';
import { cn, formatDate, formatDateTime, isSafeExternalUrl, PRIORITY_STYLES, STATUS_STYLES } from '@/utils/format';

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['application', id],
    queryFn: () =>
      apiRequest<{ application: Application; interviews: Interview[]; reminders: Reminder[] }>(
        `/applications/${id}`
      ),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiRequest(`/applications/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['application', id] });
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: 'Application updated', variant: 'success' });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: () => apiRequest<{ application: Application }>(`/applications/${id}/duplicate`, { method: 'POST' }),
    onSuccess: (res) => {
      toast({ title: 'Application duplicated', variant: 'success' });
      navigate(`/app/applications/${res.application._id}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest(`/applications/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: 'Application deleted', variant: 'success' });
      navigate('/app/applications');
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data?.application) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Application not found or inaccessible.{' '}
        <Link to="/app/applications" className="underline">
          Back to applications
        </Link>
      </div>
    );
  }

  const { application: app, interviews, reminders } = data;
  const resumeDoc = typeof app.resumeId === 'object' ? (app.resumeId as DocumentRef | null) : null;
  const coverDoc = typeof app.coverLetterId === 'object' ? (app.coverLetterId as DocumentRef | null) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            to="/app/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{app.jobTitle}</h1>
            <Badge className={STATUS_STYLES[app.status]}>{app.status}</Badge>
            <Badge className={PRIORITY_STYLES[app.priority]}>{app.priority} Priority</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {app.companyName} {app.location ? `• ${app.location}` : ''} • {app.jobType} ({app.workMode})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => statusMutation.mutate({ isFavorite: !app.isFavorite })}
          >
            <Star className={cn('h-4 w-4', app.isFavorite && 'fill-amber-400 text-amber-500')} />
            {app.isFavorite ? 'Favorited' : 'Favorite'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" /> Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => duplicateMutation.mutate()}>
            <Copy className="h-4 w-4" /> Duplicate
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Independent Link Management */}
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Saved Links (Preserved Independently)
              </h2>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Original Job Listing</p>
                {isSafeExternalUrl(app.originalJobUrl) ? (
                  <a
                    href={app.originalJobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
                  >
                    Open Listing <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">Not provided</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Company Website</p>
                {isSafeExternalUrl(app.companyWebsite) ? (
                  <a
                    href={app.companyWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
                  >
                    Open Website <Globe className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">Not provided</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500">Application Submission Page</p>
                {isSafeExternalUrl(app.applicationUrl) ? (
                  <a
                    href={app.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-400"
                  >
                    Open Portal <Send className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">Not provided</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Notes &amp; Job Description
              </h2>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Personal Notes
                </h3>
                <p className="mt-1.5 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                  {app.notes || 'No personal notes added yet.'}
                </p>
              </div>
              {app.description && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Job Description
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                    {app.description}
                  </p>
                </div>
              )}
              {app.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {app.tags.map((tag) => (
                    <Badge
                      key={tag}
                      className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Interviews &amp; Reminders
              </h2>
              <Link
                to="/app/interviews"
                className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400"
              >
                Manage in Tracker
              </Link>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {interviews.length === 0 && reminders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No interviews or reminders linked to this application yet.
                </p>
              ) : (
                <>
                  {interviews.map((iv) => (
                    <div
                      key={iv._id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 text-brand-600" />
                        <div>
                          <p className="font-medium">{iv.round}</p>
                          <p className="text-xs text-slate-500">
                            {formatDate(iv.date)} • {iv.startTime} • {iv.mode}
                          </p>
                        </div>
                      </div>
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {iv.result}
                      </Badge>
                    </div>
                  ))}
                  {reminders.map((rem) => (
                    <div
                      key={rem._id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <div>
                        <p className="font-medium">{rem.title}</p>
                        <p className="text-xs text-slate-500">
                          {rem.type} • Due {formatDateTime(rem.dueAt)}
                        </p>
                      </div>
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {rem.isCompleted ? 'Completed' : 'Pending'}
                      </Badge>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column metadata */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Status &amp; Timeline
              </h2>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <label htmlFor="detail-status" className="text-xs font-medium text-slate-500">
                  Current Status
                </label>
                <select
                  id="detail-status"
                  value={app.status}
                  onChange={(e) =>
                    statusMutation.mutate({ status: e.target.value as ApplicationStatus })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <dl className="space-y-2 pt-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Source</dt>
                  <dd className="font-medium">{app.source}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Date Discovered</dt>
                  <dd className="font-medium">{formatDate(app.dateDiscovered)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Date Applied</dt>
                  <dd className="font-medium">{formatDate(app.appliedAt)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Deadline</dt>
                  <dd className="font-medium">{formatDate(app.deadline)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Compensation</dt>
                  <dd className="font-medium">
                    {app.salary != null ? `${app.currency} ${app.salary.toLocaleString()}` : '—'}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Documents &amp; Recruiter
              </h2>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500">Resume Used</p>
                {resumeDoc ? (
                  <button
                    type="button"
                    onClick={() => apiDownload(`/documents/${resumeDoc._id}/download`, `${resumeDoc.name}.${resumeDoc.fileType.toLowerCase()}`)}
                    className="mt-1 inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline dark:text-brand-400"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {resumeDoc.name} ({resumeDoc.versionLabel})
                  </button>
                ) : (
                  <p className="mt-0.5 text-slate-400">None linked</p>
                )}
              </div>

              <div>
                <p className="text-slate-500">Cover Letter Document</p>
                {coverDoc ? (
                  <button
                    type="button"
                    onClick={() => apiDownload(`/documents/${coverDoc._id}/download`, `${coverDoc.name}.${coverDoc.fileType.toLowerCase()}`)}
                    className="mt-1 inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline dark:text-brand-400"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {coverDoc.name} ({coverDoc.versionLabel})
                  </button>
                ) : (
                  <p className="mt-0.5 text-slate-400">None linked</p>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-slate-500">Recruiter Contact</p>
                <p className="mt-1 font-medium text-slate-900 dark:text-white">
                  {app.recruiter?.name || 'Not listed'}
                </p>
                {app.recruiter?.email && (
                  <p className="text-slate-500">{app.recruiter.email}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ApplicationFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        application={app}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete application?"
        message={`Permanently delete "${app.jobTitle}" at ${app.companyName}?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
