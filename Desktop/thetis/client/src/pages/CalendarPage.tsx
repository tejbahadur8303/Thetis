import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { apiRequest } from '@/services/api';
import type { Application, Interview, Reminder } from '@/types';
import { cn, formatDate } from '@/utils/format';

type CalendarView = 'month' | 'week' | 'day' | 'agenda';

interface CalendarEvent {
  id: string;
  dateKey: string;
  time?: string;
  title: string;
  subtitle: string;
  kind: 'interview' | 'assessment' | 'deadline' | 'reminder';
}

const KIND_STYLES: Record<CalendarEvent['kind'], string> = {
  interview: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200',
  assessment: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200',
  deadline: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200',
  reminder: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-200',
};

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>('month');
  const [cursor, setCursor] = useState(() => new Date());

  const { data: interviewsData } = useQuery({
    queryKey: ['interviews'],
    queryFn: () => apiRequest<{ items: Interview[] }>('/interviews'),
  });
  const { data: remindersData } = useQuery({
    queryKey: ['reminders', 'all'],
    queryFn: () => apiRequest<{ items: Reminder[] }>('/reminders?filter=all'),
  });
  const { data: appsData } = useQuery({
    queryKey: ['applications', 'calendar'],
    queryFn: () => apiRequest<{ items: Application[] }>('/applications?limit=200&isArchived=false'),
  });

  const events = useMemo<CalendarEvent[]>(() => {
    const out: CalendarEvent[] = [];

    for (const iv of interviewsData?.items || []) {
      const d = new Date(iv.date);
      out.push({
        id: `iv-${iv._id}`,
        dateKey: toDateKey(d),
        time: iv.startTime,
        title: `${iv.companyName}: ${iv.round}`,
        subtitle: `${iv.position} (${iv.mode})`,
        kind: 'interview',
      });
    }

    for (const rem of remindersData?.items || []) {
      if (rem.isCompleted) continue;
      const d = new Date(rem.dueAt);
      out.push({
        id: `rem-${rem._id}`,
        dateKey: toDateKey(d),
        time: d.toTimeString().slice(0, 5),
        title: rem.title,
        subtitle: rem.type,
        kind: rem.type === 'Online assessment' ? 'assessment' : 'reminder',
      });
    }

    for (const app of appsData?.items || []) {
      if (app.deadline) {
        const d = new Date(app.deadline);
        out.push({
          id: `app-${app._id}`,
          dateKey: toDateKey(d),
          title: `${app.companyName} Deadline`,
          subtitle: app.jobTitle,
          kind: app.status === 'Assessment' ? 'assessment' : 'deadline',
        });
      }
    }

    return out.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [interviewsData, remindersData, appsData]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const arr = map.get(ev.dateKey) || [];
      arr.push(ev);
      map.set(ev.dateKey, arr);
    }
    return map;
  }, [events]);

  const shiftCursor = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setCursor(next);
  };

  const monthDays = useMemo(() => {
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startDay = start.getDay();
    const gridStart = new Date(start);
    gridStart.setDate(start.getDate() - startDay);
    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + idx);
      return d;
    });
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return d;
    });
  }, [cursor]);

  const todayKey = toDateKey(new Date());

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calendar
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Unified schedule for interviews, assessments, deadlines, and follow-up reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {(['month', 'week', 'day', 'agenda'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium capitalize',
                  view === v
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="outline" onClick={() => shiftCursor(-1)} aria-label="Previous period">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>
              Today
            </Button>
            <Button size="sm" variant="outline" onClick={() => shiftCursor(1)} aria-label="Next period">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {cursor.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
        </span>
        <Badge className={KIND_STYLES.interview}>Interview</Badge>
        <Badge className={KIND_STYLES.assessment}>Assessment</Badge>
        <Badge className={KIND_STYLES.deadline}>Deadline</Badge>
        <Badge className={KIND_STYLES.reminder}>Reminder</Badge>
      </div>

      {view === 'month' && (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
            {monthDays.map((day) => {
              const key = toDateKey(day);
              const dayEvents = eventsByDate.get(key) || [];
              const isCurrentMonth = day.getMonth() === cursor.getMonth();
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={cn(
                    'min-h-[96px] p-1.5',
                    !isCurrentMonth && 'bg-slate-50/50 text-slate-400 dark:bg-slate-950/40'
                  )}
                >
                  <div className="flex justify-end">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium',
                        isToday && 'bg-brand-700 text-white'
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        className={cn('truncate rounded px-1.5 py-0.5 text-[11px] font-medium', KIND_STYLES[ev.kind])}
                        title={`${ev.title} — ${ev.subtitle}`}
                      >
                        {ev.time ? `${ev.time} ` : ''}
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="px-1 text-[10px] text-slate-400">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {view === 'week' && (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((day) => {
            const key = toDateKey(day);
            const dayEvents = eventsByDate.get(key) || [];
            return (
              <Card key={key} className="p-3">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
                <div className="mt-2 space-y-1.5">
                  {dayEvents.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No events</p>
                  ) : (
                    dayEvents.map((ev) => (
                      <div key={ev.id} className={cn('rounded-lg p-2 text-xs', KIND_STYLES[ev.kind])}>
                        <p className="font-semibold">{ev.title}</p>
                        <p className="opacity-80">{ev.time || ev.subtitle}</p>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'day' && (
        <Card>
          <CardContent className="space-y-3">
            <h2 className="text-sm font-semibold">
              {cursor.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
            {(eventsByDate.get(toDateKey(cursor)) || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No events scheduled for this day.</p>
            ) : (
              (eventsByDate.get(toDateKey(cursor)) || []).map((ev) => (
                <div key={ev.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold">{ev.title}</p>
                    <p className="text-xs text-slate-500">{ev.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ev.time && <span className="text-xs text-slate-500">{ev.time}</span>}
                    <Badge className={KIND_STYLES[ev.kind]}>{ev.kind}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {view === 'agenda' && (
        <Card>
          <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
            {events.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No upcoming interviews, deadlines, or reminders on your calendar yet.
              </p>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{ev.title}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(ev.dateKey)} {ev.time ? `• ${ev.time}` : ''} • {ev.subtitle}
                    </p>
                  </div>
                  <Badge className={KIND_STYLES[ev.kind]}>{ev.kind}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
