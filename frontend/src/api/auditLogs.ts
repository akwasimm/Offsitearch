import { api } from './client';
import type { AuditLog } from '../lib/types';

export async function getAuditLogs(params: { user_id?: number; entity_type?: string; limit?: number } = {}): Promise<AuditLog[]> {
  const { data } = await api.get<AuditLog[]>('/audit-logs', { params });
  return data;
}
