import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import {
  approveLeave,
  getPendingLeaves,
  getTeamAvailability,
  rejectLeave,
} from '../../api/leave';
import { leaveTypeLabel } from '../../lib/constants';
import { LeaveTabs } from './components/LeaveTabs';

function daysBetween(from: string, to: string): string {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  const days = Math.round((b - a) / 86400000);
  return days >= 0 ? String(days) : '';
}

export default function LeaveApprovalsPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const pending = useQuery({
    queryKey: ['leaves', 'pending'],
    queryFn: getPendingLeaves,
  });

  const availability = useQuery({
    queryKey: ['leaves', 'team-availability'],
    queryFn: () => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      const to = new Date(now.getFullYear(), now.getMonth() + 2, 0);
      return getTeamAvailability(
        `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(
          from.getDate(),
        ).padStart(2, '0')}`,
        `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, '0')}-${String(
          to.getDate(),
        ).padStart(2, '0')}`,
      );
    },
  });

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['leaves', 'pending'] }),
      queryClient.invalidateQueries({ queryKey: ['leaves', 'team-availability'] }),
      queryClient.invalidateQueries({ queryKey: ['leaves', 'balance'] }),
      queryClient.invalidateQueries({ queryKey: ['attendance'] }),
    ]);

  const approveMutation = useMutation({ mutationFn: approveLeave, onSuccess: invalidate });
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => rejectLeave(id, reason),
    onSuccess: invalidate,
  });

  function confirmReject(id: number) {
    if (!rejectReason.trim()) {
      setRejectError('A reason is required to reject a leave.');
      return;
    }
    setRejectError(null);
    rejectMutation.mutate({ id, reason: rejectReason.trim() });
    setRejectingId(null);
    setRejectReason('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Leave Approvals</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Approve or reject pending leave requests.
          </p>
        </div>
        <LeaveTabs role={user?.role} />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Dates</th>
              <th className="px-4 py-3 font-semibold">Days</th>
              <th className="px-4 py-3 font-semibold">Reason</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pending.isPending ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-text-secondary" />
                </td>
              </tr>
            ) : pending.data?.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-secondary">
                  No pending leave requests. All caught up!
                </td>
              </tr>
            ) : (
              pending.data?.map((leave) => (
                <tr key={leave.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-text">{leave.user_name}</p>
                    <p className="text-xs text-text-secondary">{leave.employee_id ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{leave.department ?? '—'}</td>
                  <td className="px-4 py-3 text-text">{leaveTypeLabel(leave.leave_type)}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {leave.from_date} → {leave.to_date}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{leave.total_days}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-text-secondary">
                    {leave.reason ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    {rejectingId === leave.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          autoFocus
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason"
                          className="w-36 rounded-lg border border-gray-200 px-2 py-1 text-xs focus:border-primary focus:outline-none"
                        />
                        <button
                          onClick={() => confirmReject(leave.id)}
                          className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason('');
                            setRejectError(null);
                          }}
                          className="text-xs text-text-secondary hover:text-text"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => approveMutation.mutate(leave.id)}
                          disabled={approveMutation.isPending}
                          title="Approve"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          onClick={() => setRejectingId(leave.id)}
                          title="Reject"
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-text-secondary transition hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {rejectError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{rejectError}</div>
      )}

      <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
        <h2 className="text-base font-semibold text-text">Team availability</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Who is out on leave in the current quarter.
        </p>
        <div className="mt-4 space-y-2">
          {availability.isPending ? (
            <Loader2 className="h-5 w-5 animate-spin text-text-secondary" />
          ) : availability.data?.length === 0 ? (
            <p className="text-sm text-text-secondary">No leaves in this period.</p>
          ) : (
            availability.data?.map((row, index) => (
              <div
                key={index}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-text">{row.user_name}</span>
                <span className="text-text-secondary">{leaveTypeLabel(row.leave_type)}</span>
                <span className="text-text-secondary">
                  {row.from_date} → {row.to_date} ({daysBetween(row.from_date, row.to_date)}d)
                </span>
                <span
                  className={`text-xs font-medium ${
                    row.status === 'approved' ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {row.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
