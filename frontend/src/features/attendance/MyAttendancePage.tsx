import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { checkIn, checkOut, getHolidays, getMyAttendance } from '../../api/attendance';
import { useAuthStore } from '../../store/authStore';
import { ATTENDANCE_METHOD_LABELS, ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_OPTIONS } from '../../lib/constants';
import { formatDuration, formatMinutesDuration, formatTime, monthLabel, toISODate } from '../../lib/date';
import type { AttendanceRecord, AttendanceStatus } from '../../lib/types';
import { AttendanceTabs } from './components/AttendanceTabs';
import { MonthCalendar } from './components/MonthCalendar';

const primaryBtnClass =
  'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus:ring-2 focus:ring-orange/50 disabled:cursor-not-allowed disabled:opacity-60';
const checkOutBtnClass =
  'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-navy transition hover:bg-paper focus:outline-none focus:ring-2 focus:ring-white/50 disabled:cursor-not-allowed disabled:opacity-60';
const completeBtnClass =
  'inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-emerald-400/30 bg-emerald-500/15 px-4 text-sm font-medium text-emerald-300';
const smallBtnClass =
  'inline-flex h-9 items-center justify-center gap-1 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

const SUMMARY_ORDER: AttendanceStatus[] = ['present', 'late', 'half_day', 'work_from_home', 'absent', 'on_leave'];

function liveWorked(checkInISO: string | null | undefined, now: Date): string {
  if (!checkInISO) return '—';
  const started = new Date(checkInISO).getTime();
  if (Number.isNaN(started)) return '—';
  return formatMinutesDuration(Math.max(0, Math.floor((now.getTime() - started) / 60_000)));
}

