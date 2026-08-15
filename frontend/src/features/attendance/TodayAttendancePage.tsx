import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { downloadReportCsv, getDateAttendance, listUsers } from '../../api/attendance';
import { ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_OPTIONS } from '../../lib/constants';
import { formatDuration, formatTime, toISODate } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';
import { StatusBadge } from './components/StatusBadge';

const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const secondaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

export default function TodayAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [status, setStatus] = useState<string>('');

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

  const rows = useQuery({
    queryKey: ['attendance', 'date', date, departmentId, status],
    queryFn: () => getDateAttendance(date, departmentId === '' ? null : departmentId, status || null),
  });

  const counts = rows.data
    ? ATTENDANCE_STATUS_OPTIONS.map((s) => ({
        status: s,
        meta: ATTENDANCE_STATUS_META[s],
        count: rows.data.filter((r) => r.status === s).length,
      }))
    : [];

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Attendance</h1>
          <p className="mt-1 text-sm text-muted">See who checked in across the studio.</p>
        </div>
        <AttendanceTabs role={user?.role} />
      </header>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </label>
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
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={inputClass}
          >
            <option value="">All statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {ATTENDANCE_STATUS_META[s].label}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => downloadReportCsv(date, date, departmentId === '' ? null : departmentId)}
          className={secondaryBtnClass}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {rows.data && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink">
            {rows.data.length} {rows.data.length === 1 ? 'Employee' : 'Employees'}
          </span>
          {counts.map(({ status: s, meta, count }) => (
            <span
              key={s}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${meta.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
              <span className="font-semibold tabular-nums">{count}</span>
            </span>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-paper/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Check-in</th>
              <th className="px-4 py-3">Check-out</th>
              <th className="px-4 py-3 text-right">Late</th>
              <th className="px-4 py-3 text-right">Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.isPending ? (
              <tr>
                <td colSpan={7} className="px-4 py-8">
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-5 w-full" />
                    ))}
                  </div>
                </td>
              </tr>
            ) : rows.isError ? (
              <tr>
                <td colSpan={7} className="px-4 py-12">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <AlertCircle className="h-6 w-6 text-danger" />
                    <p className="text-sm font-medium text-ink">Couldn't load attendance for this day.</p>
                    <button onClick={() => rows.refetch()} className={secondaryBtnClass}>
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                </td>
              </tr>
            ) : rows.data?.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-ink">No attendance records for this day.</p>
                  <p className="mt-0.5 text-xs text-muted">Try a different date or clear the filters.</p>
                </td>
              </tr>
            ) : (
              rows.data?.map((row) => (
                <tr key={row.id} className="transition hover:bg-surfaceWarm">
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{row.user_name}</p>
                    <p className="text-xs text-muted">{row.employee_id ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">{row.department ?? '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted">{formatTime(row.check_in_time)}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">{formatTime(row.check_out_time)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted">
                    {row.late_minutes ? `${row.late_minutes}m` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink">
                    {formatDuration(row.total_hours) || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
