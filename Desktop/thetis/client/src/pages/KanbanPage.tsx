import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, GripVertical, MapPin, Plus } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/ToastContext';
import { apiRequest } from '@/services/api';
import {
  APPLICATION_STATUSES,
  Application,
  ApplicationStatus,
} from '@/types';
import { cn, formatDate, PRIORITY_STYLES, STATUS_STYLES } from '@/utils/format';

function KanbanCard({
  app,
  onStatusChange,
}: {
  app: Application;
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: app._id,
    data: { status: app.status },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900',
        isDragging && 'z-40 opacity-80 shadow-xl ring-2 ring-brand-500'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {app.companyLogo ? (
            <img
              src={app.companyLogo}
              alt=""
              className="h-7 w-7 rounded-md object-contain bg-slate-50 p-0.5"
            />
          ) : (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {app.companyName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {app.companyName}
            </p>
            <Link
              to={`/app/applications/${app._id}`}
              className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-700 hover:underline dark:text-white"
            >
              {app.jobTitle}
            </Link>
          </div>
        </div>

        <button
          type="button"
          aria-label={`Drag ${app.jobTitle} at ${app.companyName}`}
          className="cursor-grab rounded p-1 text-slate-400 hover:bg-slate-100 active:cursor-grabbing dark:hover:bg-slate-800"
          {...listeners}
          {...attributes}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge className={PRIORITY_STYLES[app.priority]}>{app.priority}</Badge>
        {app.location && (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <MapPin className="h-3 w-3" /> {app.location}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
        <span>Applied: {formatDate(app.appliedAt)}</span>
        {app.deadline && (
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
            <Calendar className="h-3 w-3" /> {formatDate(app.deadline)}
          </span>
        )}
      </div>

      {/* Keyboard-accessible alternative to drag-and-drop */}
      <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-slate-800">
        <label htmlFor={`kanban-move-${app._id}`} className="visually-hidden">
          Move {app.jobTitle} to column
        </label>
        <select
          id={`kanban-move-${app._id}`}
          value={app.status}
          onChange={(e) => onStatusChange(app._id, e.target.value as ApplicationStatus)}
          className="h-7 w-full rounded-md border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
        >
          {APPLICATION_STATUSES.map((col) => (
            <option key={col} value={col}>
              Move to: {col}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  apps,
  onStatusChange,
}: {
  status: ApplicationStatus;
  apps: Application[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex w-72 shrink-0 flex-col rounded-2xl border border-slate-200/80 bg-slate-100/70 p-3 dark:border-slate-800 dark:bg-slate-900/50',
        isOver && 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/30'
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <Badge className={STATUS_STYLES[status]}>{status}</Badge>
        <span className="text-xs font-semibold text-slate-500">{apps.length}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 min-h-[220px]">
        {apps.map((app) => (
          <KanbanCard key={app._id} app={app} onStatusChange={onStatusChange} />
        ))}
        {apps.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 dark:border-slate-800">
            Drop card here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const outlet = useOutletContext<{ openQuickAdd?: () => void } | null>();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const { data, isLoading } = useQuery({
    queryKey: ['applications', 'kanban'],
    queryFn: () =>
      apiRequest<{ items: Application[] }>('/applications?limit=200&isArchived=false&sort=newest'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      apiRequest(`/applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['applications'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast({
        title: 'Status updated',
        description: `Moved application to ${vars.status}.`,
        variant: 'success',
      });
    },
    onError: () => {
      toast({ title: 'Could not update status', variant: 'error' });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const newStatus = over.id as ApplicationStatus;
    const currentStatus = active.data.current?.status as ApplicationStatus | undefined;
    if (newStatus && newStatus !== currentStatus) {
      statusMutation.mutate({ id: String(active.id), status: newStatus });
    }
  };

  const items = data?.items || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kanban Board
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Drag cards or use the stage selector to update application status in real time.
          </p>
        </div>
        <Button onClick={() => outlet?.openQuickAdd?.()}>
          <Plus className="h-4 w-4" /> Quick Add Application
        </Button>
      </div>

      {isLoading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-96 w-72 shrink-0" />
          ))}
        </div>
      ) : (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {APPLICATION_STATUSES.map((col) => (
              <KanbanColumn
                key={col}
                status={col}
                apps={items.filter((a) => a.status === col)}
                onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
              />
            ))}
          </div>
        </DndContext>
      )}
    </div>
  );
}
