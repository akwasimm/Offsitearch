import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, XCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cancelLeave, getLeaveBalances, getMyLeaves } from '../../api/leave';
import { leaveTypeLabel, LEAVE_TYPE_OPTIONS } from '../../lib/constants';
import { toISODate } from '../../lib/date';
import { LeaveTabs } from './components/LeaveTabs';
import { LeaveStatusBadge } from './components/LeaveStatusBadge';
import type { LeaveRecord } from '../../lib/types';

export default function MyLeavesPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const year = new Date().getFullYear();

  const balances = useQuery({
    queryKey: ['leaves', 'balance', year],
    queryFn: () => getLeaveBalances(year),
  });

  const history = useQuery({
    queryKey: ['leaves', 'mine'],
    queryFn: getMyLeaves,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelLeave,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['leaves', 'mine'] }),
        queryClient.invalidateQueries({ queryKey: ['leaves', 'balance'] }),
      ]),
  });

  const today = toISODate(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Leave</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Your annual balances and leave history.
          </p>
        </div>
        <LeaveTabs role={user?.role} />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {balances.isPending ? (
          <Loader2 className="h-5 w-5 animate-spin text-text-secondary" />
        ) : (
          LEAVE_TYPE_OPTIONS.map((type) => {
            const row = balances.data?.find((b) => b.leave_type === type);
            if (!row) return null;
            const pct = Number(row.allocated) > 0 ? Math.round((Number(row.used) / Number(row.allocated)) * 100) : 0;
            return (
              <div key={type} className="rounded-xl border border-gray-200 bg-card p-4 shadow-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                  {leaveTypeLabel(type)}
                </p>
                <p className="mt-2 text-2xl font-bold text-text">
                  {row.remaining}
                  <span className="text-sm font-normal text-text-secondary"> / {row.allocated}</span>
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${
                      Number(row.remaining) > 0 ? 'bg-emerald-500' : 'bg-red-400'
                    }`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">From</th>
              <th className="px-4 py-3 font-semibold">To</th>
              <th className="px-4 py-3 font-semibold">Days</th>
              <th className="px-4 py-3 font-semibold">Reason</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {history.isPending ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-text-secondary" />
                </td>
              </tr>
            ) : history.data?.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-secondary">
                  No leave requests yet.
                </td>
              </tr>
            ) : (
              history.data?.map((leave: LeaveRecord) => (
                <tr key={leave.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-text">
                    {leaveTypeLabel(leave.leave_type)}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{leave.from_date}</td>
                  <td className="px-4 py-3 text-text-secondary">{leave.to_date}</td>
                  <td className="px-4 py-3 text-text-secondary">{leave.total_days}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-text-secondary">
                    {leave.reason ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <LeaveStatusBadge status={leave.status} />
                    {leave.status === 'rejected' && leave.rejection_reason && (
                      <p className="mt-1 max-w-xs truncate text-xs text-red-600">
                        {leave.rejection_reason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {leave.status === 'pending' && leave.from_date >= today && (
                      <button
                        onClick={() => cancelMutation.mutate(leave.id)}
                        disabled={cancelMutation.isPending}
                        title="Cancel request"
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs font-medium text-text-secondary transition hover:bg-red-50 hover:text-red-600"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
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
