import { api } from './client';
import type { Notification } from '../lib/types';

export async function getNotifications(): Promise<Notification[]> {
  const { data } = await api.get<{ items: Notification[] }>('/notifications');
  return data.items ?? [];
}

export async function getUnreadCount(): Promise<number> {
  const { data } = await api.get<{ count: number }>('/notifications/unread-count');
  return data.count;
}

export async function markNotificationRead(id: number): Promise<void> {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post('/notifications/read-all');
}
