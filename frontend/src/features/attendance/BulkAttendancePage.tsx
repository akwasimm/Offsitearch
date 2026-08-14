import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { bulkMark, listUsers } from '../../api/attendance';
import { ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_OPTIONS } from '../../lib/constants';
import { toISODate } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';

export default function BulkAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [statuses, setStatuses] = useState<Record<number, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const users = useQuery({
    queryKey: ['users', 'all'],
    queryFn: () => listUsers(),
  });

  const departments = users.data
    ? Array.from(
        new Map(
          users.data
            .filter((u) => u.department_id != null)
            .map((u) => [u.department_id as number, u.department ?? '']),
        ).entries(),
      )
    : [];

  const departmentUsers = (users.data ?? []).filter(
    (u) => departmentId === '' || u.department_id === departmentId,
  );

  const mutation = useMutation({
    mutationFn: () =>
      bulkMark(
        date,
        departmentUsers.map((u) => ({ user_id: u.id, status: statuses[u.id] ?? 'present' })),
      ),
    onSuccess: () => {
      setMessage(`Attendance saved for ${departmentUsers.length} employee(s) on ${date}.`);
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
  });

  const statusMeta = (s: string) =>
    ATTENDANCE_STATUS_META[s as keyof typeof ATTENDANCE_STATUS_META];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Bulk Attendance</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Mark attendance for a whole department on a single day.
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
        <button
          onClick={() => setStatuses(Object.fromEntries(departmentUsers.map((u) => [u.id, 'present'])))}
          className="rounded-lg border border-gray-200 bg-card px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
        >
          Set all present
        </button>
        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending || departmentUsers.length === 0}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
        >
          {mutation.isPending ? 'Saving…' : `Save (${departmentUsers.length})`}
        </button>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.isPending ? (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-text-secondary">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : departmentUsers.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-text-secondary">
                  No employees found for the selected department.
                </td>
              </tr>
            ) : (
              departmentUsers.map((u) => (
                <tr key={u.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-text">{u.name}</p>
                    <p className="text-xs text-text-secondary">{u.employee_id ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{u.department ?? '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={statuses[u.id] ?? 'present'}
                      onChange={(e) =>
                        setStatuses((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 text-sm text-text focus:border-primary focus:outline-none"
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {statusMeta(s).label}
                        </option>
                      ))}
                    </select>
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
