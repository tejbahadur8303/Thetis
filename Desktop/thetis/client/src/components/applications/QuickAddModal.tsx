import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/context/ToastContext';
import { ApiError, apiRequest } from '@/services/api';
import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  JOB_TYPES,
  WORK_MODES,
} from '@/types';
import { quickAddApplicationSchema } from '@/validations/schemas';

type QuickAddForm = z.infer<typeof quickAddApplicationSchema>;

interface DuplicateMatch {
  _id: string;
  companyName: string;
  jobTitle: string;
  status: string;
}

export function QuickAddModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [allowDuplicate, setAllowDuplicate] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<QuickAddForm>({
    resolver: zodResolver(quickAddApplicationSchema),
    mode: 'onBlur',
    defaultValues: {
      companyName: '',
      jobTitle: '',
      originalJobUrl: '',
      applicationUrl: '',
      companyWebsite: '',
      source: 'LinkedIn',
      location: '',
      jobType: 'Full-time',
      workMode: 'Hybrid',
      appliedAt: today,
      status: 'Applied',
      priority: 'Medium',
      notes: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: QuickAddForm & { allowDuplicate?: boolean }) => {
      return apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({ title: 'Application added', description: 'Saved to your workspace.', variant: 'success' });
      reset();
      setDuplicateMatches([]);
      setAllowDuplicate(false);
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'DUPLICATE_APPLICATION') {
        toast({
          title: 'Possible duplicate detected',
          description: err.message,
          variant: 'error',
        });
      } else {
        toast({
          title: 'Could not save application',
          description: err instanceof Error ? err.message : 'Please try again.',
          variant: 'error',
        });
      }
    },
  });

  const onSubmit = async (values: QuickAddForm) => {
    if (!allowDuplicate) {
      const check = await apiRequest<{ isDuplicate: boolean; matches: DuplicateMatch[] }>(
        '/applications/check-duplicate',
        {
          method: 'POST',
          body: JSON.stringify({
            companyName: values.companyName,
            jobTitle: values.jobTitle,
            originalJobUrl: values.originalJobUrl,
          }),
        }
      );
      if (check.isDuplicate) {
        setDuplicateMatches(check.matches);
        return;
      }
    }
    await createMutation.mutateAsync({ ...values, allowDuplicate });
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setDuplicateMatches([]);
        setAllowDuplicate(false);
        onClose();
      }}
      title="Quick Add Application"
      description="Save a role from any job board or company careers site."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {duplicateMatches.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-2">
                <p className="font-medium">
                  You already have {duplicateMatches.length} similar application(s):
                </p>
                <ul className="list-disc pl-4 text-xs">
                  {duplicateMatches.map((m) => (
                    <li key={m._id}>
                      {m.companyName} — {m.jobTitle} ({m.status})
                    </li>
                  ))}
                </ul>
                <label className="flex items-center gap-2 pt-1 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={allowDuplicate}
                    onChange={(e) => setAllowDuplicate(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  Save anyway as an intentional separate application
                </label>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Company"
            required
            autoFocus
            placeholder="e.g., Linear"
            error={errors.companyName?.message}
            {...register('companyName')}
          />
          <Input
            label="Role / Job Title"
            required
            placeholder="e.g., Software Engineer Intern"
            error={errors.jobTitle?.message}
            {...register('jobTitle')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Original Job Listing URL"
            type="url"
            placeholder="https://..."
            error={errors.originalJobUrl?.message}
            {...register('originalJobUrl')}
          />
          <Input
            label="Application Submission URL"
            type="url"
            placeholder="https://..."
            error={errors.applicationUrl?.message}
            {...register('applicationUrl')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select label="Job Source" {...register('source')}>
            {APPLICATION_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select label="Job Type" {...register('jobType')}>
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select label="Work Mode" {...register('workMode')}>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="Location" placeholder="San Francisco, CA" {...register('location')} />
          <Input label="Application Date" type="date" {...register('appliedAt')} />
          <Select label="Status" {...register('status')}>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          label="Notes"
          placeholder="Key requirements, referral contact, or follow-up plan..."
          {...register('notes')}
        />

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting || createMutation.isPending}>
            Save Application
          </Button>
        </div>
      </form>
    </Modal>
  );
}
