import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, Loader2, Play, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { downloadPayslip, getPayroll, processPayroll } from '../../api/finance';
import { formatINR, payrollStatusMeta } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import { FinanceTabs } from './components/FinanceTabs';

function errDetail(err: unknown): string | null {
  return (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? null;
}

export default function PayrollPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [key, setKey] = useState(() => {
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  });
  const [confirmProcess, setConfirmProcess] = useState(false);

  const payroll = useQuery({
    queryKey: ['payroll', key.year, key.month],
    queryFn: () => getPayroll(key.month, key.year),
  });

  const process = useMutation({
    mutationFn: () => processPayroll(key.month, key.year),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll', key.year, key.month] });
      setConfirmProcess(false);
    },
  });

  function shift(delta: number) {
    setKey((prev) => {
      const total = prev.year * 12 + (prev.month - 1) + delta;
      return { year: Math.floor(total / 12), month: (total % 12) + 1 };
    });
  }

  const run = payroll.data;
  const meta = payrollStatusMeta(run?.status ?? 'draft');
  const totalPay = useMemo(
    () => (run?.entries ?? []).reduce((sum, e) => sum + Number(e.net_pay), 0),
    [run],
  );
  const totalDays = useMemo(
    () => (run?.entries ?? []).reduce((sum, e) => sum + e.working_days, 0),
    [run],
  );

  const monthName = new Date(key.year, key.month - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Payroll</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Review monthly salary computation and generate payslips.
          </p>
        </div>        <div className="flex items-center gap-2">
          <button
            onClick={() => shift(-1)}
            className="rounded-lg border border-gray-200 bg-card p-2 text-text-secondary transition hover:bg-gray-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="rounded-lg border border-gray-200 bg-card px-4 py-2 text-sm font-semibold text-text">
            {monthName}
          </span>
          <button
            onClick={() => shift(1)}
            className="rounded-lg border border-gray-200 bg-card p-2 text-text-secondary transition hover:bg-gray-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <FinanceTabs role={user?.role} />

      {payroll.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <SummaryCard label="Status" value={meta.label} badge={meta.badge} />
            <SummaryCard label="Net payout" value={formatINR(totalPay)} />
            <SummaryCard label="Total working days" value={String(totalDays)} />
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <p className="text-sm font-semibold text-text">
                {run?.is_preview ? 'Preview' : 'Processed run'}
              </p>
              {run && !run.is_preview && run.processed_at && (
                <p className="text-xs text-text-secondary">
                  Processed on {new Date(run.processed_at).toLocaleString()}
                </p>
              )}
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold text-center">Days</th>
                  <th className="px-4 py-3 font-semibold text-right">Gross</th>
                  <th className="px-4 py-3 font-semibold text-right">Deductions</th>
                  <th className="px-4 py-3 font-semibold text-right">Net pay</th>
                  <th className="px-4 py-3 font-semibold text-right">Payslip</th>
                </tr>
              </thead>
              <tbody>
                {(run?.entries ?? []).map((entry) => (
                  <tr key={entry.user_id} className="border-b border-gray-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-text">{entry.user_name ?? 'Employee'}</p>
                      <p className="text-xs text-text-secondary">{entry.employee_id ?? ''}</p>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{entry.designation ?? '—'}</td>
                    <td className="px-4 py-3 text-center font-medium text-text">{entry.working_days}</td>
                    <td className="px-4 py-3 text-right text-text">{formatINR(entry.gross_salary)}</td>
                    <td className="px-4 py-3 text-right text-red-600">{formatINR(entry.deductions)}</td>
                    <td className="px-4 py-3 text-right font-bold text-text">{formatINR(entry.net_pay)}</td>
                    <td className="px-4 py-3 text-right">
                      {run?.is_preview ? (
                        <span className="text-xs text-text-secondary">—</span>
                      ) : (
                        <PayslipButton userId={entry.user_id} month={key.month} year={key.year} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {run && (run.entries ?? []).length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-text-secondary">
                No salaried employees found for this month.
              </div>
            )}
          </div>

          {run && !run.is_preview && run.processed_at && (
            <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Payroll has been processed for {monthName}. Payslips are ready for download.
            </div>
          )}

          {run && run.is_preview && (
            <div className="flex items-center justify-between rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-700">
              <span>
                This is a preview for {monthName}. Processing locks in the numbers and generates
                payslips.
              </span>
              <button
                onClick={() => setConfirmProcess(true)}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
              >
                <Play className="h-4 w-4" /> Process payroll
              </button>
            </div>
          )}

          {errDetail(process.error) && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {errDetail(process.error)}
            </div>
          )}

          {confirmProcess && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-text">Process payroll</h3>
                  <button onClick={() => setConfirmProcess(false)} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 text-sm text-text-secondary">
                  Process payroll for {monthName}? Net payout is{' '}
                  <b className="text-text">{formatINR(totalPay)}</b>. This cannot be undone for the
                  month.
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmProcess(false)}
                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => process.mutate()}
                    disabled={process.isPending}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
                  >
                    {process.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value, badge }: { label: string; value: string; badge?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-card p-5">
      <p className="text-sm text-text-secondary">{label}</p>
      {badge ? (
        <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-sm font-semibold ${badge}`}>
          {value}
        </span>
      ) : (
        <p className="mt-1 text-2xl font-bold text-text">{value}</p>
      )}
    </div>
  );
}

function PayslipButton({ userId, month, year }: { userId: number; month: number; year: number }) {
  const download = useMutation({
    mutationFn: () => downloadPayslip(userId, month, year),
  });
  return (
    <button
      onClick={() => download.mutate()}
      disabled={download.isPending}
      title="Download payslip"
      className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100 disabled:opacity-50"
    >
      {download.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
    </button>
  );
}
