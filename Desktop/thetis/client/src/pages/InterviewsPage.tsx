import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Edit3, ExternalLink, Plus, Trash2, Video } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { apiRequest } from '@/services/api';
import {
  Application,
  INTERVIEW_MODES,
  INTERVIEW_RESULTS,
  Interview,
} from '@/types';
import { formatDate, isSafeExternalUrl, toDateInputValue } from '@/utils/format';

export function InterviewsPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<Interview | null>(null);
  const [deleting, setDeleting] = useState<Interview | null>(null);

  const [form, setForm] = useState({
    applicationId: '',
    round: 'Technical Screen',
    date: new Date().toISOString().split('T')[0],
    startTime: '14:00',
    endTime: '15:00',
    timezone: user?.timezone || 'UTC',
    mode: 'Online',
    meetingUrl: '',
    interviewer: '',
    notes: '',
    feedback: '',
    result: 'Scheduled',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['interviews'],
    queryFn: () => apiRequest<{ items: Interview[] }>('/interviews'),
  });

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'select-list'],
    queryFn: () => apiRequest<{ items: Application[] }>('/applications?limit=100'),
    enabled: modalOpen,
  });

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      const appId =
        typeof editing.applicationId === 'object' ? editing.applicationId._id : editing.applicationId;
      setForm({
        applicationId: appId,
        round: editing.round,
        date: toDateInputValue(editing.date),
        startTime: editing.startTime,
        endTime: editing.endTime || '',
        timezone: editing.timezone || 'UTC',
        mode: editing.mode,
        meetingUrl: editing.meetingUrl || '',
        interviewer: editing.interviewer || '',
        notes: editing.notes || '',
        feedback: editing.feedback || '',
        result: editing.result,
      });
    } else {
      setForm({
        applicationId: appsData?.items[0]?._id || '',
        round: 'Technical Screen',
        date: new Date().toISOString().split('T')[0],
        startTime: '14:00',
        endTime: '15:00',
        timezone: user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        mode: 'Online',
        meetingUrl: '',
        interviewer: '',
        notes: '',
        feedback: '',
        result: 'Scheduled',
      });
    }
  }, [editing, modalOpen, appsData, user?.timezone]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return apiRequest(`/interviews/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
      }
      return apiRequest('/interviews', {
        method: 'POST',
        body: JSON.stringify(form),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['interviews'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast({
        title: editing ? 'Interview updated' : 'Interview scheduled',
        variant: 'success',
      });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => {
      toast({
        title: 'Failed to save interview',
        description: err instanceof Error ? err.message : 'Check fields and try again',
        variant: 'error',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/interviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['interviews'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setDeleting(null);
      toast({ title: 'Interview deleted', variant: 'success' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.applicationId) {
      toast({ title: 'Please select an application first', variant: 'error' });
      return;
    }
    if (form.meetingUrl && !isSafeExternalUrl(form.meetingUrl)) {
      toast({ title: 'Meeting URL must start with http:// or https://', variant: 'error' });
      return;
    }
    saveMutation.mutate();
  };

  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Interview Tracker
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track interview rounds, meeting links, interviewer details, prep notes, and feedback.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Schedule Interview
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No interviews scheduled yet"
          description="Schedule an interview linked to any of your job applications to track rounds and preparation notes."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Schedule Interview
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((iv) => (
            <Card key={iv._id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {iv.companyName} — {iv.round}
                  </h2>
                  <p className="text-sm text-slate-500">{iv.position}</p>
                </div>
                <Badge className="bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  {iv.result}
                </Badge>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-1.5 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  {formatDate(iv.date)} • {iv.startTime}
                  {iv.endTime ? ` – ${iv.endTime}` : ''} ({iv.timezone})
                </p>
                <p>Mode: {iv.mode}{iv.interviewer ? ` • Interviewer: ${iv.interviewer}` : ''}</p>
                {iv.notes && (
                  <p className="rounded-lg bg-slate-50 p-2.5 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    Prep: {iv.notes}
                  </p>
                )}
                {iv.feedback && (
                  <p className="rounded-lg bg-emerald-50/70 p-2.5 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                    Feedback: {iv.feedback}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                {isSafeExternalUrl(iv.meetingUrl) ? (
                  <a
                    href={iv.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-400"
                  >
                    Join Meeting <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">No meeting link</span>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(iv);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit interview ${iv.round}`}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(iv)}
                    aria-label={`Delete interview ${iv.round}`}
                    className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Interview' : 'Schedule Interview'}
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Application"
            required
            value={form.applicationId}
            onChange={(e) => setForm((p) => ({ ...p, applicationId: e.target.value }))}
          >
            <option value="">— Select an application —</option>
            {(appsData?.items || []).map((a) => (
              <option key={a._id} value={a._id}>
                {a.companyName} — {a.jobTitle}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Interview Round"
              required
              placeholder="e.g., Technical Round 1"
              value={form.round}
              onChange={(e) => setForm((p) => ({ ...p, round: e.target.value }))}
            />
            <Select
              label="Result / Status"
              value={form.result}
              onChange={(e) => setForm((p) => ({ ...p, result: e.target.value }))}
            >
              {INTERVIEW_RESULTS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            />
            <Input
              label="Start Time"
              type="time"
              required
              value={form.startTime}
              onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
            />
            <Input
              label="End Time"
              type="time"
              value={form.endTime}
              onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Interview Mode"
              value={form.mode}
              onChange={(e) => setForm((p) => ({ ...p, mode: e.target.value }))}
            >
              {INTERVIEW_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
            <Input
              label="Timezone"
              value={form.timezone}
              onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
            />
            <Input
              label="Interviewer"
              placeholder="Name & Title"
              value={form.interviewer}
              onChange={(e) => setForm((p) => ({ ...p, interviewer: e.target.value }))}
            />
          </div>

          <Input
            label="Meeting URL"
            type="url"
            placeholder="https://meet.google.com/..."
            value={form.meetingUrl}
            onChange={(e) => setForm((p) => ({ ...p, meetingUrl: e.target.value }))}
          />
          <Textarea
            label="Preparation Notes"
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          />
          <Textarea
            label="Post-Interview Feedback"
            value={form.feedback}
            onChange={(e) => setForm((p) => ({ ...p, feedback: e.target.value }))}
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Schedule Interview'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Delete interview?"
        message={`Delete "${deleting?.round}" for ${deleting?.companyName}?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
