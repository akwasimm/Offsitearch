import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, CheckCircle2, ClipboardList, Loader2, Send, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getProjects } from '../../api/projects';
import { getTasks } from '../../api/tasks';
import {
  addDays,
  approveTimesheet,
  getMyTimesheet,
  getPendingTimesheets,
  rejectTimesheet,
  saveMyTimesheet,
  weekStartFor,
} from '../../api/timesheets';
import {
  canAccess,
  timesheetStatusMeta,
  WEEKDAY_LABELS,
} from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import type { ProjectStatus, TimesheetEntryInput } from '../../lib/types';

const ACTIVE_STATUSES: ProjectStatus[] = [
  'draft',
  'concept',
  'design',
  'under_review',
  'in_construction',
  'on_hold',
];

export default function TimesheetsPage() {
  const user = useAuthStore((s) => s.user);
  const canApprove = canAccess(user?.role, 'project_lead');
  const [tab, setTab] = useState<'mine' | 'approvals'>('mine');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Timesheets</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Log weekly hours per project, submit for approval, and approve your team's weeks.
          </p>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-gray-200 bg-card p-1">
          <button
            onClick={() => setTab('mine')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === 'mine' ? 'bg-primary text-white' : 'text-text-secondary hover:text-text'
            }`}
          >
            My Timesheet
          </button>
          {canApprove && (
            <button
              onClick={() => setTab('approvals')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                tab === 'approvals' ? 'bg-primary text-white' : 'text-text-secondary hover:text-text'
              }`}
            >
              Approvals
            </button>
          )}
        </div>
      </div>

      {tab === 'mine' ? <MyTimesheet /> : <ApprovalsTab />}
    </div>
  );
}

