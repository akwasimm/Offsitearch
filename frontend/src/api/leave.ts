import { api } from './client';
import type {
  LeaveBalance,
  LeaveRecord,
  LeaveType,
  LeaveUserRow,
  TeamAvailabilityRow,
} from '../lib/types';

export interface ApplyLeaveInput {
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  half_day_first?: boolean;
  half_day_second?: boolean;
  reason?: string;
}

export async function getLeaveBalances(year?: number): Promise<LeaveBalance[]> {
  const { data } = await api.get<LeaveBalance[]>('/leaves/balance', { params: { year } });
  return data;
}

export async function getMyLeaves(): Promise<LeaveRecord[]> {
  const { data } = await api.get<{ items: LeaveRecord[] }>('/leaves/mine');
  return data.items ?? [];
}

export async function applyLeave(payload: ApplyLeaveInput): Promise<LeaveRecord> {
  const { data } = await api.post<LeaveRecord>('/leaves', payload);
  return data;
}

export async function cancelLeave(id: number): Promise<LeaveRecord> {
  const { data } = await api.patch<LeaveRecord>(`/leaves/${id}`, { action: 'cancel' });
  return data;
}

export async function getPendingLeaves(): Promise<LeaveUserRow[]> {
  const { data } = await api.get<{ items: LeaveUserRow[] }>('/leaves/pending');
  return data.items ?? [];
}

export async function approveLeave(id: number): Promise<LeaveRecord> {
  const { data } = await api.post<LeaveRecord>(`/leaves/${id}/approve`);
  return data;
}

export async function rejectLeave(id: number, reason: string): Promise<LeaveRecord> {
  const { data } = await api.post<LeaveRecord>(`/leaves/${id}/reject`, { reason });
  return data;
}

export async function getTeamAvailability(
  fromDate: string,
  toDate: string,
): Promise<TeamAvailabilityRow[]> {
  const { data } = await api.get<TeamAvailabilityRow[]>('/leaves/team-availability', {
    params: { from_date: fromDate, to_date: toDate },
  });
  return data;
}
