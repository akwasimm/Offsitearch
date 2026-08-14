import type { AttendanceStatus, UserRole } from './types';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  project_lead: 'Project Lead',
  employee: 'Employee',
  intern: 'Intern',
  client: 'Client',
};

export const ROLE_ORDER: UserRole[] = [
  'super_admin',
  'admin',
  'project_lead',
  'employee',
  'intern',
  'client',
];

export function roleRank(role: UserRole): number {
  return ROLE_ORDER.indexOf(role);
}

/** True when the user's role is equal or higher than the required role. */
export function canAccess(userRole: UserRole | undefined, required: UserRole): boolean {
  if (!userRole) return false;
  return roleRank(userRole) <= roleRank(required);
}

interface StatusMeta {
  label: string;
  dot: string;
  cell: string;
  badge: string;
}

export const ATTENDANCE_STATUS_META: Record<AttendanceStatus, StatusMeta> = {
  present: { label: 'Present', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  late: { label: 'Late', dot: 'bg-amber-500', cell: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700' },
  half_day: { label: 'Half Day', dot: 'bg-orange-500', cell: 'bg-orange-50', badge: 'bg-orange-100 text-orange-700' },
  absent: { label: 'Absent', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
  work_from_home: { label: 'Work From Home', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  on_leave: { label: 'On Leave', dot: 'bg-violet-500', cell: 'bg-violet-50', badge: 'bg-violet-100 text-violet-700' },
};

export const ATTENDANCE_STATUS_OPTIONS: AttendanceStatus[] = [
  'present',
  'late',
  'half_day',
  'work_from_home',
  'absent',
  'on_leave',
];
