import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Download,
  FileSpreadsheet,
  Loader2,
  PieChart,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { getProjects } from '../../api/projects';
import {
  downloadAttendanceFile,
  downloadReportFile,
  getAttendanceReport,
  getFinanceReport,
  getHrReport,
  getProjectsReport,
} from '../../api/reports';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/Toast';
import { formatINR, projectStatusMeta, projectTypeLabel } from '../../lib/constants';
import { formatDate, formatDuration, monthLabel } from '../../lib/date';
import type {
  AttendanceReportRow,
  ProjectListItem,
  ReportResponse,
} from '../../lib/types';
import { useTranslation } from 'react-i18next';

type TabKey = 'attendance' | 'projects' | 'finance' | 'hr';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'projects', label: 'Projects' },
  { key: 'finance', label: 'Finance' },
  { key: 'hr', label: 'HR' },
];

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const selectClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 disabled:opacity-50';

export default function ReportsPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabKey>('attendance');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t('reports.title')}</h1>
        <p className="mt-1 text-sm text-muted">
          {t('reports.attendanceProjectsFinanceHr')} with CSV / Excel export.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'bg-orange text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'attendance' && <AttendanceReport />}
      {tab === 'projects' && <ProjectsReport />}
      {tab === 'finance' && <FinanceReport />}
      {tab === 'hr' && <HrReport />}
    </div>
  );
}

function ReportHeader({
  title,
  subtitle,
  onExport,
}: {
  title: string;
  subtitle: string;
  onExport: (format: 'csv' | 'xlsx') => void;
}) {
  const [exporting, setExporting] = useState<'csv' | 'xlsx' | null>(null);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-card">
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            setExporting('csv');
            onExport('csv');
            setExporting(null);
          }}
          disabled={exporting !== null}
          className={secondaryBtnClass}
        >
          {exporting === 'csv' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          CSV
        </button>
        <button
          onClick={() => {
            setExporting('xlsx');
            onExport('xlsx');
            setExporting(null);
          }}
          disabled={exporting !== null}
          className={secondaryBtnClass}
        >
          {exporting === 'xlsx' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-4 w-4" />
          )}
          Excel
        </button>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-xl font-bold text-ink">{value}</p>
    </div>
  );
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function monthStartISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

function AttendanceReport() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [from, setFrom] = useState(monthStartISO());
  const [to, setTo] = useState(todayISO());

  const report = useQuery({
    queryKey: ['report-attendance', from, to],
    queryFn: () => getAttendanceReport(from, to, 'json'),
  });

  function handleExport(format: 'csv' | 'xlsx') {
    downloadAttendanceFile(from, to, format).then(
      () => toast(`Attendance report downloaded as ${format.toUpperCase()}`, 'success'),
      () => toast('Failed to export report', 'error'),
    );
  }

  return (
    <div className="space-y-4">
      <ReportHeader
        title="Attendance Report"
        subtitle={t('reports.attendanceReportSubtitle')}
        onExport={handleExport}
      />
      <div className="flex flex-wrap items-end gap-3">
        <label className="block text-xs font-medium text-muted">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={`${inputClass} mt-1 w-40`}
          />
        </label>
        <label className="block text-xs font-medium text-muted">
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={`${inputClass} mt-1 w-40`}
          />
        </label>
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => {
              setFrom(monthStartISO());
              setTo(todayISO());
            }}
            className={secondaryBtnClass}
          >
            This month
          </button>
        </div>
      </div>
      {report.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : (report.data ?? []).length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="No attendance records" text="Nothing logged in the selected range." />
      ) : (
        <ReportTable
          columns={['Date', 'Employee', 'Phone', 'Status', 'Check-in', 'Check-out', 'Hours']}
          rows={(report.data ?? []).map((r: AttendanceReportRow) => [
            formatDate(r.date),
            r.user_name,
            r.phone ?? 'N/A',
            r.status.replace(/_/g, ' '),
            r.check_in_time ? formatDate(r.check_in_time) + ' ' + new Date(r.check_in_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
            r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—',
            formatDuration(r.total_hours) || '—',
          ])}
        />
      )}
    </div>
  );
}

