import type { UserRole } from './types';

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
