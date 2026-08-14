import { useQuery } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import {
  downloadReportCsv,
  getDateAttendance,
  listUsers,
} from '../../api/attendance';
import { ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_OPTIONS } from '../../lib/constants';
import { formatTime, toISODate } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';
import { StatusBadge } from './components/StatusBadge';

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
    queryFn: () =>
      getDateAttendance(date, departmentId === '' ? null : departmentId, status || null),
  });

  const statusMeta = (s: string) =>
    ATTENDANCE_STATUS_META[s as keyof typeof ATTENDANCE_STATUS_META];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Attendance — Today</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Who checked in today across the studio.
          </p>
        </div>
        <AttendanceTabs role={user?.role} />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-text-secondary">Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
          />
        </label>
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
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-text-secondary">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="">All statuses</option>
            {ATTENDANCE_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {statusMeta(s).label}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => downloadReportCsv(date, date, departmentId === '' ? null : departmentId)}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-card px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Check-in</th>
              <th className="px-4 py-3 font-semibold">Check-out</th>
              <th className="px-4 py-3 font-semibold">Late</th>
              <th className="px-4 py-3 font-semibold">Hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.isPending ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-secondary">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : rows.data?.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-secondary">
                  No attendance records for this day.
                </td>
              </tr>
            ) : (
              rows.data?.map((row) => (
                <tr key={row.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-text">{row.user_name}</p>
                    <p className="text-xs text-text-secondary">{row.employee_id ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{row.department ?? '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{formatTime(row.check_in_time)}</td>
                  <td className="px-4 py-3 text-text-secondary">{formatTime(row.check_out_time)}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {row.late_minutes ? `${row.late_minutes}m` : '—'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{row.total_hours ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
