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

export type LeaveType =
  | 'casual'
  | 'sick'
  | 'earned'
  | 'compensatory'
  | 'maternity'
  | 'paternity'
  | 'work_from_home'
  | 'unpaid';

export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface LeaveBalance {
  leave_type: LeaveType;
  year: number;
  allocated: string;
  used: string;
  remaining: string;
}

export interface LeaveRecord {
  id: number;
  user_id: number;
  leave_type: LeaveType;
  from_date: string;
  to_date: string;
  total_days: string;
  half_day_first: boolean;
  half_day_second: boolean;
  reason: string | null;
  status: LeaveStatus;
  approved_by: number | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
}

export interface LeaveUserRow extends LeaveRecord {
  user_name: string;
  employee_id: string | null;
  designation: string | null;
  department: string | null;
}

export interface TeamAvailabilityRow {
  user_id: number;
  user_name: string;
  department: string | null;
  leave_type: LeaveType;
  status: LeaveStatus;
  from_date: string;
  to_date: string;
}

export interface EmployeeProfile {
  id: number;
  employee_id: string | null;
  email: string;
  phone: string | null;
  name: string;
  role: UserRole;
  department_id: number | null;
  department: string | null;
  designation: string | null;
  reporting_to_id: number | null;
  reports_to_name: string | null;
  date_of_joining: string | null;
  date_of_birth: string | null;
  gender: string | null;
  blood_group: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  skills: string[] | null;
  employment_type: string;
  is_active: boolean;
  created_at: string;
}

export interface EmployeeListItem {
  id: number;
  employee_id: string | null;
  name: string;
  email: string;
  role: UserRole;
  department: string | null;
  designation: string | null;
  employment_type: string;
  is_active: boolean;
}

