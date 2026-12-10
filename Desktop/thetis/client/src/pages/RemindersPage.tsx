import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, Clock, Edit3, Plus, Trash2 } from 'lucide-react';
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
  PRIORITIES,
  REMINDER_TYPES,
  Reminder,
} from '@/types';
import { cn, formatDateTime, PRIORITY_STYLES } from '@/utils/format';

export function RemindersPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<'all' | 'overdue' | 'upcoming' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [deleting, setDeleting] = useState<Reminder | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'Application follow-up',
    applicationId: '',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '09:00',
    priority: 'Medium',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['reminders', filter],
    queryFn: () => apiRequest<{ items: Reminder[] }>(`/reminders?filter=${filter}`),
  });

  const { data: appsData } = useQuery({
    queryKey: ['applications', 'select-list'],
    queryFn: () => apiRequest<{ items: Application[] }>('/applications?limit=100'),
    enabled: modalOpen,
  });

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      const d = new Date(editing.dueAt);
      const appId =
        typeof editing.applicationId === 'object' && editing.applicationId
          ? editing.applicationId._id
          : (editing.applicationId as string) || '';
      setForm({
        title: editing.title,
        description: editing.description || '',
        type: editing.type,
        applicationId: appId,
        dueDate: d.toISOString().split('T')[0],
        dueTime: d.toTimeString().slice(0, 5),
        priority: editing.priority,
      });
    } else {
      setForm({
        title: '',
        description: '',
        type: 'Application follow-up',
        applicationId: '',
        dueDate: new Date().toISOString().split('T')[0],
        dueTime: '09:00',
        priority: 'Medium',
      });
    }
  }, [editing, modalOpen]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const dueAt = new Date(`${form.dueDate}T${form.dueTime || '09:00'}`).toISOString();
      const payload = {
        title: form.title.trim(),
        description: form.description,
        type: form.type,
        applicationId: form.applicationId || null,
        dueAt,
        timezone: user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        priority: form.priority,
      };
      if (editing) {
        return apiRequest(`/reminders/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }
      return apiRequest('/reminders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({ title: editing ? 'Reminder updated' : 'Reminder created', variant: 'success' });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => {
      toast({
        title: 'Could not save reminder',
        description: err instanceof Error ? err.message : 'Please try again',
        variant: 'error',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      apiRequest(`/reminders/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast({ title: 'Reminder updated', variant: 'success' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/reminders/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['reminders'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setDeleting(null);
      toast({ title: 'Reminder deleted', variant: 'success' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast({ title: 'Reminder title is required', variant: 'error' });
      return;
    }
    saveMutation.mutate();
  };

  const items = data?.items || [];
  const nowMs = Date.now();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reminders &amp; Follow-Ups
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Timezone-aware follow-ups ({user?.timezone || 'UTC'}). Due reminders trigger workspace alerts automatically.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Reminder
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'upcoming', 'overdue', 'completed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors',
              filter === tab
                ? 'bg-brand-700 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No reminders in this view"
          description="Create a follow-up reminder so you never miss an assessment or recruiter reply window."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create Reminder
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((r) => {
            const isOverdue = !r.isCompleted && new Date(r.dueAt).getTime() < nowMs;
            const relatedApp =
              typeof r.applicationId === 'object' && r.applicationId ? r.applicationId : null;

            return (
              <Card
                key={r._id}
                className={cn(
                  'flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center',
                  isOverdue && 'border-rose-300 dark:border-rose-900'
                )}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={r.isCompleted ? 'Mark as incomplete' : 'Mark as completed'}
                    onClick={() =>
                      updateMutation.mutate({
                        id: r._id,
                        body: { isCompleted: !r.isCompleted },
                      })
                    }
                    className={cn(
                      'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                      r.isCompleted
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 hover:border-brand-600 dark:border-slate-600'
                    )}
                  >
                    {r.isCompleted && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          'text-sm font-semibold text-slate-900 dark:text-white',
                          r.isCompleted && 'line-through text-slate-400'
                        )}
                      >
                        {r.title}
                      </p>
                      <Badge className={PRIORITY_STYLES[r.priority]}>{r.priority}</Badge>
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {r.type}
                      </Badge>
                      {isOverdue && (
                        <Badge className="bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          Overdue
                        </Badge>
                      )}
                    </div>
                    {r.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {r.description}
                      </p>
                    )}
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      Due: {formatDateTime(r.dueAt, user?.timezone)}
                      {relatedApp && ` • ${relatedApp.companyName} (${relatedApp.jobTitle})`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!r.isCompleted && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateMutation.mutate({ id: r._id, body: { snoozeMinutes: 60 } })
                        }
                      >
                        Snooze 1h
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateMutation.mutate({ id: r._id, body: { snoozeMinutes: 1440 } })
                        }
                      >
                        Snooze 1d
                      </Button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(r);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${r.title}`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(r)}
                    aria-label={`Delete ${r.title}`}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Reminder' : 'Create Reminder'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Title"
            required
            autoFocus
            placeholder="e.g., Follow up with recruiter at Stripe"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Reminder Type"
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
            >
              {REMINDER_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <Select
            label="Related Application (optional)"
            value={form.applicationId}
            onChange={(e) => setForm((p) => ({ ...p, applicationId: e.target.value }))}
          >
            <option value="">— None —</option>
            {(appsData?.items || []).map((a) => (
              <option key={a._id} value={a._id}>
                {a.companyName} — {a.jobTitle}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Due Date"
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
            />
            <Input
              label="Due Time"
              type="time"
              required
              value={form.dueTime}
              onChange={(e) => setForm((p) => ({ ...p, dueTime: e.target.value }))}
            />
          </div>
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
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
              {editing ? 'Save Changes' : 'Create Reminder'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Delete reminder?"
        message={`Delete "${deleting?.title}"?`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