function recordDetail(record: AttendanceRecord | undefined): string | null {
  if (!record) return null;
  const parts: string[] = [];
  if (record.check_in_method !== 'web') parts.push(ATTENDANCE_METHOD_LABELS[record.check_in_method] ?? record.check_in_method);
  if (record.check_in_location) parts.push(record.check_in_location);
  const text = parts.join(' · ');
  if (record.notes) return text ? `${text} — ${record.notes}` : record.notes;
  return text || null;
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

export default function MyAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [viewMonth, setViewMonth] = useState(() => new Date());
  const todayISO = toISODate(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(todayISO);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [showDetails, setShowDetails] = useState(false);
  const [checkInLocation, setCheckInLocation] = useState('');
  const [checkInNote, setCheckInNote] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!notice || notice.kind !== 'success') return;
    const id = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();

  const summary = useQuery({
    queryKey: ['attendance', 'me', year, month],
    queryFn: () => getMyAttendance(month + 1, year),
  });

  const todaySummary = useQuery({
    queryKey: ['attendance', 'me', 'today'],
    queryFn: () => getMyAttendance(now.getMonth() + 1, now.getFullYear()),
  });

  const holidays = useQuery({
    queryKey: ['attendance', 'holidays', year],
    queryFn: () => getHolidays(year),
  });

  const todayRecord = todaySummary.data?.records.find((r) => r.date === todayISO);

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['attendance', 'me'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);

  const checkInMutation = useMutation({
    mutationFn: () =>
      checkIn({
        method: 'web',
        location: checkInLocation.trim() || undefined,
        notes: checkInNote.trim() || undefined,
      }),
    onSuccess: (data) => {
      invalidate();
      setNotice({ kind: 'success', text: `Checked in successfully at ${formatTime(data.check_in_time)}.` });
    },
    onError: () => setNotice({ kind: 'error', text: "Couldn't record your check-in. Please try again." }),
  });
  const checkOutMutation = useMutation({
    mutationFn: checkOut,
    onSuccess: (data) => {
      invalidate();
      setNotice({ kind: 'success', text: `Checked out successfully at ${formatTime(data.check_out_time)}.` });
    },
    onError: () => setNotice({ kind: 'error', text: "Couldn't record your check-out. Please try again." }),
  });

  const checkedIn = Boolean(todayRecord?.check_in_time);
  const checkedOut = Boolean(todayRecord?.check_out_time);
  const isLate = todayRecord?.status === 'late';

  const pill = !checkedIn
    ? { label: 'Not checked in', text: 'text-white/70', dot: 'bg-white/40' }
    : isLate
      ? {
          label: `Late · ${todayRecord?.late_minutes ?? 0}m`,
          text: ATTENDANCE_STATUS_META.late.onDark,
          dot: ATTENDANCE_STATUS_META.late.dot,
        }
      : checkedOut
        ? {
            label: 'Day complete',
            text: ATTENDANCE_STATUS_META.present.onDark,
            dot: ATTENDANCE_STATUS_META.present.dot,
          }
        : {
            label: 'Checked in',
            text: ATTENDANCE_STATUS_META.present.onDark,
            dot: ATTENDANCE_STATUS_META.present.dot,
          };

  const worked = !todayRecord
    ? '—'
    : checkedOut
      ? formatDuration(todayRecord.total_hours) || '0m'
      : checkedIn
        ? liveWorked(todayRecord.check_in_time, now)
        : '—';

  const totals = summary.data?.totals ?? {};
  const summaryRows = SUMMARY_ORDER.map((status) => {
    const meta = ATTENDANCE_STATUS_META[status];
    return { status, meta, count: totals[status] ?? 0 };
  });

  const selectedRecord = summary.data?.records.find((r) => r.date === selectedDate);

  function shiftMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function goToToday() {
    const today = new Date();
    setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(todayISO);
  }

  const emptyMonth = summary.data && summary.data.records.length === 0;

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Attendance</h1>
          <p className="mt-1 text-sm text-muted">Track your daily attendance and monthly record.</p>
        </div>
        <AttendanceTabs role={user?.role} />
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <section className="overflow-hidden rounded-lg border border-navy/30 bg-navy text-white shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">Today</p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {now.toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium ${pill.text}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
                {pill.label}
              </span>
            </div>

            <div className="p-5">
              {!todayRecord ? (
                <div className="flex items-start gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white/80">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-orange-300" />
                  <span>You haven't checked in yet.</span>
                </div>
              ) : (
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-white/50">Check-in</dt>
                    <dd className="font-medium tabular-nums text-white">{formatTime(todayRecord.check_in_time)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-white/50">Check-out</dt>
                    <dd className="font-medium tabular-nums text-white">{formatTime(todayRecord.check_out_time)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-3">
                    <dt className="text-white/50">Worked</dt>
                    <dd className="font-semibold tabular-nums text-white">{worked}</dd>
                  </div>
                </dl>
              )}

              <div className="mt-4 space-y-3">
                {!checkedIn && (
                  <button
                    type="button"
                    onClick={() => setShowDetails((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-xs font-medium text-white/70 transition hover:text-white"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${showDetails ? 'rotate-180' : ''}`}
                    />
                    {showDetails ? 'Hide details' : 'Add location / note'}
                  </button>
                )}
                {!checkedIn && showDetails && (
                  <div className="space-y-2.5 rounded-md border border-white/10 bg-white/5 p-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-white/50">Location</span>
                      <input
                        value={checkInLocation}
                        onChange={(e) => setCheckInLocation(e.target.value)}
                        placeholder="e.g. Studio, Client site, Home"
                        className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-orange/60 focus:outline-none focus:ring-2 focus:ring-orange/30"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-white/50">Note</span>
                      <input
                        value={checkInNote}
                        onChange={(e) => setCheckInNote(e.target.value)}
                        placeholder="Optional note"
                        className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/40 focus:border-orange/60 focus:outline-none focus:ring-2 focus:ring-orange/30"
                      />
                    </label>
                  </div>
                )}
                {!checkedIn ? (
                  <button
                    onClick={() => checkInMutation.mutate()}
                    disabled={checkInMutation.isPending}
                    className={primaryBtnClass}
                  >
                    {checkInMutation.isPending ? (
                      <>
                        <Clock className="h-4 w-4 animate-spin" />
                        Checking in…
                      </>
                    ) : (
                      <>
                        <LogIn className="h-4 w-4" />
                        Check In
                      </>
                    )}
                  </button>
                ) : !checkedOut ? (
                  <button
                    onClick={() => checkOutMutation.mutate(undefined)}
                    disabled={checkOutMutation.isPending}
                    className={checkOutBtnClass}
                  >
                    {checkOutMutation.isPending ? (
                      <>
                        <Clock className="h-4 w-4 animate-spin" />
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
                  <div className={completeBtnClass}>
                    <CheckCircle2 className="h-4 w-4" />
                    Day complete
                  </div>
                )}
              </div>

              {notice && (
                <div
                  className={`mt-3 flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${
                    notice.kind === 'success'
                      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : 'border-red-400/30 bg-red-500/15 text-red-200'
                  }`}
                  role="status"
                >
                  {notice.kind === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  )}
                  <span>{notice.text}</span>
                  {notice.kind === 'error' && (
                    <button
                      onClick={() => setNotice(null)}
                      className="ml-auto shrink-0 text-xs font-medium underline-offset-2 hover:underline"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <p className="text-sm font-semibold text-ink">Month totals</p>
              <p className="text-xs font-medium text-muted">{monthLabel(year, month)}</p>
            </div>
            <div className="p-5">
              {summary.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : summary.isError ? (
                <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border px-4 py-6 text-center">
                  <p className="text-sm text-muted">Couldn't load month totals.</p>
                  <button onClick={() => summary.refetch()} className={secondaryBtnClass}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {summaryRows.map((row) => {
                    const Icon = row.meta.icon;
                    return (
                      <div
                        key={row.status}
                        className="flex items-center gap-3 rounded-md px-3 py-2 transition hover:bg-surfaceWarm"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${row.meta.cell}`}
                        >
                          <Icon className={`h-4 w-4 ${row.meta.iconColor}`} />
                        </span>
                        <span className="flex-1 text-sm text-ink">{row.meta.label}</span>
                        <span className="text-lg font-semibold tabular-nums text-ink">{row.count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-2">
          <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <h2 className="text-lg font-semibold tracking-tight text-ink">{monthLabel(year, month)}</h2>
              <div className="flex items-center gap-1.5">
                <button onClick={() => shiftMonth(-1)} className={smallBtnClass} aria-label="Previous month">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={goToToday} className={secondaryBtnClass}>
                  Today
                </button>
                <button onClick={() => shiftMonth(1)} className={smallBtnClass} aria-label="Next month">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-border px-5 py-3">
              {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                <span key={status} className="flex items-center gap-1.5 text-xs text-muted">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${ATTENDANCE_STATUS_META[status].dot}`} />
                  {ATTENDANCE_STATUS_META[status].label}
                </span>
              ))}
            </div>

            <div className="p-3">
              {summary.isPending ? (
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full" />
                  ))}
                </div>
              ) : summary.isError ? (
                <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border px-4 py-10 text-center">
                  <AlertCircle className="h-6 w-6 text-danger" />
                  <p className="text-sm font-medium text-ink">Couldn't load attendance history.</p>
                  <button onClick={() => summary.refetch()} className={secondaryBtnClass}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  {emptyMonth && (
                    <div className="mb-3 rounded-md border border-dashed border-border px-4 py-3 text-center">
                      <p className="text-sm font-medium text-ink">No attendance records yet.</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Your attendance history will appear here after your first check-in.
                      </p>
                    </div>
                  )}
                  <MonthCalendar
                    year={year}
                    month={month}
                    records={summary.data?.records ?? []}
                    holidays={holidays.data ?? []}
                    selectedDate={selectedDate}
                    onSelectDay={setSelectedDate}
                  />
                  {selectedRecord && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-paper px-3 py-2.5 text-sm">
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <span
                          className={`h-2 w-2 rounded-full ${ATTENDANCE_STATUS_META[selectedRecord.status].dot}`}
                        />
                        {new Date(`${selectedRecord.date}T00:00:00`).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                        {' · '}
                        {ATTENDANCE_STATUS_META[selectedRecord.status].label}
                      </span>
                      <div className="text-right">
                        <p className="tabular-nums text-muted">
                          {formatTime(selectedRecord.check_in_time)} – {formatTime(selectedRecord.check_out_time)} ·{' '}
                          {formatDuration(selectedRecord.total_hours) || '0m'}
                        </p>
                        {recordDetail(selectedRecord) && (
                          <p className="mt-0.5 text-xs text-muted">{recordDetail(selectedRecord)}</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