export interface EmployeePage {
  items: EmployeeListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface SalaryRecord {
  user_id: number;
  ctc_annual: string;
  basic: string;
  hra: string;
  special_allowance: string;
  pf_deduction: string;
  bank_name: string | null;
  account_number: string | null;
  ifsc_code: string | null;
  effective_from: string | null;
}

export interface EmployeeDocument {
  id: number;
  user_id: number;
  doc_type: string;
  file_name: string;
  uploaded_by: number | null;
  uploaded_at: string;
}

export interface Department {
  id: number;
  name: string;
  head_id: number | null;
  description: string | null;
  is_active: boolean;
  head_name: string | null;
  member_count: number;
}

export interface OrgChartNode {
  user_id: number;
  name: string;
  employee_id: string | null;
  designation: string | null;
  role: UserRole;
  reports_to_id: number | null;
  children: OrgChartNode[];
}

export interface AttendanceSummary {
  user_id: number;
  month: number;
  year: number;
  totals: Record<string, number>;
  total_hours: string;
  days_worked: number;
}

export type ProjectType =
  | 'residential'
  | 'commercial'
  | 'interior'
  | 'institutional'
  | 'landscape'
  | 'urban_planning'
  | 'renovation'
  | 'mixed_use';

export type ProjectStatus =
  | 'draft'
  | 'concept'
  | 'design'
  | 'under_review'
  | 'in_construction'
  | 'completed'
  | 'on_hold'
  | 'cancelled';

export type PhaseStatus = 'not_started' | 'in_progress' | 'completed' | 'delayed';

export type ClientType = 'individual' | 'company' | 'developer' | 'government';

export type CommunicationType = 'call' | 'email' | 'meeting' | 'site_visit';

export interface ProjectPhase {
  id: number;
  project_id: number;
  name: string;
  order_index: number;
  start_date: string | null;
  end_date: string | null;
  status: PhaseStatus;
  completion_pct: string;
}

export interface ProjectTeamMember {
  id: number;
  user_id: number;
  name: string;
  designation: string | null;
  role: string | null;
}

export interface ProjectListItem {
  id: number;
  project_code: string;
  name: string;
  project_type: ProjectType;
  client_id: number | null;
  client_name: string | null;
  location: string | null;
  status: ProjectStatus;
  project_lead_id: number | null;
  lead_name: string | null;
  priority: string;
  start_date: string | null;
  end_date: string | null;
  progress_pct: string;
  budget: string | null;
  studio_fee: string | null;
}

export interface ProjectPage {
  items: ProjectListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ProjectDetail {
  id: number;
  project_code: string;
  name: string;
  description: string | null;
  project_type: ProjectType;
  category: string | null;
  client_id: number | null;
  client_name: string | null;
  location: string | null;
  plot_area: string | null;
  built_up_area: string | null;
  no_of_floors: string | null;
  coordinates: string | null;
  budget: string | null;
  studio_fee: string | null;
  fee_type: string | null;
  fee_percent: string | null;
  start_date: string | null;
  end_date: string | null;
  status: ProjectStatus;
  project_lead_id: number | null;
  lead_name: string | null;
  priority: string;
  progress_pct: string;
  team: ProjectTeamMember[];
  phases: ProjectPhase[];
  created_at: string;
}

export interface ProjectCreateInput {
  name: string;
  project_type: ProjectType;
  description?: string;
  category?: string;
  client_id?: number | null;
  location?: string;
  plot_area?: number | null;
  built_up_area?: number | null;
  no_of_floors?: string;
  budget?: number | null;
  studio_fee?: number | null;
  fee_type?: string;
  fee_percent?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: ProjectStatus;
  project_lead_id?: number | null;
  priority?: string;
  team?: { user_id: number; role?: string | null }[];
}

export interface BoardColumn {
  status: PhaseStatus;
  phases: ProjectPhase[];
}

export interface BoardData {
  id: number;
  project_code: string;
  name: string;
  status: ProjectStatus;
  progress_pct: string;
  columns: BoardColumn[];
}

export interface TimelineRow {
  id: number;
  name: string;
  order_index: number;
  status: PhaseStatus;
  start_date: string | null;
  end_date: string | null;
  completion_pct: string;
}

export interface TimelineData {
  project_id: number;
  start_date: string | null;
  end_date: string | null;
  rows: TimelineRow[];
}

export interface PhaseTemplate {
  project_type: ProjectType;
  label: string;
  phases: string[];
}

export interface ClientListItem {
  id: number;
  name: string;
  client_type: ClientType;
  company_name: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  source: string | null;
  is_active: boolean;
  project_count: number;
}

export interface ClientPage {
  items: ClientListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClientDetail {
  id: number;
  name: string;
  client_type: ClientType;
  company_name: string | null;
  contact_person: string | null;
  phone: string | null;
  phone_secondary: string | null;
  email: string | null;
  address: string | null;
  gst_number: string | null;
  pan_number: string | null;
  source: string | null;
  referred_by: number | null;
  referred_name: string | null;
  budget_range: string | null;
  interest: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ClientProjectSummary {
  id: number;
  project_code: string;
  name: string;
  project_type: ProjectType;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  progress_pct: string;
  budget: string | null;
  studio_fee: string | null;
}

export interface FinancialSummary {
  total_projects: number;
  total_budget: string;
  total_studio_fee: string;
  invoiced: string;
  received: string;
  outstanding: string;
}

export interface Communication {
  id: number;
  client_id: number;
  user_id: number;
  user_name: string;
  type: CommunicationType;
  subject: string | null;
  notes: string | null;
  occurred_at: string;
}

export interface ClientProfile {
  client: ClientDetail;
  projects: ClientProjectSummary[];
  communications: Communication[];
  financial_summary: FinancialSummary;
}

export interface ClientCreateInput {
  name: string;
  client_type?: ClientType;
  company_name?: string;
  contact_person?: string;
  phone?: string;
  phone_secondary?: string;
  email?: string;
  address?: string;
  gst_number?: string;
  pan_number?: string;
  source?: string;
  referred_by?: number | null;
  budget_range?: string;
  interest?: string;
  notes?: string;
}

export interface CommunicationInput {
  type: CommunicationType;
  subject?: string;
  notes?: string;
  occurred_at?: string;
}
