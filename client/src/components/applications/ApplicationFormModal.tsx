import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/context/ToastContext';
import { apiRequest } from '@/services/api';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  Application,
  Company,
  DocumentRef,
  JOB_TYPES,
  PRIORITIES,
  WORK_MODES,
} from '@/types';
import { isSafeExternalUrl, toDateInputValue } from '@/utils/format';

export function ApplicationFormModal({
  open,
  onClose,
  application,
}: {
  open: boolean;
  onClose: () => void;
  application?: Application | null;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = Boolean(application?._id);

  const { data: docsData } = useQuery({
    queryKey: ['documents'],
    queryFn: () => apiRequest<{ items: DocumentRef[] }>('/documents'),
    enabled: open,
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companies'],
    queryFn: () => apiRequest<{ items: Company[] }>('/companies'),
    enabled: open,
  });

  const [form, setForm] = useState({
    companyId: '',
    companyName: '',
    companyLogo: '',
    jobTitle: '',
    description: '',
    jobType: 'Full-time',
    employmentType: '',
    workMode: 'Hybrid',
    location: '',
    country: '',
    salary: '',
    currency: 'USD',
    source: 'LinkedIn',
    originalJobUrl: '',
    companyWebsite: '',
    applicationUrl: '',
    dateDiscovered: '',
    appliedAt: '',
    deadline: '',
    status: 'Applied',
    resumeId: '',
    coverLetterId: '',
    coverLetterText: '',
    recruiterName: '',
    recruiterEmail: '',
    notes: '',
    tagsInput: '',
    priority: 'Medium',
    isFavorite: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (application) {
      const resumeId =
        typeof application.resumeId === 'object' && application.resumeId
          ? application.resumeId._id
          : (application.resumeId as string) || '';
      const coverLetterId =
        typeof application.coverLetterId === 'object' && application.coverLetterId
          ? application.coverLetterId._id
          : (application.coverLetterId as string) || '';
      const companyId =
        typeof application.companyId === 'object' && application.companyId
          ? application.companyId._id
          : (application.companyId as string) || '';

      setForm({
        companyId,
        companyName: application.companyName || '',
        companyLogo: application.companyLogo || '',
        jobTitle: application.jobTitle || '',
        description: application.description || '',
        jobType: application.jobType || 'Full-time',
        employmentType: application.employmentType || '',
        workMode: application.workMode || 'Hybrid',
        location: application.location || '',
        country: application.country || '',
        salary: application.salary != null ? String(application.salary) : '',
        currency: application.currency || 'USD',
        source: application.source || 'LinkedIn',
        originalJobUrl: application.originalJobUrl || '',
        companyWebsite: application.companyWebsite || '',
        applicationUrl: application.applicationUrl || '',
        dateDiscovered: toDateInputValue(application.dateDiscovered),
        appliedAt: toDateInputValue(application.appliedAt),
        deadline: toDateInputValue(application.deadline),
        status: application.status || 'Applied',
        resumeId,
        coverLetterId,
        coverLetterText: application.coverLetterText || '',
        recruiterName: application.recruiter?.name || '',
        recruiterEmail: application.recruiter?.email || '',
        notes: application.notes || '',
        tagsInput: (application.tags || []).join(', '),
        priority: application.priority || 'Medium',
        isFavorite: Boolean(application.isFavorite),
      });
    } else {
      setForm((prev) => ({
        ...prev,
        companyId: '',
        companyName: '',
        companyLogo: '',
        jobTitle: '',
        description: '',
        originalJobUrl: '',
        companyWebsite: '',
        applicationUrl: '',
        appliedAt: new Date().toISOString().split('T')[0],
        deadline: '',
        notes: '',
        tagsInput: '',
        recruiterName: '',
        recruiterEmail: '',
      }));
    }
  }, [application, open]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        companyId: form.companyId || null,
        companyName: form.companyName.trim(),
        companyLogo: form.companyLogo.trim(),
        jobTitle: form.jobTitle.trim(),
        description: form.description,
        jobType: form.jobType,
        employmentType: form.employmentType,
        workMode: form.workMode,
        location: form.location,
        country: form.country,
        salary: form.salary ? Number(form.salary) : null,
        currency: form.currency || 'USD',
        source: form.source,
        originalJobUrl: form.originalJobUrl.trim(),
        companyWebsite: form.companyWebsite.trim(),
        applicationUrl: form.applicationUrl.trim(),
        dateDiscovered: form.dateDiscovered || null,
        appliedAt: form.appliedAt || null,
        deadline: form.deadline || null,
        status: form.status,
        resumeId: form.resumeId || null,
        coverLetterId: form.coverLetterId || null,
        coverLetterText: form.coverLetterText,
        recruiter: {
          name: form.recruiterName.trim(),
          email: form.recruiterEmail.trim(),
        },
        notes: form.notes,
        tags: form.tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        priority: form.priority,
        isFavorite: form.isFavorite,
      };

      if (isEditing && application) {
        return apiRequest(`/applications/${application._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      }
      return apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['application', application?._id] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({
        title: isEditing ? 'Application updated' : 'Application created',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      toast({
        title: 'Failed to save application',
        description: err instanceof Error ? err.message : 'Check fields and try again',
        variant: 'error',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.companyName.trim()) nextErrors.companyName = 'Company name is required';
    if (!form.jobTitle.trim()) nextErrors.jobTitle = 'Job title is required';
    for (const urlField of ['originalJobUrl', 'companyWebsite', 'applicationUrl', 'companyLogo'] as const) {
      if (form[urlField] && !isSafeExternalUrl(form[urlField])) {
        nextErrors[urlField] = 'URL must start with http:// or https://';
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    mutation.mutate();
  };

  const docs = docsData?.items || [];
  const companies = companiesData?.items || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Application' : 'New Application'}
      description="Manage job details, three independent URLs, resume version, and recruiter notes."
      className="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Select
              label="Saved Company (optional link)"
              value={form.companyId}
              onChange={(e) => {
                const selected = companies.find((c) => c._id === e.target.value);
                setForm((p) => ({
                  ...p,
                  companyId: e.target.value,
                  companyName: selected ? selected.name : p.companyName,
                  companyWebsite: selected?.website || p.companyWebsite,
                  companyLogo: selected?.logo || p.companyLogo,
                }));
              }}
            >
              <option value="">— Custom or unlinked company —</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Company Name"
            required
            value={form.companyName}
            error={errors.companyName}
            onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Job Title"
            required
            value={form.jobTitle}
            error={errors.jobTitle}
            onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
          />
          <Input
            label="Company Logo URL"
            type="url"
            placeholder="https://..."
            value={form.companyLogo}
            error={errors.companyLogo}
            onChange={(e) => setForm((p) => ({ ...p, companyLogo: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
          >
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            label="Job Type"
            value={form.jobType}
            onChange={(e) => setForm((p) => ({ ...p, jobType: e.target.value }))}
          >
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select
            label="Work Mode"
            value={form.workMode}
            onChange={(e) => setForm((p) => ({ ...p, workMode: e.target.value }))}
          >
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Job Source"
            value={form.source}
            onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
          >
            {APPLICATION_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            label="Priority"
            value={form.priority}
            onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
          >
            {PRIORITIES.map((pr) => (
              <option key={pr} value={pr}>
                {pr}
              </option>
            ))}
          </Select>
          <Input
            label="Employment Type"
            placeholder="e.g., Summer 2027"
            value={form.employmentType}
            onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Input
            label="Location"
            placeholder="City, State"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
          />
          <Input
            label="Country"
            placeholder="United States"
            value={form.country}
            onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
          />
          <Input
            label="Salary / Stipend"
            type="number"
            min="0"
            value={form.salary}
            onChange={(e) => setForm((p) => ({ ...p, salary: e.target.value }))}
          />
          <Input
            label="Currency"
            value={form.currency}
            onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))}
          />
        </div>

        <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Independent Link Management
          </legend>
          <Input
            label="1. Original Job Listing URL"
            type="url"
            placeholder="https://jobs.lever.co/..."
            value={form.originalJobUrl}
            error={errors.originalJobUrl}
            onChange={(e) => setForm((p) => ({ ...p, originalJobUrl: e.target.value }))}
          />
          <Input
            label="2. Company Official Website"
            type="url"
            placeholder="https://company.com"
            value={form.companyWebsite}
            error={errors.companyWebsite}
            onChange={(e) => setForm((p) => ({ ...p, companyWebsite: e.target.value }))}
          />
          <Input
            label="3. Application Submission URL"
            type="url"
            placeholder="https://company.com/apply/123"
            value={form.applicationUrl}
            error={errors.applicationUrl}
            onChange={(e) => setForm((p) => ({ ...p, applicationUrl: e.target.value }))}
          />
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Date Discovered"
            type="date"
            value={form.dateDiscovered}
            onChange={(e) => setForm((p) => ({ ...p, dateDiscovered: e.target.value }))}
          />
          <Input
            label="Application Date"
            type="date"
            value={form.appliedAt}
            onChange={(e) => setForm((p) => ({ ...p, appliedAt: e.target.value }))}
          />
          <Input
            label="Deadline"
            type="date"
            value={form.deadline}
            onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Resume Used"
            value={form.resumeId}
            onChange={(e) => setForm((p) => ({ ...p, resumeId: e.target.value }))}
          >
            <option value="">— None selected —</option>
            {docs
              .filter((d) => d.type === 'Resume' || d.type === 'Other')
              .map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.versionLabel})
                </option>
              ))}
          </Select>
          <Select
            label="Cover Letter Document"
            value={form.coverLetterId}
            onChange={(e) => setForm((p) => ({ ...p, coverLetterId: e.target.value }))}
          >
            <option value="">— None selected —</option>
            {docs
              .filter((d) => d.type === 'Cover letter' || d.type === 'Other')
              .map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.versionLabel})
                </option>
              ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Recruiter Name"
            value={form.recruiterName}
            onChange={(e) => setForm((p) => ({ ...p, recruiterName: e.target.value }))}
          />
          <Input
            label="Recruiter Email"
            type="email"
            value={form.recruiterEmail}
            onChange={(e) => setForm((p) => ({ ...p, recruiterEmail: e.target.value }))}
          />
        </div>

        <Input
          label="Tags (comma-separated)"
          placeholder="react, typescript, summer-2027"
          value={form.tagsInput}
          onChange={(e) => setForm((p) => ({ ...p, tagsInput: e.target.value }))}
        />

        <Textarea
          label="Job Description"
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
        />

        <Textarea
          label="Cover Letter Notes / Text"
          value={form.coverLetterText}
          onChange={(e) => setForm((p) => ({ ...p, coverLetterText: e.target.value }))}
        />

        <Textarea
          label="Personal Notes"
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
        />

        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.isFavorite}
            onChange={(e) => setForm((p) => ({ ...p, isFavorite: e.target.checked }))}
            className="h-4 w-4 rounded"
          />
          Mark as favorite application
        </label>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {isEditing ? 'Save Changes' : 'Create Application'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
