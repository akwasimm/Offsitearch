import type {
  AttendanceMethod,
  AttendanceStatus,
  ClientType,
  CommunicationType,
  ExpenseCategory,
  ExpenseStatus,
  InvoiceStatus,
  LeaveStatus,
  LeaveType,
  MeetingStatus,
  MeetingType,
  NoticeImportance,
  PaymentMethod,
  PhaseStatus,
  ProjectStatus,
  ProjectType,
  RsvpStatus,
  SiteVisitStatus,
  TaskPriority,
  TaskStatus,
  TimesheetStatus,
  UserRole,
  VendorCategory,
} from './types';
import type { LucideIcon } from 'lucide-react';
import { CheckCircle2, Clock, Home, MinusCircle, Palmtree, XCircle } from 'lucide-react';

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

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: 'Full Time',
  PART_TIME: 'Part Time',
  CONTRACT: 'Contract',
  INTERNSHIP: 'Internship',
};

/** Formats an employment type (e.g. "FULL_TIME") as "Full Time". */
export function employmentTypeLabel(type: string | null | undefined): string {
  if (!type) return '—';
  return (
    EMPLOYMENT_TYPE_LABELS[type] ??
    type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function roleRank(role: UserRole): number {
  return ROLE_ORDER.indexOf(role);
}/** True when the user's role is equal or higher than the required role. */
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

interface AttendanceStatusMeta extends StatusMeta {
  onDark: string;
  iconColor: string;
  icon: LucideIcon;
  short: string;
}

export const ATTENDANCE_STATUS_META: Record<AttendanceStatus, AttendanceStatusMeta> = {
  present: {
    label: 'Present',
    short: 'Present',
    dot: 'bg-emerald-500',
    cell: 'bg-emerald-50',
    badge: 'bg-emerald-100 text-emerald-700',
    onDark: 'text-emerald-300',
    iconColor: 'text-emerald-700',
    icon: CheckCircle2,
  },
  late: {
    label: 'Late',
    short: 'Late',
    dot: 'bg-orange-500',
    cell: 'bg-orange-50',
    badge: 'bg-orange-100 text-orange-700',
    onDark: 'text-orange-300',
    iconColor: 'text-orange-700',
    icon: Clock,
  },
  half_day: {
    label: 'Half Day',
    short: 'Half Day',
    dot: 'bg-purple-500',
    cell: 'bg-purple-50',
    badge: 'bg-purple-100 text-purple-700',
    onDark: 'text-purple-300',
    iconColor: 'text-purple-700',
    icon: MinusCircle,
  },
  work_from_home: {
    label: 'Work From Home',
    short: 'WFH',
    dot: 'bg-blue-500',
    cell: 'bg-blue-50',
    badge: 'bg-blue-100 text-blue-700',
    onDark: 'text-blue-300',
    iconColor: 'text-blue-700',
    icon: Home,
  },
  absent: {
    label: 'Absent',
    short: 'Absent',
    dot: 'bg-red-500',
    cell: 'bg-red-50',
    badge: 'bg-red-100 text-red-700',
    onDark: 'text-red-300',
    iconColor: 'text-red-700',
    icon: XCircle,
  },
  on_leave: {
    label: 'On Leave',
    short: 'On Leave',
    dot: 'bg-violet-500',
    cell: 'bg-violet-50',
    badge: 'bg-violet-100 text-violet-700',
    onDark: 'text-violet-300',
    iconColor: 'text-violet-700',
    icon: Palmtree,
  },
};

export const ATTENDANCE_STATUS_OPTIONS: AttendanceStatus[] = [
  'present',
  'late',
  'half_day',
  'work_from_home',
  'absent',
  'on_leave',
];

export const ATTENDANCE_METHOD_LABELS: Record<AttendanceMethod, string> = {
  web: 'Web',
  manual: 'Manual',
  qr: 'QR',
  gps: 'GPS',
  ip: 'IP',
};

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  casual: 'Casual Leave',
  sick: 'Sick Leave',
  earned: 'Earned Leave',
  compensatory: 'Compensatory Off',
  maternity: 'Maternity Leave',
  paternity: 'Paternity Leave',
  work_from_home: 'Work From Home',
  unpaid: 'Unpaid Leave',
};

export const LEAVE_TYPE_OPTIONS: LeaveType[] = [
  'casual',
  'sick',
  'earned',
  'compensatory',
  'maternity',
  'paternity',
  'work_from_home',
  'unpaid',
];

export const LEAVE_STATUS_META: Record<LeaveStatus, StatusMeta> = {
  pending: { label: 'Pending', dot: 'bg-amber-500', cell: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Approved', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Rejected', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
};

export function leaveTypeLabel(type: LeaveType): string {
  return LEAVE_TYPE_LABELS[type] ?? type;
}

export function leaveStatusMeta(status: LeaveStatus) {
  return LEAVE_STATUS_META[status] ?? LEAVE_STATUS_META.pending;
}

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  interior: 'Interior',
  institutional: 'Institutional',
  landscape: 'Landscape',
  urban_planning: 'Urban Planning',
  renovation: 'Renovation',
  mixed_use: 'Mixed-Use',
};

export const PROJECT_TYPE_OPTIONS: ProjectType[] = [
  'residential',
  'commercial',
  'interior',
  'institutional',
  'landscape',
  'urban_planning',
  'renovation',
  'mixed_use',
];

export const PROJECT_STATUS_META: Record<ProjectStatus, StatusMeta> = {
  draft: { label: 'Draft', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  concept: { label: 'Concept', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  design: { label: 'Design', dot: 'bg-indigo-500', cell: 'bg-indigo-50', badge: 'bg-indigo-100 text-indigo-700' },
  under_review: { label: 'Under Review', dot: 'bg-violet-500', cell: 'bg-violet-50', badge: 'bg-violet-100 text-violet-700' },
  in_construction: { label: 'In Construction', dot: 'bg-orange-500', cell: 'bg-orange-50', badge: 'bg-orange-100 text-orange-700' },
  completed: { label: 'Completed', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  on_hold: { label: 'On Hold', dot: 'bg-orange-400', cell: 'bg-orange-50', badge: 'bg-orange-50 text-orange-600' },
  cancelled: { label: 'Cancelled', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export const PROJECT_STATUS_OPTIONS: ProjectStatus[] = [
  'draft',
  'concept',
  'design',
  'under_review',
  'in_construction',
  'completed',
  'on_hold',
  'cancelled',
];

export const PHASE_STATUS_META: Record<PhaseStatus, StatusMeta> = {
  not_started: { label: 'Not Started', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  in_progress: { label: 'In Progress', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  completed: { label: 'Completed', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  delayed: { label: 'Delayed', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  individual: 'Individual',
  company: 'Company',
  developer: 'Developer',
  government: 'Government',
};

export const CLIENT_TYPE_OPTIONS: ClientType[] = ['individual', 'company', 'developer', 'government'];

export const CLIENT_TYPE_META: Record<ClientType, StatusMeta> = {
  individual: { label: 'Individual', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  company: { label: 'Company', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  developer: { label: 'Developer', dot: 'bg-indigo-500', cell: 'bg-indigo-50', badge: 'bg-indigo-100 text-indigo-700' },
  government: { label: 'Government', dot: 'bg-violet-500', cell: 'bg-violet-50', badge: 'bg-violet-100 text-violet-700' },
};

export function clientTypeMeta(type: ClientType) {
  return CLIENT_TYPE_META[type] ?? CLIENT_TYPE_META.individual;
}

export const COMMUNICATION_TYPE_LABELS: Record<CommunicationType, string> = {
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
  site_visit: 'Site Visit',
};

export const COMMUNICATION_TYPE_OPTIONS: CommunicationType[] = ['call', 'email', 'meeting', 'site_visit'];

export function projectTypeLabel(type: ProjectType): string {
  return PROJECT_TYPE_LABELS[type] ?? type;
}

export function projectStatusMeta(status: ProjectStatus) {
  return PROJECT_STATUS_META[status] ?? PROJECT_STATUS_META.draft;
}

export function phaseStatusMeta(status: PhaseStatus) {
  return PHASE_STATUS_META[status] ?? PHASE_STATUS_META.not_started;
}

export function clientTypeLabel(type: ClientType): string {
  return CLIENT_TYPE_LABELS[type] ?? type;
}

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; badge: string; dot: string }> = {
  low: { label: 'Low', badge: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
  medium: { label: 'Medium', badge: 'bg-sky-100 text-sky-700', dot: 'bg-sky-500' },
  high: { label: 'High', badge: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  urgent: { label: 'Urgent', badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

export const TASK_PRIORITY_OPTIONS: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

export const TASK_STATUS_META: Record<TaskStatus, StatusMeta> = {
  todo: { label: 'To Do', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  in_progress: { label: 'In Progress', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  review: { label: 'In Review', dot: 'bg-violet-500', cell: 'bg-violet-50', badge: 'bg-violet-100 text-violet-700' },
  done: { label: 'Done', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  blocked: { label: 'Blocked', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export const TASK_STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

export const TASK_STATUS_OPTIONS: TaskStatus[] = ['todo', 'in_progress', 'review', 'done', 'blocked'];

export function taskStatusMeta(status: TaskStatus) {
  return TASK_STATUS_META[status] ?? TASK_STATUS_META.todo;
}

export function taskPriorityMeta(priority: TaskPriority) {
  return TASK_PRIORITY_META[priority] ?? TASK_PRIORITY_META.medium;
}

export const TIMESHEET_STATUS_META: Record<TimesheetStatus, StatusMeta> = {
  draft: { label: 'Draft', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  submitted: { label: 'Submitted', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  approved: { label: 'Approved', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Rejected', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function timesheetStatusMeta(status: TimesheetStatus) {
  return TIMESHEET_STATUS_META[status] ?? TIMESHEET_STATUS_META.draft;
}

export const INVOICE_STATUS_META: Record<InvoiceStatus, StatusMeta> = {
  draft: { label: 'Draft', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  sent: { label: 'Sent', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  partial: { label: 'Partially Paid', dot: 'bg-amber-500', cell: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700' },
  paid: { label: 'Paid', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  overdue: { label: 'Overdue', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
};

export const INVOICE_STATUS_ORDER: InvoiceStatus[] = [
  'draft',
  'sent',
  'partial',
  'paid',
  'overdue',
  'cancelled',
];

export function invoiceStatusMeta(status: InvoiceStatus) {
  return INVOICE_STATUS_META[status] ?? INVOICE_STATUS_META.draft;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'Bank Transfer',
  upi: 'UPI',
  cash: 'Cash',
  cheque: 'Cheque',
  card: 'Card',
};

export const PAYMENT_METHOD_OPTIONS: PaymentMethod[] = [
  'bank_transfer',
  'upi',
  'cash',
  'cheque',
  'card',
];

export function paymentMethodLabel(method: PaymentMethod | null | undefined): string {
  if (!method) return '—';
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export const EXPENSE_STATUS_META: Record<ExpenseStatus, StatusMeta> = {
  pending: { label: 'Pending', dot: 'bg-amber-500', cell: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Approved', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Rejected', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function expenseStatusMeta(status: ExpenseStatus) {
  return EXPENSE_STATUS_META[status] ?? EXPENSE_STATUS_META.pending;
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  travel: 'Travel',
  material: 'Material',
  software: 'Software',
  printing: 'Printing',
  subcontract: 'Subcontract',
  office: 'Office',
  utilities: 'Utilities',
  salary: 'Salary',
  other: 'Other',
};

export const EXPENSE_CATEGORY_OPTIONS: ExpenseCategory[] = [
  'travel',
  'material',
  'software',
  'printing',
  'subcontract',
  'office',
  'utilities',
  'salary',
  'other',
];

export function expenseCategoryLabel(category: ExpenseCategory): string {
  return EXPENSE_CATEGORY_LABELS[category] ?? category;
}

export const PAYROLL_STATUS_META: Record<string, StatusMeta> = {
  draft: { label: 'Draft', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  processed: { label: 'Processed', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
};

export function payrollStatusMeta(status: string) {
  return PAYROLL_STATUS_META[status] ?? PAYROLL_STATUS_META.draft;
}

export const VENDOR_CATEGORY_LABELS: Record<VendorCategory, string> = {
  contractor: 'Contractor',
  material_supplier: 'Material Supplier',
  consultant: 'Consultant',
  printing: 'Printing',
  photographer: 'Photographer',
  other: 'Other',
};

export const VENDOR_CATEGORY_OPTIONS: VendorCategory[] = [
  'contractor',
  'material_supplier',
  'consultant',
  'printing',
  'photographer',
  'other',
];

export function vendorCategoryLabel(category: VendorCategory): string {
  return VENDOR_CATEGORY_LABELS[category] ?? category;
}

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatINR(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export const NOTICE_IMPORTANCE_META: Record<NoticeImportance, StatusMeta> = {
  low: { label: 'Low', dot: 'bg-gray-400', cell: 'bg-gray-50', badge: 'bg-gray-100 text-gray-600' },
  medium: { label: 'Medium', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  high: { label: 'High', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function noticeImportanceMeta(importance: NoticeImportance) {
  return NOTICE_IMPORTANCE_META[importance] ?? NOTICE_IMPORTANCE_META.medium;
}

export const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  internal: 'Internal',
  client: 'Client',
  site: 'Site',
  video: 'Video call',
};

export const MEETING_TYPE_OPTIONS: MeetingType[] = ['internal', 'client', 'site', 'video'];

export function meetingTypeLabel(type: MeetingType): string {
  return MEETING_TYPE_LABELS[type] ?? type;
}

export const MEETING_STATUS_META: Record<MeetingStatus, StatusMeta> = {
  scheduled: { label: 'Scheduled', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  completed: { label: 'Completed', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function meetingStatusMeta(status: MeetingStatus) {
  return MEETING_STATUS_META[status] ?? MEETING_STATUS_META.scheduled;
}

export const RSVP_STATUS_META: Record<RsvpStatus, StatusMeta> = {
  pending: { label: 'Pending', dot: 'bg-amber-500', cell: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700' },
  accepted: { label: 'Accepted', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  declined: { label: 'Declined', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function rsvpStatusMeta(status: RsvpStatus | null | undefined) {
  return RSVP_STATUS_META[status ?? 'pending'] ?? RSVP_STATUS_META.pending;
}

export const SITE_VISIT_STATUS_META: Record<SiteVisitStatus, StatusMeta> = {
  scheduled: { label: 'Scheduled', dot: 'bg-sky-500', cell: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700' },
  completed: { label: 'Completed', dot: 'bg-emerald-500', cell: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'Cancelled', dot: 'bg-red-500', cell: 'bg-red-50', badge: 'bg-red-100 text-red-700' },
};

export function siteVisitStatusMeta(status: SiteVisitStatus) {
  return SITE_VISIT_STATUS_META[status] ?? SITE_VISIT_STATUS_META.scheduled;
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}
