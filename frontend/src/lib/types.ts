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

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'late'
  | 'half_day'
  | 'work_from_home'
  | 'on_leave';

export type AttendanceMethod = 'web' | 'manual' | 'qr' | 'gps' | 'ip';

export interface AttendanceRecord {
  id: number;
  user_id: number;
  date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  status: AttendanceStatus;
  late_minutes: number;
  total_hours: string | null;
  check_in_method: AttendanceMethod;
  check_in_location: string | null;
  notes: string | null;
  marked_by: number | null;
}

export interface AttendanceUserRow extends AttendanceRecord {
  user_name: string;
  employee_id: string | null;
  designation: string | null;
  department: string | null;
}

export interface MonthlySummary {
  user: User;
  records: AttendanceRecord[];
  totals: Record<string, number>;
}

export interface Holiday {
  id: number;
  name: string;
  date: string;
  is_recurring: boolean;
}

export interface ReportRow {
  date: string;
  user_id: number;
  user_name: string;
  employee_id: string | null;
  designation: string | null;
  department: string | null;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  late_minutes: number;
  total_hours: string | null;
}

export interface UserBrief {
  id: number;
  employee_id: string | null;
  name: string;
  email: string;
  role: UserRole;
  department_id: number | null;
  department: string | null;
  designation: string | null;
  is_active: boolean;
}
