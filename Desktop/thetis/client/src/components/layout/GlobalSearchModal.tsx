import { useQuery } from '@tanstack/react-query';
import { Bell, Briefcase, Building2, Calendar, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { apiRequest } from '@/services/api';
import { ApplicationStatus } from '@/types';
import { formatDate, STATUS_STYLES } from '@/utils/format';

interface GlobalSearchResult {
  applications: Array<{ _id: string; companyName: string; jobTitle: string; status: ApplicationStatus; location: string }>;
  companies: Array<{ _id: string; name: string; industry: string; location: string }>;
  interviews: Array<{ _id: string; applicationId: string; companyName: string; position: string; round: string; date: string }>;
  reminders: Array<{ _id: string; title: string; type: string; dueAt: string }>;
}

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const { data, isFetching } = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: () => apiRequest<GlobalSearchResult>(`/search?q=${encodeURIComponent(debounced)}`),
    enabled: open && debounced.length > 0,
  });

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const hasResults =
    data &&
    (data.applications.length > 0 ||
      data.companies.length > 0 ||
      data.interviews.length > 0 ||
      data.reminders.length > 0);

  return (
    <Modal open={open} onClose={onClose} title="Search Workspace" className="max-w-xl">
      <search>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <label htmlFor="global-search-input" className="visually-hidden">
            Search applications, companies, recruiters, notes, and tags
          </label>
          <input
            id="global-search-input"
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies, roles, recruiters, notes, or tags..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-sm text-slate-900 focus:border-brand-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </search>

      <div className="mt-4 max-h-96 space-y-4 overflow-y-auto">
        {!debounced && (
          <p className="py-8 text-center text-sm text-slate-500">
            Type to search across applications, companies, interviews, and reminders.
          </p>
        )}

        {debounced && isFetching && (
          <p className="py-6 text-center text-sm text-slate-500">Searching...</p>
        )}

        {debounced && !isFetching && !hasResults && (
          <p className="py-8 text-center text-sm text-slate-500">
            No matching results for &ldquo;{debounced}&rdquo;.
          </p>
        )}

        {data && data.applications.length > 0 && (
          <section>
            <h2 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Briefcase className="h-3.5 w-3.5" /> Applications
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {data.applications.map((app) => (
                <li key={app._id}>
                  <button
                    type="button"
                    onClick={() => go(`/app/applications/${app._id}`)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{app.jobTitle}</p>
                      <p className="text-xs text-slate-500">{app.companyName} {app.location ? `• ${app.location}` : ''}</p>
                    </div>
                    <Badge className={STATUS_STYLES[app.status]}>{app.status}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && data.companies.length > 0 && (
          <section>
            <h2 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Building2 className="h-3.5 w-3.5" /> Companies
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {data.companies.map((c) => (
                <li key={c._id}>
                  <button
                    type="button"
                    onClick={() => go(`/app/companies?selected=${c._id}`)}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.industry || c.location || 'Company directory'}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && data.interviews.length > 0 && (
          <section>
            <h2 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Calendar className="h-3.5 w-3.5" /> Interviews
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {data.interviews.map((i) => (
                <li key={i._id}>
                  <button
                    type="button"
                    onClick={() => go('/app/interviews')}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {i.companyName} — {i.round}
                      </p>
                      <p className="text-xs text-slate-500">{i.position}</p>
                    </div>
                    <span className="text-xs text-slate-500">{formatDate(i.date)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && data.reminders.length > 0 && (
          <section>
            <h2 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Bell className="h-3.5 w-3.5" /> Reminders
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {data.reminders.map((r) => (
                <li key={r._id}>
                  <button
                    type="button"
                    onClick={() => go('/app/reminders')}
                    className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{r.title}</p>
                      <p className="text-xs text-slate-500">{r.type}</p>
                    </div>
                    <span className="text-xs text-slate-500">{formatDate(r.dueAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
}
