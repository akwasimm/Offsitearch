import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarCheck, Clock, LogIn, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { checkIn, checkOut, getHolidays, getMyAttendance } from '../../api/attendance';
import { ATTENDANCE_STATUS_META } from '../../lib/constants';
import { formatTime, monthLabel, toISODate } from '../../lib/date';
import { AttendanceTabs } from './components/AttendanceTabs';
import { MonthCalendar } from './components/MonthCalendar';

export default function MyAttendancePage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const now = new Date();
  const [viewMonth, setViewMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const todayISO = toISODate(now);

  const summary = useQuery({
    queryKey: ['attendance', 'me', year, month],
    queryFn: () => getMyAttendance(month + 1, year),
  });

  const todaySummary = useQuery({
    queryKey: ['attendance', 'me', now.getFullYear(), now.getMonth()],
    queryFn: () => getMyAttendance(now.getMonth() + 1, now.getFullYear()),
  });

  const holidays = useQuery({
    queryKey: ['attendance', 'holidays', now.getFullYear()],
    queryFn: () => getHolidays(now.getFullYear()),
  });

  const todayRecord = todaySummary.data?.records.find((r) => r.date === todayISO);

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['attendance', 'me'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);

  const checkInMutation = useMutation({ mutationFn: checkIn, onSuccess: invalidate });
  const checkOutMutation = useMutation({ mutationFn: checkOut, onSuccess: invalidate });

  const totals = summary.data?.totals ?? {};

  function shiftMonth(delta: number) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  const checkedIn = Boolean(todayRecord?.check_in_time);
  const checkedOut = Boolean(todayRecord?.check_out_time);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Attendance</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Check in and out, review your monthly record.
          </p>
        </div>
        <AttendanceTabs role={user?.role} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
                Today
              </h2>
            </div>

            <div className="mt-4">
              {!todayRecord ? (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>You haven't checked in yet today.</span>
                </div>
              ) : (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-text-secondary">Check-in</dt>
                    <dd className="font-medium text-text">{formatTime(todayRecord.check_in_time)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-text-secondary">Check-out</dt>
                    <dd className="font-medium text-text">{formatTime(todayRecord.check_out_time)}</dd>
                  </div>
                  {todayRecord.check_out_time && (
                    <div className="flex justify-between">
                      <dt className="text-text-secondary">Hours</dt>
                      <dd className="font-medium text-text">{todayRecord.total_hours ?? '—'} h</dd>
                    </div>
                  )}
                </dl>
              )}
            </div>

            <div className="mt-4">
              {!checkedIn ? (
                <button
                  onClick={() => checkInMutation.mutate({ method: 'web' })}
                  disabled={checkInMutation.isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50"
                >
                  <LogIn className="h-4 w-4" />
                  {checkInMutation.isPending ? 'Checking in…' : 'Check In'}
                </button>
              ) : !checkedOut ? (
                <button
                  onClick={() => checkOutMutation.mutate(undefined)}
                  disabled={checkOutMutation.isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" />
                  {checkOutMutation.isPending ? 'Checking out…' : 'Check Out'}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700">
                  <Clock className="h-4 w-4" />
                  Day complete
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
              Month totals
            </h2>
            <div className="mt-4 space-y-2">
              {Object.entries(ATTENDANCE_STATUS_META).map(([key, meta]) => {
                const count = totals[key] ?? 0;
                return (
                  <div key={key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-text-secondary">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <span className="font-semibold text-text">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-text">{monthLabel(year, month)}</h2>
            <div className="flex gap-1">
              <button
                onClick={() => shiftMonth(-1)}
                className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
              >
                ←
              </button>
              <button
                onClick={() => shiftMonth(1)}
                className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
              >
                →
              </button>
            </div>
          </div>
          <MonthCalendar
            year={year}
            month={month}
            records={summary.data?.records ?? []}
            holidays={holidays.data ?? []}
          />
        </div>
      </div>
    </div>
  );
}