function MyTimesheet() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => weekStartFor(new Date()));
  const [values, setValues] = useState<Record<string, number>>({});
  const [details, setDetails] = useState<Record<string, { description: string; taskId: number | '' }>>({});

  const projects = useQuery({
    queryKey: ['projects-options'],
    queryFn: () => getProjects({ page_size: 100 }),
  });
  const activeProjects = useMemo(
    () => (projects.data?.items ?? []).filter((p) => ACTIVE_STATUSES.includes(p.status)),
    [projects.data],
  );

  const tasks = useQuery({
    queryKey: ['tasks-options'],
    queryFn: () => getTasks({ page_size: 200 }),
  });

  const timesheet = useQuery({
    queryKey: ['timesheet-mine', weekStart],
    queryFn: () => getMyTimesheet(weekStart),
  });

  useEffect(() => {
    const next: Record<string, number> = {};
    const nextDetails: Record<string, { description: string; taskId: number | '' }> = {};
    for (const entry of timesheet.data?.entries ?? []) {
      if (entry.project_id !== null) {
        next[`${entry.date}|${entry.project_id}`] = Number(entry.hours);
        nextDetails[`${entry.date}|${entry.project_id}`] = {
          description: entry.description ?? '',
          taskId: entry.task_id ?? '',
        };
      }
    }
    setValues(next);
    setDetails(nextDetails);
  }, [timesheet.data]);

  const saveMutation = useMutation({
    mutationFn: (submit: boolean) =>
      saveMyTimesheet(weekStart, {
        entries: buildEntries(timesheet.data?.entries ?? [], values, details),
        submit,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timesheet-mine', weekStart] });
      queryClient.invalidateQueries({ queryKey: ['timesheet-pending'] });
    },
  });

  const meta = timesheetStatusMeta((timesheet.data?.status ?? 'draft') as 'draft');
  const locked =
    timesheet.data?.status === 'submitted' || timesheet.data?.status === 'approved';

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const date = addDays(new Date(weekStart), i);
      return { date: toISODate(date), label: WEEKDAY_LABELS[i] };
    }),
    [weekStart],
  );

  const totals = activeProjects.map((project) =>
    days.reduce((sum, day) => sum + (values[`${day.date}|${project.id}`] ?? 0), 0),
  );
  const rowTotals = days.map((day) =>
    activeProjects.reduce((sum, project) => sum + (values[`${day.date}|${project.id}`] ?? 0), 0),
  );
  const grandTotal = rowTotals.reduce((a, b) => a + b, 0);

  const filledCells: FilledCell[] = (Object.entries(values) as [string, number][])
    .map(([key, hours]) => {
      const [date, projectIdStr] = key.split('|');
      const projectId = Number(projectIdStr);
      const project = activeProjects.find((p) => p.id === projectId);
      const day = days.find((d) => d.date === date);
      return { key, date, project, day, hours };
    })
    .filter((cell) => cell.project && cell.day) as FilledCell[];

  function setCell(date: string, projectId: number, hours: string) {
    setValues((prev) => {
      const next = { ...prev };
      const num = Number(hours);
      if (hours === '' || Number.isNaN(num) || num <= 0) {
        delete next[`${date}|${projectId}`];
      } else {
        next[`${date}|${projectId}`] = Math.min(num, 24);
      }
      return next;
    });
  }

  if (timesheet.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekStart(toISODate(addDays(new Date(weekStart), -7)))}
            className="rounded-lg border border-gray-200 bg-card p-2 text-text-secondary transition hover:bg-gray-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setWeekStart(weekStartFor(new Date()))}
            className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm font-medium text-text transition hover:bg-gray-50"
          >
            This week
          </button>
          <button
            onClick={() => setWeekStart(toISODate(addDays(new Date(weekStart), 7)))}
            className="rounded-lg border border-gray-200 bg-card p-2 text-text-secondary transition hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-text">
            {weekStart} — {toISODate(addDays(new Date(weekStart), 6))}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
            {meta.label}
          </span>
          <span className="text-sm text-text-secondary">
            Total <span className="font-bold text-text">{grandTotal.toFixed(2)}h</span>
          </span>
        </div>
      </div>

      {timesheet.data?.status === 'rejected' && timesheet.data.rejection_reason && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Rejected: {timesheet.data.rejection_reason}
        </div>
      )}
      {timesheet.data?.status === 'submitted' && (
        <div className="rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-700">
          Submitted for approval on{' '}
          {timesheet.data.submitted_at ? new Date(timesheet.data.submitted_at).toLocaleDateString() : ''}.
          Edit is locked until a lead responds.
        </div>
      )}
      {timesheet.data?.status === 'approved' && (
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Approved on{' '}
          {timesheet.data.approved_at ? new Date(timesheet.data.approved_at).toLocaleDateString() : '—'}.
          Hours have been added to the projects.
        </div>
      )}

      {activeProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
          No active projects to log time against.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60 text-left text-xs uppercase tracking-wide text-text-secondary">
                <th className="px-4 py-3 font-semibold">Day</th>
                {activeProjects.map((project) => (
                  <th key={project.id} className="min-w-32 px-3 py-3 font-semibold">
                    {project.project_code}
                  </th>
                ))}
                <th className="px-3 py-3 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day, i) => (
                <tr key={day.date} className="border-b border-gray-100">
                  <td className="px-4 py-2.5 font-medium text-text">
                    {day.label}
                    <span className="ml-1 text-xs font-normal text-text-secondary">
                      {day.date.slice(5)}
                    </span>
                  </td>
                  {activeProjects.map((project) => (
                    <td key={project.id} className="px-3 py-2.5">
                      <input
                        type="number"
                        min="0"
                        max="24"
                        step="0.25"
                        disabled={locked}
                        value={values[`${day.date}|${project.id}`] ?? ''}
                        onChange={(e) => setCell(day.date, project.id, e.target.value)}
                        className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm focus:border-primary focus:outline-none disabled:bg-gray-50"
                        placeholder="0"
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2.5 font-semibold text-text">
                    {rowTotals[i] > 0 ? rowTotals[i].toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
              <tr className="bg-gray-50/60">
                <td className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Project total
                </td>
                {totals.map((total, idx) => (
                  <td key={idx} className="px-3 py-2.5 font-semibold text-text">
                    {total > 0 ? total.toFixed(2) : '—'}
                  </td>
                ))}
                <td className="px-3 py-2.5 font-bold text-text">{grandTotal.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {filledCells.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-4 py-3">
            <ClipboardList className="h-4 w-4 text-text-secondary" />
            <p className="text-sm font-semibold text-text">Entry details</p>
            <p className="text-xs text-text-secondary">Optional task link and note per entry</p>
          </div>
          <div className="divide-y divide-gray-100">
            {filledCells.map(({ key, date, project, day }) => {
              const detail = details[key] ?? { description: '', taskId: '' };
              const projectTasks = tasks.data?.items.filter((t) => t.project_id === project.id) ?? [];
              return (
                <div key={key} className="grid gap-3 px-4 py-3 sm:grid-cols-[170px_1fr_1fr]">
                  <div className="text-sm">
                    <p className="font-medium text-text">{day.label}</p>
                    <p className="text-xs text-text-secondary">
                      {date} · {project.project_code}
                    </p>
                  </div>
                  <select
                    disabled={locked}
                    value={detail.taskId}
                    onChange={(e) =>
                      setDetails((prev) => ({
                        ...prev,
                        [key]: { ...detail, taskId: e.target.value === '' ? '' : Number(e.target.value) },
                      }))
                    }
                    className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm focus:border-primary focus:outline-none disabled:bg-gray-50"
                  >
                    <option value="">No task linked</option>
                    {projectTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                  <input
                    disabled={locked}
                    value={detail.description}
                    onChange={(e) =>
                      setDetails((prev) => ({ ...prev, [key]: { ...detail, description: e.target.value } }))
                    }
                    placeholder="What did you work on?"
                    className="w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm focus:border-primary focus:outline-none disabled:bg-gray-50"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!locked && (
        <div className="flex flex-wrap justify-end gap-2">
          {saveMutation.isPending && (
            <span className="inline-flex items-center gap-2 text-sm text-text-secondary">
              <Loader2 className="h-4 w-4 animate-spin" /> Saving…
            </span>
          )}
          {saveMutation.error && (
            <span className="text-sm text-red-600">
              {(saveMutation.error as { response?: { data?: { detail?: string } } }).response?.data?.detail ?? 'Save failed'}
            </span>
          )}
          <button
            onClick={() => saveMutation.mutate(false)}
            disabled={saveMutation.isPending}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text transition hover:bg-gray-50 disabled:opacity-50"
          >
            Save draft
          </button>
          <button
            onClick={() => saveMutation.mutate(true)}
            disabled={saveMutation.isPending || grandTotal <= 0}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Submit for approval
          </button>
        </div>
      )}
    </div>
  );
}

function ApprovalsTab() {
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState<number | null>(null);

  const pending = useQuery({
    queryKey: ['timesheet-pending'],
    queryFn: () => getPendingTimesheets({ page_size: 50 }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => approveTimesheet(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['timesheet-pending'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => rejectTimesheet(id, reason),
    onSuccess: () => {
      setRejecting(null);
      queryClient.invalidateQueries({ queryKey: ['timesheet-pending'] });
    },
  });

  return (
    <div className="space-y-4">
      {pending.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (pending.data?.items ?? []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
          No pending timesheets. Everything is up to date.
        </div>
      ) : (
        pending.data?.items.map((ts) => {
          const grouped = groupByProject(ts.entries);
          return (
            <div key={ts.id} className="rounded-xl border border-gray-200 bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-text">{ts.user_name ?? `User #${ts.user_id}`}</p>
                  <p className="text-sm text-text-secondary">
                    Week of {ts.week_start} · {ts.total_hours}h total
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setRejecting(ts.id)}
                    disabled={rejectMutation.isPending}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => approveMutation.mutate(ts.id)}
                    disabled={approveMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(grouped).map(([project, hours]) => (
                  <span key={project} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-text-secondary">
                    {project}: <span className="font-semibold text-text">{hours.toFixed(2)}h</span>
                  </span>
                ))}
              </div>
              <div className="mt-3 border-t border-gray-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">Entries</p>
                <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
                  {ts.entries.map((entry) => (
                    <li key={entry.id} className="text-xs text-text-secondary">
                      {entry.date} · {entry.project_name ?? `#${entry.project_id}`} ·{' '}
                      <span className="font-medium text-text">{entry.hours}h</span>
                      {entry.description ? ` — ${entry.description}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })
      )}

      {rejecting !== null && (
        <RejectModal
          onClose={() => setRejecting(null)}
          onSubmit={(reason) => rejectMutation.mutate({ id: rejecting, reason })}
          pending={rejectMutation.isPending}
        />
      )}
    </div>
  );
}

function RejectModal({
  onClose,
  onSubmit,
  pending,
}: {
  onClose: () => void;
  onSubmit: (reason: string) => void;
  pending: boolean;
}) {
  const [reason, setReason] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">Reject timesheet</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          A reason is required — the employee will see it when editing.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim()) onSubmit(reason.trim());
          }}
          className="mt-4 space-y-3"
        >
          <textarea
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Reason for rejection…"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || !reason.trim()}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {pending ? 'Rejecting…' : 'Reject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function buildEntries(
  existing: { id: number; date: string; project_id: number | null }[],
  values: Record<string, number>,
  details: Record<string, { description: string; taskId: number | '' }>,
): TimesheetEntryInput[] {
  const byKey = new Map(existing.map((e) => [`${e.date}|${e.project_id}`, e]));
  const entries: TimesheetEntryInput[] = [];
  const seen = new Set<string>();
  for (const [key, hours] of Object.entries(values)) {
    const existingEntry = byKey.get(key);
    const detail = details[key];
    entries.push({
      id: existingEntry?.id ?? null,
      date: key.split('|')[0],
      project_id: existingEntry?.project_id ?? Number(key.split('|')[1]),
      hours: Number(hours),
      description: detail?.description || undefined,
      task_id: detail?.taskId === '' ? null : Number(detail.taskId),
    });
    seen.add(key);
  }
  for (const [key, e] of byKey) {
    if (!seen.has(key)) {
      const detail = details[key];
      entries.push({
        id: e.id,
        date: e.date,
        project_id: e.project_id,
        hours: 0,
        description: detail?.description || undefined,
        task_id: detail?.taskId === '' ? null : Number(detail.taskId),
      });
    }
  }
  return entries;
}

type FilledCell = {
  key: string;
  date: string;
  project: { id: number; project_code: string };
  day: { date: string; label: string };
  hours: number;
};

function groupByProject(entries: { project_id: number | null; project_name: string | null; hours: string }[]) {
  const grouped: Record<string, number> = {};
  for (const entry of entries) {
    const label = entry.project_name ?? (entry.project_id === null ? 'No project' : `#${entry.project_id}`);
    grouped[label] = (grouped[label] ?? 0) + Number(entry.hours);
  }
  return grouped;
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
