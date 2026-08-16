import { api } from './client';
import type {
  HolidayFull,
  HolidayInput,
  Setting,
  SettingInput,
  User,
  UserAdmin,
  UserBrief,
  UserCreateInput,
  UserUpdateInput,
} from '../lib/types';

export async function getSettings(group?: string): Promise<Setting[]> {
  const { data } = await api.get<Setting[]>('/settings', { params: group ? { group } : undefined });
  return data;
}

export async function upsertSettings(payload: SettingInput[]): Promise<Setting[]> {
  const { data } = await api.put<Setting[]>('/settings', payload);
  return data;
}

export async function deleteSetting(group: string, key: string): Promise<void> {
  await api.delete(`/settings/${group}/${key}`);
}

export async function getHolidays(): Promise<HolidayFull[]> {
  const { data } = await api.get<HolidayFull[]>('/holidays');
  return data;
}

export async function createHoliday(payload: HolidayInput): Promise<HolidayFull> {
  const { data } = await api.post<HolidayFull>('/holidays', payload);
  return data;
}

export async function updateHoliday(id: number, payload: Partial<HolidayInput>): Promise<HolidayFull> {
  const { data } = await api.patch<HolidayFull>(`/holidays/${id}`, payload);
  return data;
}

export async function deleteHoliday(id: number): Promise<void> {
  await api.delete(`/holidays/${id}`);
}

export async function getUsers(params: { department_id?: number; active_only?: boolean } = {}): Promise<UserBrief[]> {
  const { data } = await api.get<UserBrief[]>('/users', { params });
  return data;
}

export async function createUser(payload: UserCreateInput): Promise<UserAdmin> {
  const { data } = await api.post<UserAdmin>('/users', payload);
  return data;
}

export async function updateUser(id: number, payload: UserUpdateInput): Promise<UserAdmin> {
  const { data } = await api.patch<UserAdmin>(`/users/${id}`, payload);
  return data;
}

export type { User, UserBrief };
