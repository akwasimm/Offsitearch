import { api } from './client';
import type {
  PendingTimesheetPage,
  Timesheet,
  TimesheetSaveInput,
} from '../lib/types';

export function weekStartFor(date: Date): string {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return toISODateLocal(d);
}

function toISODateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export async function getMyTimesheet(weekStart: string): Promise<Timesheet> {
  const { data } = await api.get<Timesheet>('/timesheets/mine', {
    params: { week_start: weekStart },
  });
  return data;
}

export async function saveMyTimesheet(
  weekStart: string,
  payload: TimesheetSaveInput,
): Promise<Timesheet> {
  const { data } = await api.post<Timesheet>('/timesheets/mine', payload, {
    params: { week_start: weekStart },
  });
  return data;
}

export async function getPendingTimesheets(params: {
  page?: number;
  page_size?: number;
} = {}): Promise<PendingTimesheetPage> {
  const { data } = await api.get<PendingTimesheetPage>('/timesheets/pending', { params });
  return data;
}

export async function approveTimesheet(id: number): Promise<Timesheet> {
  const { data } = await api.post<Timesheet>(`/timesheets/${id}/approve`);
  return data;
}

export async function rejectTimesheet(id: number, reason: string): Promise<Timesheet> {
  const { data } = await api.post<Timesheet>(`/timesheets/${id}/reject`, { reason });
  return data;
}