function ProjectsReport() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [status, setStatus] = useState('');
  const projects = useQuery({
    queryKey: ['report-projects-options'],
    queryFn: () => getProjects({ page_size: 100 }),
  });

  const report = useQuery({
    queryKey: ['report-projects', status],
    queryFn: () => getProjectsReport({ status: status || undefined }) as Promise<ReportResponse>,
    enabled: !projects.isPending,
  });

  function handleExport(format: 'csv' | 'xlsx') {
    downloadReportFile('/reports/projects', { status: status || undefined, format }, `projects_report.${format}`).then(
      () => toast(`Projects report downloaded as ${format.toUpperCase()}`, 'success'),
      () => toast('Failed to export report', 'error'),
    );
  }

  const summary = report.data?.summary;

  return (
    <div className="space-y-4">
      <ReportHeader
        title="Projects Report"
        subtitle={t('reports.projectsReportSubtitle')}
        onExport={handleExport}
      />
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${selectClass} w-48`}
        >
          <option value="">All statuses</option>
          {[...new Set((projects.data?.items ?? []).map((p: ProjectListItem) => p.status))].map((s) => (
            <option key={s} value={s}>
              {projectStatusMeta(s).label}
            </option>
          ))}
        </select>
      </div>
      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <SummaryCard label="Total projects" value={summary.total_projects} />
          <SummaryCard label="Active" value={summary.active_projects} />
          <SummaryCard label="Total budget" value={formatINR(summary.total_budget)} />
          <SummaryCard label="Studio fee" value={formatINR(summary.total_studio_fee)} />
          <SummaryCard label="Expenses" value={formatINR(summary.total_expenses)} />
        </div>
      )}
      {report.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : (report.data?.rows ?? []).length === 0 ? (
        <EmptyState icon={Building2} title="No projects match the filters" />
      ) : (
        <ReportTable
          columns={['Code', 'Name', 'Client', 'Type', 'Status', 'Progress', 'Budget', 'Fee', 'Expenses', 'Hours']}
          rows={(report.data?.rows ?? []).map((r) => [
            r.project_code,
            r.name,
            r.client_name,
            projectTypeLabel(r.project_type as never),
            projectStatusMeta(r.status as never).label,
            `${r.progress_pct}%`,
            formatINR(r.budget),
            formatINR(r.studio_fee),
            formatINR(r.expenses),
            formatDuration(r.hours_logged),
          ])}
        />
      )}
    </div>
  );
}

function FinanceReport() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year' | 'all'>('month');

  const report = useQuery({
    queryKey: ['report-finance', period],
    queryFn: () => getFinanceReport({ period }) as Promise<ReportResponse>,
  });

  function handleExport(format: 'csv' | 'xlsx') {
    downloadReportFile('/reports/finance', { period, format }, `finance_report.${format}`).then(
      () => toast(`Finance report downloaded as ${format.toUpperCase()}`, 'success'),
      () => toast('Failed to export report', 'error'),
    );
  }

  const summary = report.data?.summary;

  return (
    <div className="space-y-4">
      <ReportHeader
        title="Finance Report"
        subtitle={t('reports.financeReportSubtitle')}
        onExport={handleExport}
      />
      <div className="flex flex-wrap items-center gap-2">
        {(['month', 'quarter', 'year', 'all'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
              period === p ? 'bg-orange text-white' : 'border border-border text-muted hover:text-ink'
            }`}
          >
            {p === 'all' ? 'All time' : p}
          </button>
        ))}
      </div>
      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard label="Invoiced" value={formatINR(summary.invoiced)} />
          <SummaryCard label="Received" value={formatINR(summary.received)} />
          <SummaryCard label="Outstanding" value={formatINR(summary.outstanding)} />
          <SummaryCard label="Invoices" value={summary.invoice_count ?? summary.total_invoices ?? '—'} />
        </div>
      )}
      {report.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : (report.data?.rows ?? []).length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="No invoices in this period" />
      ) : (
        <ReportTable
          columns={['Invoice', 'Client', 'Date', 'Due', 'Total', 'Paid', 'Outstanding', 'Status']}
          rows={(report.data?.rows ?? []).map((r) => [
            r.invoice_number,
            r.client_name,
            formatDate(String(r.invoice_date)),
            formatDate(String(r.due_date)),
            formatINR(r.total),
            formatINR(r.paid_amount),
            formatINR(r.outstanding),
            String(r.status).replace(/_/g, ' '),
          ])}
        />
      )}
    </div>
  );
}

function HrReport() {
  const { toast } = useToast();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const report = useQuery({
    queryKey: ['report-hr', month, year],
    queryFn: () => getHrReport({ month, year }) as Promise<ReportResponse>,
  });

  function handleExport(format: 'csv' | 'xlsx') {
    downloadReportFile('/reports/hr', { month, year, format }, `hr_report.${format}`).then(
      () => toast(`HR report downloaded as ${format.toUpperCase()}`, 'success'),
      () => toast('Failed to export report', 'error'),
    );
  }

  const summary = report.data?.summary;

  return (
    <div className="space-y-4">
      <ReportHeader
        title="HR Report"
        subtitle={`Attendance summary for ${monthLabel(year, month - 1)}.`}
        onExport={handleExport}
      />
      <div className="flex flex-wrap items-center gap-2">
        <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={`${selectClass} w-40`}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {new Date(year, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })}
            </option>
          ))}
        </select>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${selectClass} w-28`}>
          {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard label="Employees" value={summary.total_employees} />
          <SummaryCard label="Present days" value={summary.total_present_days} />
          <SummaryCard label="Absent days" value={summary.total_absent_days} />
          <SummaryCard label="Avg attendance" value={`${summary.avg_attendance_pct}%`} />
        </div>
      )}
      {report.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : (report.data?.rows ?? []).length === 0 ? (
        <EmptyState icon={Users} title="No HR data for this month" />
      ) : (
        <ReportTable
          columns={['Employee', 'Designation', 'Role', 'Present', 'Absent', 'Attendance', 'Leave (YTD)']}
          rows={(report.data?.rows ?? []).map((r) => [
            r.name,
            r.designation,
            r.role,
            r.present_days,
            r.absent_days,
            `${r.attendance_pct}%`,
            r.leave_days_ytd,
          ])}
        />
      )}
    </div>
  );
}

function ReportTable({ columns, rows }: { columns: string[]; rows: (string | number | null)[][] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surfaceWarm text-xs uppercase tracking-wide text-muted">
              {columns.map((c) => (
                <th key={c} className="px-4 py-3 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-border last:border-0 hover:bg-surfaceWarm">
                {row.map((cell, j) => (
                  <td key={j} className="px-4 py-2.5 text-ink">
                    {cell ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const REPORT_ICONS = { Building2, PieChart, Users, Wallet };
