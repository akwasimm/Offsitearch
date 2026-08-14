export type UserRole = 'super_admin' | 'admin' | 'project_lead' | 'employee' | 'intern' | 'client';

export interface User {
  id: number;
  employee_id: string | null;
  email: string;
  name: string;
  role: UserRole;
  department_id: number | null;
  designation: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface DashboardSummary {
  total_employees: number;
  present_today: number;
  active_projects: number;
  revenue_this_month: number;
  pending_tasks: number;
}
