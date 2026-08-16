import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarOff,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  FolderKanban,
  IndianRupee,
  Inbox,
  ListTodo,
  Loader2,
  LogIn,
  LogOut,
  Palmtree,
  Plus,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { checkIn, checkOut, getMyAttendance, getTodayAttendance } from '../../api/attendance';
import { fetchDashboardSummary } from '../../api/auth';
import { getDocuments } from '../../api/documents';
import { getFinanceOverview } from '../../api/finance';
import { getPendingLeaves, getTeamAvailability } from '../../api/leave';
import { getProjects } from '../../api/projects';
import { getTasks } from '../../api/tasks';
import { addDays, weekStartFor } from '../../api/timesheets';
import { OffsiteMark } from '../../components/BrandLogo';
import { ATTENDANCE_STATUS_META, formatINR, leaveTypeLabel, projectStatusMeta, taskPriorityMeta, taskStatusMeta } from '../../lib/constants';
import { formatDateRange, formatDuration, formatMinutesDuration, formatTime, toISODate } from '../../lib/date';
import type { ProjectStatus, TaskStatus, UserRole } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';

const ADMIN_ROLES = new Set<UserRole>(['super_admin', 'admin']);
const LEAD_ROLES = new Set<UserRole>(['super_admin', 'admin', 'project_lead']);
const CLOSED_PROJECT_STATUSES: ProjectStatus[] = ['completed', 'cancelled', 'on_hold'];
const OPEN_TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'review', 'blocked'];

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function relativeTime(iso: string | null): string {
  if (!iso) return '—';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function dueLabel(due: string | null, todayISO: string): { text: string; overdue: boolean } {
  if (!due) return { text: 'No due date', overdue: false };
  const date = new Date(`${due}T00:00:00`);
  const label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (due < todayISO) return { text: `${label} · overdue`, overdue: true };
  if (due === todayISO) return { text: `${label} · today`, overdue: false };
  return { text: label, overdue: false };
}

function workingDuration(checkInISO: string | null | undefined, now: Date): string {
  if (!checkInISO) return '';
  const started = new Date(checkInISO).getTime();
  if (Number.isNaN(started)) return '';
  const totalMinutes = Math.max(0, Math.floor((now.getTime() - started) / 60_000));
  return formatMinutesDuration(totalMinutes);
}

function hoursBetween(startISO: string | null | undefined, endISO: string | null | undefined): string {
  if (!startISO || !endISO) return '';
  const diff = new Date(endISO).getTime() - new Date(startISO).getTime();
  if (Number.isNaN(diff) || diff <= 0) return '';
  return formatDuration(diff / 3_600_000);
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function completedWithinWeek(updatedAt: string | null): boolean {
  if (!updatedAt) return false;
  const time = new Date(updatedAt).getTime();
  if (Number.isNaN(time)) return false;
  return Date.now() - time < WEEK_MS;
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

function MetricCard({
  label,
  value,
  context,
  icon: Icon,
  pending,
  failed,
  to,
}: {
  label: string;
  value: string | number | undefined;
  context?: string;
  icon: LucideIcon;
  pending: boolean;
  failed: boolean;
  to?: string;
}) {
  const inner = (
    <>
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-orange opacity-0 transition group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {pending ? (
            <Skeleton className="h-8 w-20" />
          ) : (
            <p className="text-3xl font-semibold tracking-tight text-ink">
              {failed || value === undefined ? '—' : value}
            </p>
          )}
          <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
          {context && <p className="mt-0.5 text-xs text-muted">{context}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary transition group-hover:bg-orange/10 group-hover:text-orange">
            <Icon className="h-5 w-5" />
          </span>
          <ArrowUpRight className="h-4 w-4 text-muted opacity-0 transition group-hover:opacity-100 group-hover:text-primary" />
        </div>
      </div>
    </>
  );

  const classes =
    'group relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-navy/25 hover:shadow-overlay';

  return to ? (
    <Link to={to} className={classes}>
      {inner}
    </Link>
  ) : (
    <div className={classes}>{inner}</div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  action,
  children,
  delay,
}: {
  title: string;
  icon: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
  delay?: string;
}) {
  return (
    <section
      className="animate-rise rounded-lg border border-border bg-surface p-5 shadow-card"
      style={delay ? { animationDelay: delay } : undefined}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function AttentionLink({ to, tone, text, count }: { to: string; tone: string; text: string; count: number }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-3 rounded-md px-2 py-2.5 transition hover:bg-surfaceWarm"
    >
      <span className="flex items-center gap-2.5 text-sm text-ink">
        <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} />
        {text}
      </span>
      <span className="flex items-center gap-1 text-sm font-semibold tabular-nums text-ink">
        {count}
        <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />
      </span>
    </Link>
  );
}

const ghostActionClass =
  'inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const now = useNow();
  const isAdmin = !!user && ADMIN_ROLES.has(user.role);
  const isLead = !!user && LEAD_ROLES.has(user.role);

  const todayISO = toISODate(now);
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? 'there';

  const summary = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchDashboardSummary,
    staleTime: 60_000,
  });

  const projects = useQuery({
    queryKey: ['projects', 'dashboard'],
    queryFn: () => getProjects({ page_size: 50 }),
    staleTime: 60_000,
  });

  const tasks = useQuery({
    queryKey: ['tasks', 'dashboard', isLead ? 'team' : 'mine'],
    queryFn: () => getTasks({ assignee: isLead ? undefined : user?.id, page_size: 50 }),
    staleTime: 30_000,
  });

  const attendanceToday = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => getTodayAttendance(),
    enabled: isAdmin || isLead,
  });

  const myDay = useQuery({
    queryKey: ['attendance', 'me', 'today'],
    queryFn: () => getMyAttendance(now.getMonth() + 1, now.getFullYear()),
    staleTime: 30_000,
  });

  const pendingLeaves = useQuery({
    queryKey: ['leaves', 'pending', 'dashboard'],
    queryFn: getPendingLeaves,
    enabled: isLead,
    staleTime: 60_000,
  });

  const weekStartISO = weekStartFor(now);
  const weekEndISO = toISODate(addDays(new Date(`${weekStartISO}T00:00:00`), 6));

  const outThisWeek = useQuery({
    queryKey: ['leaves', 'out-this-week', weekStartISO],
    queryFn: () => getTeamAvailability(weekStartISO, weekEndISO),
    enabled: isLead,
    staleTime: 60_000,
  });

  const approvedOutThisWeek = useMemo(
    () => (outThisWeek.data ?? []).filter((r) => r.status === 'approved'),
    [outThisWeek.data],
  );

  const finance = useQuery({
    queryKey: ['finance', 'overview', 'dashboard'],
    queryFn: () => getFinanceOverview('month'),
    enabled: isAdmin,
    staleTime: 120_000,
  });

  const recentDocuments = useQuery({
    queryKey: ['documents', 'recent'],
    queryFn: () => getDocuments({ page_size: 5 }),
    staleTime: 60_000,
  });

  const invalidateAfterCheck = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['attendance', 'me'] }),
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);

  const checkInMutation = useMutation({ mutationFn: checkIn, onSuccess: invalidateAfterCheck });
  const checkOutMutation = useMutation({ mutationFn: checkOut, onSuccess: invalidateAfterCheck });

  const todayRecord = myDay.data?.records.find((r) => r.date === todayISO);
  const checkedIn = Boolean(todayRecord?.check_in_time);
  const checkedOut = Boolean(todayRecord?.check_out_time);
  const dayState = !checkedIn ? 'not-in' : checkedOut ? 'complete' : 'working';
  const dayStatusDot = dayState === 'not-in' ? 'bg-amber-500' : dayState === 'working' ? 'bg-emerald-500' : 'bg-success';
  const dayStatusLabel = dayState === 'not-in' ? 'Not checked in' : dayState === 'working' ? 'Working' : 'Day complete';
  const dayTotalHours = formatDuration(todayRecord?.total_hours ?? null) || hoursBetween(
    todayRecord?.check_in_time ?? null,
    todayRecord?.check_out_time ?? null,
  );

  const allActiveProjects = useMemo(
    () => (projects.data?.items ?? []).filter((p) => !CLOSED_PROJECT_STATUSES.includes(p.status)),
    [projects.data],
  );

  const activeProjects = useMemo(
    () =>
      [...allActiveProjects]
        .sort((a, b) => Number(a.progress_pct) - Number(b.progress_pct))
        .slice(0, 5),
    [allActiveProjects],
  );

  const openProjectCount = allActiveProjects.length;

  const openTasks = useMemo(
    () => (tasks.data?.items ?? []).filter((t) => OPEN_TASK_STATUSES.includes(t.status)),
    [tasks.data],
  );

  const tasksDue = openTasks.filter((t) => t.due_date !== null && t.due_date <= todayISO).length;
  const overdueTasks = openTasks.filter((t) => t.due_date !== null && t.due_date < todayISO).length;
  const dueTodayTasks = openTasks.filter((t) => t.due_date === todayISO).length;
  const recentlyDone = (tasks.data?.items ?? []).filter(
    (t) => t.status === 'done' && completedWithinWeek(t.updated_at),
  ).length;

  const taskRows = useMemo(
    () =>
      [...openTasks]
        .sort((a, b) => {
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          return a.due_date.localeCompare(b.due_date);
        })
        .slice(0, 5),
    [openTasks],
  );

  const notCheckedIn = useMemo(
    () =>
      isAdmin || isLead
        ? (attendanceToday.data ?? []).filter((r) => !r.check_in_time && r.status !== 'on_leave').length
        : 0,
    [attendanceToday.data, isAdmin, isLead],
  );

  const pendingLeavesCount = isLead ? (pendingLeaves.data?.length ?? 0) : 0;

  const attendanceCounts = useMemo(() => {
    const counts: Partial<Record<keyof typeof ATTENDANCE_STATUS_META, number>> = {};
    for (const row of attendanceToday.data ?? []) {
      counts[row.status] = (counts[row.status] ?? 0) + 1;
    }
    return counts;
  }, [attendanceToday.data]);

  const recentDocs = useMemo(
    () =>
      [...(recentDocuments.data?.items ?? [])]
        .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
        .slice(0, 3),
    [recentDocuments.data],
  );

  const attentionItems = [
    { to: '/tasks', tone: 'bg-warning', text: 'Tasks due today or overdue', count: tasksDue, show: true },
    {
      to: '/leaves/approvals',
      tone: 'bg-warning',
      text: 'Leave requests awaiting approval',
      count: pendingLeavesCount,
      show: isLead,
    },
    {
      to: '/attendance/today',
      tone: 'bg-danger',
      text: 'Employees not checked in today',
      count: notCheckedIn,
      show: isAdmin || isLead,
    },
  ].filter((item) => item.show && item.count > 0);

  const attentionTotal = attentionItems.reduce((sum, item) => sum + item.count, 0);
  const attentionLoaded =
    tasks.isFetched &&
    (!isLead || pendingLeaves.isFetched) &&
    (!(isAdmin || isLead) || attendanceToday.isFetched);

  const revenueValue = finance.data ? formatINR(Number(finance.data.received)) : undefined;

  const metricCards = [
    {
      label: 'Total Employees',
      value: summary.data?.total_employees,
      icon: Users,
      pending: summary.isPending,
      failed: summary.isError,
      to: isAdmin ? '/employees' : undefined,
    },
    {
      label: 'Present Today',
      value: summary.data?.present_today,
      context: `of ${summary.data?.total_employees ?? '—'} employees`,
      icon: CheckCircle2,
      pending: summary.isPending,
      failed: summary.isError,
      to: isAdmin ? '/attendance/today' : '/attendance/my',
    },
    {
      label: 'Active Projects',
      value: openProjectCount,
      context: `of ${projects.data?.total ?? '—'} projects`,
      icon: FolderKanban,
      pending: projects.isPending,
      failed: projects.isError,
      to: '/projects',
    },
    isAdmin
      ? {
          label: 'Revenue This Month',
          value: revenueValue,
          context: 'received this month',
          icon: IndianRupee,
          pending: finance.isPending,
          failed: finance.isError,
          to: '/finance/overview',
        }
      : {
          label: 'My Tasks',
          value: openTasks.length,
          context: 'open tasks assigned to you',
          icon: ListTodo,
          pending: tasks.isPending,
          failed: tasks.isError,
          to: '/tasks',
        },
  ];

  const quickActions = isAdmin
    ? [
        { to: '/leaves/apply', label: 'Apply leave', icon: CalendarPlus },
        { to: '/projects', label: 'New project', icon: Plus },
        { to: '/finance/invoices', label: 'New invoice', icon: FilePlus2 },
      ]
    : isLead
      ? [
          { to: '/leaves/apply', label: 'Apply leave', icon: CalendarPlus },
          { to: '/projects', label: 'New project', icon: Plus },
          { to: '/tasks', label: 'My tasks', icon: ListTodo },
        ]
      : [
          { to: '/leaves/apply', label: 'Apply leave', icon: CalendarPlus },
          { to: '/tasks', label: 'My tasks', icon: ListTodo },
          { to: '/attendance/my', label: 'My attendance', icon: CalendarCheck },
        ];

  return (
    <div className="relative">
      <div className="arch-grid-paper pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 space-y-6">
        <section className="animate-rise relative overflow-hidden rounded-lg bg-navy shadow-card">
          <div className="arch-grid-light pointer-events-none absolute inset-0" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-48 h-64 w-64 rounded-full border border-white/5"
          />
          <OffsiteMark className="pointer-events-none absolute -left-6 -top-6 h-40 w-40 text-white/[0.04]" aria-hidden="true" />

          <div className="relative z-10 flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-3 h-px w-12 bg-orange" aria-hidden="true" />
              <h1 className="text-display font-semibold tracking-tight text-white">
                {greetingForHour(now.getHours())}, {firstName}
              </h1>
              <p className="mt-1.5 text-sm text-white/60">
                {now.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/80">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  {summary.data?.present_today ?? '—'} present today
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/80">
                  <FolderKanban className="h-3.5 w-3.5 text-orange" />
                  {projects.isPending ? '…' : openProjectCount} active projects
                </span>
              </div>
            </div>

            <div className="w-full max-w-sm">
              <div className="rounded-lg border border-white/10 bg-surface/95 p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Your day</p>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-graphite">
                    <span className={`h-2 w-2 rounded-full ${dayStatusDot}`} />
                    {dayStatusLabel}
                  </span>
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Current time</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    <p className="text-2xl font-semibold tracking-tight text-ink">
                      {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                    </p>
                  </div>
                </div>

                {dayState !== 'not-in' && (
                  <div className="mt-3 space-y-0.5 border-t border-border pt-2.5">
                    {dayState === 'working' && (
                      <p className="text-xs text-muted">
                        Checked in at {formatTime(todayRecord?.check_in_time ?? null)}
                      </p>
                    )}
                    {dayState === 'working' && (
                      <p className="text-xs font-medium text-emerald-700">
                        Working {workingDuration(todayRecord?.check_in_time, now)}
                      </p>
                    )}
                    {dayState === 'complete' && (
                      <p className="text-xs text-muted">
                        {formatTime(todayRecord?.check_in_time ?? null)} → {formatTime(todayRecord?.check_out_time ?? null)}
                      </p>
                    )}
                    {dayState === 'complete' && (
                      <p className="text-xs font-medium text-emerald-700">Worked {dayTotalHours}</p>
                    )}
                  </div>
                )}

                <div className="mt-4">
                  {dayState === 'not-in' ? (
                    <button
                      onClick={() => checkInMutation.mutate({ method: 'web' })}
                      disabled={checkInMutation.isPending}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-orange text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus:ring-2 focus:ring-orange/40 focus:ring-offset-2 focus:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkInMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Checking in…
                        </>
                      ) : (
                        <>
                          <LogIn className="h-4 w-4" />
                          Check In
                        </>
                      )}
                    </button>
                  ) : dayState === 'working' ? (
                    <button
                      onClick={() => checkOutMutation.mutate(undefined)}
                      disabled={checkOutMutation.isPending}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-navy text-sm font-medium text-white transition hover:bg-navyDark focus:outline-none focus:ring-2 focus:ring-navy/40 focus:ring-offset-2 focus:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {checkOutMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Checking out…
                        </>
                      ) : (
                        <>
                          <LogOut className="h-4 w-4" />
                          Check Out
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-successSoft text-sm font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      Day complete
                    </div>
                  )}
                </div>

                <Link
                  to="/attendance/my"
                  className="mt-3 flex items-center justify-center gap-1 text-xs font-medium text-primary transition hover:text-primary-dark"
                >
                  View my attendance
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <Link key={action.label} to={action.to} className={ghostActionClass}>
                    <action.icon className="h-3.5 w-3.5" />
                    {action.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metricCards.map((card, i) => (
            <div key={card.label} className="animate-rise" style={{ animationDelay: `${40 + i * 40}ms` }}>
              <MetricCard {...card} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <SectionCard
              title="Needs Attention"
              icon={AlertTriangle}
              delay="120ms"
              action={
                attentionTotal > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-warningSoft px-2 py-0.5 text-xs font-semibold text-warning">
                    {attentionTotal}
                  </span>
                ) : undefined
              }
            >
              {attentionItems.length > 0 ? (
                <div className="-mx-2 divide-y divide-border">
                  {attentionItems.map((item) => (
                    <AttentionLink key={item.to} {...item} />
                  ))}
                </div>
              ) : attentionLoaded ? (
                <div className="flex items-center gap-2.5 rounded-md bg-successSoft px-3 py-3 text-sm text-ink">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  All caught up. Nothing needs your attention.
                </div>
              ) : (
                <div className="space-y-3">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-2/3" />
                </div>
              )}
            </SectionCard>

            {isLead && (
              <SectionCard
                title="Who's Out This Week"
                icon={CalendarOff}
                delay="140ms"
                action={
                  <Link
                    to="/leaves/approvals"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary transition hover:text-primary-dark"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                {outThisWeek.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : outThisWeek.isError ? (
                  <p className="text-sm text-danger">Couldn't load team availability.</p>
                ) : approvedOutThisWeek.length ? (
                  <div className="-mx-2 divide-y divide-border">
                    {approvedOutThisWeek.slice(0, 5).map((r) => (
                      <Link
                        key={r.user_id}
                        to="/leaves/approvals"
                        className="group flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-surfaceWarm"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-warningSoft text-warning">
                          <Palmtree className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink transition group-hover:text-primary">
                            {r.user_name}
                          </span>
                          <span className="block truncate text-xs text-muted">
                            {leaveTypeLabel(r.leave_type)} · {formatDateRange(r.from_date, r.to_date)}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-md bg-successSoft px-3 py-3 text-sm text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    No one out this week.
                  </div>
                )}
              </SectionCard>
            )}

            <SectionCard
              title={isLead ? 'Tasks' : 'My Tasks'}
              icon={ListTodo}
              delay="160ms"
              action={
                <Link
                  to="/tasks"
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary transition hover:text-primary-dark"
                >
                  Open board
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {tasks.isFetched && !tasks.isError && (dueTodayTasks > 0 || overdueTasks > 0 || recentlyDone > 0) && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {dueTodayTasks > 0 && (
                    <span className="inline-flex items-center rounded-md bg-warningSoft px-2 py-0.5 text-xs font-medium text-warning">
                      {dueTodayTasks} due today
                    </span>
                  )}
                  {overdueTasks > 0 && (
                    <span className="inline-flex items-center rounded-md bg-dangerSoft px-2 py-0.5 text-xs font-medium text-danger">
                      {overdueTasks} overdue
                    </span>
                  )}
                  {recentlyDone > 0 && (
                    <span className="inline-flex items-center rounded-md bg-successSoft px-2 py-0.5 text-xs font-medium text-success">
                      {recentlyDone} done this week
                    </span>
                  )}
                </div>
              )}
              {tasks.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              ) : tasks.isError ? (
                <p className="text-sm text-danger">Couldn't load tasks.</p>
              ) : taskRows.length ? (
                <div className="-mx-2 divide-y divide-border">
                  {taskRows.map((t) => {
                    const due = dueLabel(t.due_date, todayISO);
                    return (
                      <Link
                        key={t.id}
                        to="/tasks"
                        className="group flex items-start gap-3 rounded-md px-2 py-2.5 transition hover:bg-surfaceWarm"
                      >
                        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${taskPriorityMeta(t.priority).dot}`} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink transition group-hover:text-primary">
                            {t.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted">
                            {t.project_name ?? 'No project'} ·{' '}
                            <span className={due.overdue ? 'font-medium text-danger' : ''}>{due.text}</span>
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${taskStatusMeta(t.status).badge}`}
                        >
                          {taskStatusMeta(t.status).label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-successSoft" />
                  <p className="text-sm font-medium text-ink">No open tasks</p>
                  <p className="max-w-52 text-xs text-muted">You're all set — nothing needs your attention.</p>
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Recent Activity"
              icon={Activity}
              delay="200ms"
              action={
                recentDocs.length ? (
                  <Link
                    to="/documents"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary transition hover:text-primary-dark"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : undefined
              }
            >
              {recentDocuments.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                </div>
              ) : recentDocs.length ? (
                <div className="-mx-2 divide-y divide-border">
                  {recentDocs.map((doc) => (
                    <Link
                      key={doc.id}
                      to="/documents"
                      className="group flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-surfaceWarm"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-infoSoft text-info">
                        <FileText className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink transition group-hover:text-primary">
                          {doc.name}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {relativeTime(doc.created_at)}
                          {doc.uploader_name ? ` · ${doc.uploader_name}` : ''}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border px-4 py-8 text-center">
                  <Inbox className="mx-auto h-8 w-8 text-muted" />
                  <p className="mt-2 text-sm font-medium text-ink">No recent activity yet</p>
                  <p className="mt-1 text-xs text-muted">
                    Uploaded documents and studio activity will appear here.
                  </p>
                </div>
              )}
            </SectionCard>
          </div>

          <div className="space-y-6 lg:col-span-2">
            {isAdmin && (
              <SectionCard
                title="Attendance Today"
                icon={CalendarCheck}
                delay="120ms"
                action={
                  <Link
                    to="/attendance/today"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary transition hover:text-primary-dark"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              >
                {attendanceToday.isPending ? (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : attendanceToday.isError ? (
                  <p className="text-sm text-danger">Couldn't load today's attendance.</p>
                ) : attendanceToday.data?.length ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {Object.entries(ATTENDANCE_STATUS_META).map(([status, meta]) => {
                      const count = attendanceCounts[status as keyof typeof ATTENDANCE_STATUS_META] ?? 0;
                      if (count === 0) return null;
                      return (
                        <div
                          key={status}
                          className="flex items-center justify-between gap-2 rounded-md bg-surfaceWarm px-3 py-2"
                        >
                          <span className="flex items-center gap-2 text-sm text-ink">
                            <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-ink">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted">No attendance marked yet today.</p>
                )}
              </SectionCard>
            )}

            <SectionCard
              title="Project Health"
              icon={FolderKanban}
              delay={isAdmin ? '160ms' : '120ms'}
              action={
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary transition hover:text-primary-dark"
                >
                  All projects
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {projects.isPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : projects.isError ? (
                <p className="text-sm text-danger">Couldn't load projects.</p>
              ) : activeProjects.length ? (
                <div className="-mx-2 divide-y divide-border">
                  {activeProjects.map((p) => {
                    const statusMeta = projectStatusMeta(p.status);
                    const progress = Math.min(Math.max(Number(p.progress_pct) || 0, 0), 100);
                    return (
                      <Link
                        key={p.id}
                        to={`/projects/${p.id}`}
                        className="group -mx-2 block rounded-md px-2 py-2.5 transition hover:bg-surfaceWarm"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate text-sm font-medium text-ink transition group-hover:text-primary">
                            {p.name}
                          </p>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/10">
                            <div
                              className="h-full rounded-full bg-orange transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs tabular-nums text-muted">{progress}%</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3 text-xs text-muted">
                          <span>
                            {p.hours_logged && Number(p.hours_logged) > 0
                              ? `${formatDuration(p.hours_logged)} logged`
                              : 'No hours logged'}
                          </span>
                          <span>{p.studio_fee ? formatINR(Number(p.studio_fee)) : ''}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                  <FolderKanban className="h-8 w-8 text-muted" />
                  <p className="text-sm font-medium text-ink">No active projects</p>
                  <Link
                    to="/projects"
                    className="text-sm font-medium text-primary transition hover:text-primary-dark"
                  >
                    Start one from the Projects page
                  </Link>
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      </div>
    </div>
  );
}
