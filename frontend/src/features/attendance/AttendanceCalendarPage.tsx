import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { getReportRows, listUsers } from '../../api/attendance';
import { ATTENDANCE_STATUS_META } from '../../lib/constants';
import { buildMonthGrid, monthLabel, toISODate, WEEKDAYS } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Attendance Calendar</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Day-wise headcount across the studio for {monthLabel(year, month)}.
          </p>
        </div>
        <AttendanceTabs role={user?.role} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-3">
          <div className="flex gap-1">
            <button
              onClick={() => shiftMonth(-1)}
              className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
            >
              ←
            </button>
            <button
              onClick={() => shiftMonth(1)}
              className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
            >
              →
            </button>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-text-secondary">Department</span>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))}
              className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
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
      </div>

      {report.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-card shadow-sm">
          <div className="grid grid-cols-7 border-b border-gray-200">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-text-secondary"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map(({ date, inMonth }, index) => {
              const iso = toISODate(date);
              const dayCounts = countsByDate.get(iso);
              const isToday = iso === todayISO;
              return (
                <div
                  key={index}
                  className={`min-h-[5rem] border-b border-r border-gray-100 p-2 ${
                    !inMonth ? 'bg-gray-50/50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium ${
                        isToday
                          ? 'flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white'
                          : inMonth
                            ? 'text-text'
                            : 'text-text-secondary/50'
                      }`}
                    >
                      {date.getDate()}
                    </span>
                  </div>
                  {dayCounts && (
                    <div className="mt-1.5 space-y-1">
                      {Array.from(dayCounts.entries())
                        .sort((a, b) => a[0].localeCompare(b[0]))
                        .map(([status, count]) => {
                          const meta = ATTENDANCE_STATUS_META[status as keyof typeof ATTENDANCE_STATUS_META];
                          return (
                            <div
                              key={status}
                              className="flex items-center justify-between rounded bg-gray-50 px-1.5 py-0.5 text-[10px]"
                              title={meta.label}
                            >
                              <span className="flex items-center gap-1 font-medium text-text-secondary">
                                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                                {meta.label.slice(0, 2)}
                              </span>
                              <span className="font-semibold text-text">{count}</span>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
