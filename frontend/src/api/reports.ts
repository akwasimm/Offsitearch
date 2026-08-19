import { api } from './client';
import type { AttendanceReportRow, ReportResponse } from '../lib/types';

export async function getProjectsReport(params: {
  status?: string;
  project_type?: string;
  format?: 'json';
}): Promise<ReportResponse>;

export async function getProjectsReport(params: {
  status?: string;
  project_type?: string;
  format: 'csv' | 'xlsx';
}): Promise<Blob>;

/** Fetches a projects report as JSON or a downloadable blob. */
export async function getProjectsReport(params: {
  status?: string;
  project_type?: string;
  format?: 'json' | 'csv' | 'xlsx';
}): Promise<ReportResponse | Blob> {
  return fetchExport('/reports/projects', params);
}

export async function getFinanceReport(params: {
  period?: 'month' | 'quarter' | 'year' | 'all';
  format?: 'json';
}): Promise<ReportResponse>;

export async function getFinanceReport(params: {
  period?: 'month' | 'quarter' | 'year' | 'all';
  format: 'csv' | 'xlsx';
}): Promise<Blob>;

/** Fetches a finance report as JSON or a downloadable blob. */
export async function getFinanceReport(params: {
  period?: 'month' | 'quarter' | 'year' | 'all';
  format?: 'json' | 'csv' | 'xlsx';
}): Promise<ReportResponse | Blob> {
  return fetchExport('/reports/finance', params);
}

export async function getHrReport(params: {
  month: number;
  year: number;
  format?: 'json';
}): Promise<ReportResponse>;

export async function getHrReport(params: {
  month: number;
  year: number;
  format: 'csv' | 'xlsx';
}): Promise<Blob>;

/** Fetches an HR report as JSON or a downloadable blob. */
export async function getHrReport(params: {
  month: number;
  year: number;
  format?: 'json' | 'csv' | 'xlsx';
}): Promise<ReportResponse | Blob> {
  return fetchExport('/reports/hr', params);
}

export async function getAttendanceReport(
  from_date: string,
  to_date: string,
  format: 'csv' | 'xlsx',
  department_id?: number,
): Promise<Blob>;

export async function getAttendanceReport(
  from_date: string,
  to_date: string,
  format: 'json',
  department_id?: number,
): Promise<AttendanceReportRow[]>;

/** Fetches an attendance report as JSON or a downloadable blob. */
export async function getAttendanceReport(
  from_date: string,
  to_date: string,
  format: 'json' | 'csv' | 'xlsx',
  department_id?: number,
): Promise<AttendanceReportRow[] | Blob> {
  if (format === 'json') {
    const { data } = await api.get<{ from_date: string; to_date: string; rows: AttendanceReportRow[] }>(
      '/attendance/report',
      { params: { from_date, to_date, format, department_id } },
    );
    return data.rows ?? [];
  }
  return fetchExport('/attendance/report', { from_date, to_date, format, department_id }) as Promise<Blob>;
}

async function fetchExport(
  path: string,
  params: Record<string, string | number | undefined>,
): Promise<ReportResponse | Blob> {
  const { data } = await api.get(path, { params });
  return data as ReportResponse;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Downloads a report file and triggers a browser download. */
export async function downloadReportFile(
  path: '/reports/projects' | '/reports/finance' | '/reports/hr',
  params: Record<string, string | number | undefined>,
  filename: string,
): Promise<void> {
  const { data } = await api.get(path, { params, responseType: 'blob' });
  downloadBlob(data as Blob, filename);
}

/** Downloads an attendance report as a file. */
export async function downloadAttendanceFile(
  from_date: string,
  to_date: string,
  format: 'csv' | 'xlsx',
  department_id?: number,
): Promise<void> {
  const { data } = await api.get('/attendance/report', {
    params: { from_date, to_date, format, department_id },
    responseType: 'blob',
  });
  downloadBlob(data as Blob, `attendance_report.${format}`);
}
