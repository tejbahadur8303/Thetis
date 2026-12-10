import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Edit3,
  ExternalLink,
  Globe,
  MapPin,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/context/ToastContext';
import { apiRequest } from '@/services/api';
import { Application, Company } from '@/types';
import { cn, formatDate, isSafeExternalUrl, STATUS_STYLES } from '@/utils/format';
import { companySchema } from '@/validations/schemas';

type CompanyForm = z.infer<typeof companySchema>;

export function CompaniesPage() {
  const [params] = useSearchParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(params.get('selected'));
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState<Company | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: () =>
      apiRequest<{ items: Company[] }>(
        `/companies${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`
      ),
  });

  const { data: detailData } = useQuery({
    queryKey: ['company', selectedId],
    queryFn: () =>
      apiRequest<{ company: Company; applications: Application[] }>(`/companies/${selectedId}`),
    enabled: Boolean(selectedId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CompanyForm>({
    resolver: zodResolver(companySchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      website: '',
      careersPage: '',
      linkedIn: '',
      glassdoor: '',
      logo: '',
      location: '',
      industry: '',
      description: '',
      notes: '',
      contactInfo: '',
    },
  });

  useEffect(() => {
    if (!modalOpen) return;
    if (editing) {
      reset({
        name: editing.name || '',
        website: editing.website || '',
        careersPage: editing.careersPage || '',
        linkedIn: editing.linkedIn || '',
        glassdoor: editing.glassdoor || '',
        logo: editing.logo || '',
        location: editing.location || '',
        industry: editing.industry || '',
        description: editing.description || '',
        notes: editing.notes || '',
        contactInfo: editing.contactInfo || '',
      });
    } else {
      reset({
        name: '',
        website: '',
        careersPage: '',
        linkedIn: '',
        glassdoor: '',
        logo: '',
        location: '',
        industry: '',
        description: '',
        notes: '',
        contactInfo: '',
      });
    }
  }, [editing, modalOpen, reset]);

  const saveMutation = useMutation({
    mutationFn: (values: CompanyForm) => {
      if (editing) {
        return apiRequest(`/companies/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(values),
        });
      }
      return apiRequest('/companies', {
        method: 'POST',
        body: JSON.stringify(values),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      void queryClient.invalidateQueries({ queryKey: ['company', selectedId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast({
        title: editing ? 'Company updated' : 'Company added to directory',
        variant: 'success',
      });
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => {
      toast({
        title: 'Could not save company',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    },
  });

  const favMutation = useMutation({
    mutationFn: (company: Company) =>
      apiRequest(`/companies/${company._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isFavorite: !company.isFavorite }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      void queryClient.invalidateQueries({ queryKey: ['company', selectedId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/companies/${id}`, { method: 'DELETE' }),
    onSuccess: (_res, id) => {
      void queryClient.invalidateQueries({ queryKey: ['companies'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (selectedId === id) setSelectedId(null);
      setDeleting(null);
      toast({ title: 'Company deleted', variant: 'success' });
    },
  });

  const companies = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Company Directory
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Save target employers, research notes, careers portals, and track application history.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Company
        </Button>
      </div>

      <search>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <label htmlFor="company-search" className="visually-hidden">
            Search companies
          </label>
          <input
            id="company-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies by name, industry, or location..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </search>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No companies saved yet"
          description="Bookmark target companies and careers pages even before submitting an application."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add First Company
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {companies.map((c) => (
              <Card
                key={c._id}
                className={cn(
                  'p-5 transition-colors',
                  selectedId === c._id && 'ring-2 ring-brand-600'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(c._id)}
                    className="flex items-center gap-3 text-left"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 hover:text-brand-700 dark:text-white">
                        {c.name}
                      </h2>
                      <p className="text-xs text-slate-500">{c.industry || 'General'}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => favMutation.mutate(c)}
                    aria-label={c.isFavorite ? `Unfavorite ${c.name}` : `Favorite ${c.name}`}
                    className="text-slate-400 hover:text-amber-500"
                  >
                    <Star className={cn('h-4 w-4', c.isFavorite && 'fill-amber-400 text-amber-500')} />
                  </button>
                </div>

                {c.location && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> {c.location}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {isSafeExternalUrl(c.website) && (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Globe className="h-3 w-3" /> Website
                    </a>
                  )}
                  {isSafeExternalUrl(c.careersPage) && (
                    <a
                      href={c.careersPage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3 w-3" /> Careers
                    </a>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedId(c._id)}
                    className="font-medium text-brand-700 hover:underline dark:text-brand-400"
                  >
                    {c.applicationCount ?? 0} application(s) • Details
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${c.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(c)}
                      aria-label={`Delete ${c.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Company History & Details Panel */}
          <Card className="h-fit">
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                {detailData?.company ? detailData.company.name : 'Company Details'}
              </h2>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {!selectedId || !detailData?.company ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Select a company card to inspect notes, links, and application history.
                </p>
              ) : (
                <>
                  {detailData.company.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {detailData.company.description}
                    </p>
                  )}
                  {detailData.company.notes && (
                    <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">Personal Notes</p>
                      <p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                        {detailData.company.notes}
                      </p>
                    </div>
                  )}
                  {detailData.company.contactInfo && (
                    <p className="text-xs text-slate-500">
                      Contact: {detailData.company.contactInfo}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {isSafeExternalUrl(detailData.company.linkedIn) && (
                      <a
                        href={detailData.company.linkedIn}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-700 hover:underline dark:text-brand-400"
                      >
                        LinkedIn
                      </a>
                    )}
                    {isSafeExternalUrl(detailData.company.glassdoor) && (
                      <a
                        href={detailData.company.glassdoor}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-700 hover:underline dark:text-brand-400"
                      >
                        Glassdoor
                      </a>
                    )}
                  </div>
                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Application History ({detailData.applications.length})
                    </h3>
                    {detailData.applications.length === 0 ? (
                      <p className="text-xs text-slate-400">No applications logged for this company yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {detailData.applications.map((a) => (
                          <li key={a._id} className="flex items-center justify-between text-xs">
                            <div>
                              <Link
                                to={`/app/applications/${a._id}`}
                                className="font-medium text-slate-900 hover:underline dark:text-white"
                              >
                                {a.jobTitle}
                              </Link>
                              <p className="text-slate-400">{formatDate(a.appliedAt)}</p>
                            </div>
                            <Badge className={STATUS_STYLES[a.status]}>{a.status}</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Company' : 'Add Company'}
      >
        <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4" noValidate>
          <Input
            label="Company Name"
            required
            autoFocus
            error={errors.name?.message}
            {...register('name')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Industry" placeholder="Developer Tools" {...register('industry')} />
            <Input label="Location" placeholder="San Francisco, CA" {...register('location')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Official Website"
              type="url"
              placeholder="https://..."
              error={errors.website?.message}
              {...register('website')}
            />
            <Input
              label="Careers Page URL"
              type="url"
              placeholder="https://..."
              error={errors.careersPage?.message}
              {...register('careersPage')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="LinkedIn URL"
              type="url"
              error={errors.linkedIn?.message}
              {...register('linkedIn')}
            />
            <Input
              label="Glassdoor URL"
              type="url"
              error={errors.glassdoor?.message}
              {...register('glassdoor')}
            />
          </div>
          <Input label="Contact Information" placeholder="Recruiting email or referral name" {...register('contactInfo')} />
          <Textarea label="Company Description" {...register('description')} />
          <Textarea label="Personal Notes" {...register('notes')} />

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
            <Button type="submit" isLoading={isSubmitting || saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Add Company'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Delete company?"
        message={`Remove ${deleting?.name} from your directory? Existing applications will be unlinked but preserved.`}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
