import { api } from './client';
import type { Meeting, MeetingInput, RsvpStatus } from '../lib/types';

export async function getMeetings(): Promise<Meeting[]> {
  const { data } = await api.get<{ items: Meeting[] }>('/meetings');
  return data.items ?? [];
}

export async function createMeeting(payload: MeetingInput): Promise<Meeting> {
  const { data } = await api.post<Meeting>('/meetings', payload);
  return data;
}

export async function updateMeeting(id: number, payload: Partial<MeetingInput>): Promise<Meeting> {
  const { data } = await api.patch<Meeting>(`/meetings/${id}`, payload);
  return data;
}

export async function deleteMeeting(id: number): Promise<void> {
  await api.delete(`/meetings/${id}`);
}

export async function rsvpMeeting(id: number, rsvp_status: RsvpStatus): Promise<Meeting> {
  const { data } = await api.post<Meeting>(`/meetings/${id}/rsvp`, null, {
    params: { rsvp_status },
  });
  return data;
}
