import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { getHolidays, getReportRows, listUsers } from '../../api/attendance';
import { ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_OPTIONS } from '../../lib/constants';
import { buildMonthGrid, monthLabel, toISODate, WEEKDAYS } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';

const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const smallBtnClass =
  'inline-flex h-10 items-center justify-center gap-1 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const secondaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

const MAX_STATUS_ROWS = 3;

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

export default function AttendanceCalendarPage() {
  const user = useAuthStore((s) => s.user);
  const now = new Date();
  const [viewMonth, setViewMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [departmentId, setDepartmentId] = useState<number | ''>('');

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const from = toISODate(new Date(year, month, 1));
  const to = toISODate(new Date(year, month + 1, 0));

  const users = useQuery({ queryKey: ['users', 'all'], queryFn: () => listUsers() });
  const departments = users.data
    ? Array.from(
        new Map(
          users.data
            .filter((u) => u.department_id != null)
            .map((u) => [u.department_id as number, u.department ?? '']),
        ).entries(),
      )
    : [];

  const report = useQuery({
    queryKey: ['attendance', 'report', from, to, departmentId],
    queryFn: () => getReportRows(from, to, departmentId === '' ? null : departmentId),
  });

  const holidays = useQuery({
    queryKey: ['attendance', 'holidays', year],
    queryFn: () => getHolidays(year),
  });
  const holidaysByDate = new Map((holidays.data ?? []).map((h) => [h.date, h]));

  const countsByDate = new Map<string, Map<string, number>>();
  for (const row of report.data ?? []) {
    if (!countsByDate.has(row.date)) countsByDate.set(row.date, new Map());
    const day = countsByDate.get(row.date)!;
    day.set(row.status, (day.get(row.status) ?? 0) + 1);
  }

  const cells = buildMonthGrid(year, month);
  const todayISO = toISODate(new Date());

  function shiftMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function goToToday() {
    const today = new Date();
    setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Attendance</h1>
          <p className="mt-1 text-sm text-muted">Day-wise headcount across the studio.</p>
        </div>
        <AttendanceTabs role={user?.role} />
      </header>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <button onClick={() => shiftMonth(-1)} className={smallBtnClass} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={goToToday} className={secondaryBtnClass}>
            Today
          </button>
          <button onClick={() => shiftMonth(1)} className={smallBtnClass} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </button>
          <p className="self-center pl-1 text-lg font-semibold tracking-tight text-ink">
            {monthLabel(year, month)}
          </p>
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Department</span>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))}
            className={inputClass}
          >
            <option value="">All departments</option>
            {departments.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {ATTENDANCE_STATUS_OPTIONS.map((s) => (
          <span
            key={s}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink"
          >
            <span className={`h-2 w-2 rounded-full ${ATTENDANCE_STATUS_META[s].dot}`} />
            {ATTENDANCE_STATUS_META[s].label}
          </span>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        {report.isPending ? (
          <div className="p-3">
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 14 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </div>
        ) : report.isError ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
            <AlertCircle className="h-6 w-6 text-danger" />
            <p className="text-sm font-medium text-ink">Couldn't load attendance summary.</p>
            <button onClick={() => report.refetch()} className={secondaryBtnClass}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                <div className="grid grid-cols-7 border-b border-border">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
              {cells.map(({ date, inMonth }, index) => {
                const iso = toISODate(date);
                const dayCounts = countsByDate.get(iso);
                const holiday = holidaysByDate.get(iso);
                const isToday = iso === todayISO;
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                const statusRows = dayCounts
                  ? Array.from(dayCounts.entries())
                      .sort((a, b) => a[0].localeCompare(b[0]))
                      .map(([status, count]) => ({
                        meta: ATTENDANCE_STATUS_META[status as keyof typeof ATTENDANCE_STATUS_META],
                        count,
                      }))
                  : [];
                const visibleRows = statusRows.slice(0, MAX_STATUS_ROWS);
                const more = statusRows.length - visibleRows.length;

                const cellClass = [
                  'relative min-h-[5.25rem] border-r border-b border-border p-1.5',
                  index % 7 === 6 ? 'border-r-0' : '',
                  index >= 35 ? 'border-b-0' : '',
                  !inMonth
                    ? 'bg-paper/40'
                    : isWeekend
                      ? 'bg-surfaceWarm/40'
                      : 'bg-surface',
                  isToday ? 'bg-warningSoft/40' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <div key={index} className={cellClass}>
                    {isToday && (
                      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 rounded-t bg-orange" />
                    )}
                    <div className="flex items-start justify-between gap-1">
                      <span
                        className={`inline-flex h-6 items-center justify-center text-xs font-medium ${
                          isToday ? 'font-bold text-ink' : !inMonth ? 'text-muted/40' : isWeekend ? 'text-muted/70' : 'text-ink'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      {isToday && (
                        <span className="rounded-sm bg-orange/15 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-orange">
                          Today
                        </span>
                      )}
                    </div>
                    {holiday && inMonth && (
                      <p
                        className="mt-1 truncate rounded-sm bg-surfaceWarm px-1 py-px text-[10px] font-medium text-muted"
                        title={holiday.name}
                      >
                        {holiday.name}
                      </p>
                    )}
                    {inMonth &&
                      visibleRows.map(({ meta, count }) => (
                        <div
                          key={meta.label}
                          className="mt-1 flex items-center justify-between gap-1 rounded bg-surfaceWarm px-1.5 py-0.5 text-[10px]"
                          title={meta.label}
                        >
                          <span className="flex min-w-0 items-center gap-1 font-medium text-muted">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                            <span className="truncate">{meta.short}</span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums text-ink">{count}</span>
                        </div>
                      ))}
                    {more > 0 && (
                      <p className="mt-1 text-[10px] font-semibold text-muted">+{more} more</p>
                    )}
                  </div>
                );
              })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
