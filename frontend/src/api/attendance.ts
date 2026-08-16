import { api } from './client';
import type {
  AttendanceRecord,
  AttendanceUserRow,
  Holiday,
  MonthlySummary,
  ReportRow,
  UserBrief,
} from '../lib/types';

export interface CheckInInput {
  method: 'web' | 'manual' | 'qr' | 'gps' | 'ip';
  location?: string;
  notes?: string;
}

export interface BulkEntry {
  user_id: number;
  status: string;
  notes?: string;
}

export async function checkIn(payload: CheckInInput): Promise<AttendanceRecord> {
  const { data } = await api.post<AttendanceRecord>('/attendance/check-in', payload);
  return data;
}

export async function checkOut(): Promise<AttendanceRecord> {
  const { data } = await api.post<AttendanceRecord>('/attendance/check-out', {});
  return data;
}

export async function getMyAttendance(
  month?: number,
  year?: number,
): Promise<MonthlySummary> {
  const { data } = await api.get<MonthlySummary>('/attendance/me', {
    params: { month, year },
  });
  return data;
}

export async function getTodayAttendance(
  departmentId?: number | null,
  status?: string | null,
): Promise<AttendanceUserRow[]> {
  const { data } = await api.get<AttendanceUserRow[]>('/attendance/today', {
    params: { department_id: departmentId ?? undefined, status: status ?? undefined },
  });
  return data;
}

export async function getDateAttendance(
  date: string,
  departmentId?: number | null,
  status?: string | null,
): Promise<AttendanceUserRow[]> {
  const { data } = await api.get<AttendanceUserRow[]>(`/attendance/date/${date}`, {
    params: { department_id: departmentId ?? undefined, status: status ?? undefined },
  });
  return data;
}

export async function getHolidays(year?: number): Promise<Holiday[]> {
  const { data } = await api.get<Holiday[]>('/attendance/holidays', {
    params: { year },
  });
  return data;
}

export async function bulkMark(date: string, entries: BulkEntry[]): Promise<void> {
  await api.post('/attendance/bulk', { date, entries });
}

export async function updateAttendance(
  id: number,
  patch: {
    status?: string;
    check_in_time?: string | null;
    check_out_time?: string | null;
    notes?: string | null;
  },
): Promise<AttendanceRecord> {
  const { data } = await api.patch<AttendanceRecord>(`/attendance/${id}`, patch);
  return data;
}

export async function getEmployeeSummary(
  userId: number,
  month?: number,
  year?: number,
): Promise<MonthlySummary> {
  const { data } = await api.get<MonthlySummary>(`/attendance/employee/${userId}`, {
    params: { month, year },
  });
  return data;
}

export async function getReportRows(
  fromDate: string,
  toDate: string,
  departmentId?: number | null,
): Promise<ReportRow[]> {
  const { data } = await api.get<{ from_date: string; to_date: string; rows: ReportRow[] }>(
    '/attendance/report',
    { params: { from_date: fromDate, to_date: toDate, department_id: departmentId ?? undefined } },
  );
  return data.rows;
}

export async function downloadReportCsv(
  fromDate: string,
  toDate: string,
  departmentId?: number | null,
): Promise<void> {
  const response = await api.get('/attendance/report', {
    params: { from_date: fromDate, to_date: toDate, department_id: departmentId ?? undefined, format: 'csv' },
    responseType: 'blob',
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `attendance_${fromDate}_${toDate}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function listUsers(departmentId?: number | null): Promise<UserBrief[]> {
  const { data } = await api.get<UserBrief[]>('/users', {
    params: { department_id: departmentId ?? undefined },
  });
  return data;
}
