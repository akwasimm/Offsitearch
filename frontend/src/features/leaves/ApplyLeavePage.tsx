import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { applyLeave, getLeaveBalances } from '../../api/leave';
import { leaveTypeLabel, LEAVE_TYPE_OPTIONS } from '../../lib/constants';
import { toISODate } from '../../lib/date';
import type { LeaveType } from '../../lib/types';
import { LeaveTabs } from './components/LeaveTabs';

export default function ApplyLeavePage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const today = toISODate(new Date());

  const [leaveType, setLeaveType] = useState<LeaveType>('casual');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [halfDayFirst, setHalfDayFirst] = useState(false);
  const [halfDaySecond, setHalfDaySecond] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const year = new Date(fromDate).getFullYear();
  const balances = useQuery({
    queryKey: ['leaves', 'balance', year],
    queryFn: () => getLeaveBalances(year),
  });
  const currentBalance = balances.data?.find((b) => b.leave_type === leaveType);

  const mutation = useMutation({
    mutationFn: applyLeave,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      navigate('/leaves/my');
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      setError(err.response?.data?.detail ?? 'Failed to apply for leave');
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (toDate < fromDate) {
      setError('To date must be on or after from date');
      return;
    }
    mutation.mutate({
      leave_type: leaveType,
      from_date: fromDate,
      to_date: toDate,
      half_day_first: halfDayFirst,
      half_day_second: halfDaySecond,
      reason: reason || undefined,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Apply for Leave</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Working days are auto-calculated; weekends and holidays are excluded.
          </p>
        </div>
        <LeaveTabs role={user?.role} />
      </div>

      <div className="max-w-2xl rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
        {currentBalance && (
          <div className="mb-5 rounded-lg bg-primary/5 px-4 py-3 text-sm">
            <span className="text-text-secondary">Available {leaveTypeLabel(leaveType)}:</span>{' '}
            <span className="font-semibold text-text">{currentBalance.remaining}</span>
            <span className="text-text-secondary"> of {currentBalance.allocated} days</span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-text-secondary">Leave type</span>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveType)}
              className="w-full rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
            >
              {LEAVE_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {leaveTypeLabel(type)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-text-secondary">From</span>
              <input
                type="date"
                value={fromDate}
                min={today}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-text-secondary">To</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={halfDayFirst}
                onChange={(e) => setHalfDayFirst(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary"
              />
              Half day (start)
            </label>
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={halfDaySecond}
                onChange={(e) => setHalfDaySecond(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary"
              />
              Half day (end)
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-text-secondary">Reason</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Why do you need this leave?"
              className="w-full rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
            />
          </label>

          {error && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
          >
            <CalendarPlus className="h-4 w-4" />
            {mutation.isPending ? 'Submitting…' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
