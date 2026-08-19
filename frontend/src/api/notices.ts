import { api } from './client';
import type { Notice, NoticeInput } from '../lib/types';

export async function getNotices(params: { include_inactive?: boolean } = {}): Promise<Notice[]> {
  const { data } = await api.get<{ items: Notice[] }>('/notices', { params });
  return data.items ?? [];
}

export async function createNotice(payload: NoticeInput): Promise<Notice> {
  const { data } = await api.post<Notice>('/notices', payload);
  return data;
}

export async function updateNotice(id: number, payload: Partial<NoticeInput>): Promise<Notice> {
  const { data } = await api.patch<Notice>(`/notices/${id}`, payload);
  return data;
}

export async function deleteNotice(id: number): Promise<void> {
  await api.delete(`/notices/${id}`);
}
