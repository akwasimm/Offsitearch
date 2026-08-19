import { api } from './client';
import type {
  AttendanceSummary,
  Department,
  EmployeeCreateOut,
  EmployeeDocument,
  EmployeePage,
  EmployeeProfile,
  LeaveRecord,
  OrgChartNode,
  SalaryRecord,
  UserRole,
} from '../lib/types';

export interface CreateEmployeeInput {
  name: string;
  contact_email?: string;
  employee_id?: string;
  phone?: string;
  role?: UserRole;
  department_id?: number | null;
  designation?: string;
  reporting_to_id?: number | null;
  date_of_joining?: string;
  gender?: string;
  employment_type?: string;
}

export interface UpdateEmployeeInput {
  name?: string;
  contact_email?: string;
  employee_id?: string;
  phone?: string;
  role?: UserRole;
  department_id?: number | null;
  designation?: string;
  reporting_to_id?: number | null;
  date_of_joining?: string;
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  skills?: string[];
  employment_type?: string;
  is_active?: boolean;
}

export interface SalaryInput {
  ctc_annual?: string;
  basic?: string;
  hra?: string;
  special_allowance?: string;
  pf_deduction?: string;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  effective_from?: string;
}

export async function getEmployees(params: {
  search?: string;
  department_id?: number;
  role?: string;
  skill?: string;
  active_only?: boolean;
  inactive_only?: boolean;
  page?: number;
  page_size?: number;
}): Promise<EmployeePage> {
  const { data } = await api.get<EmployeePage>('/employees', { params });
  return data;
}

export async function getEmployeeSkills(): Promise<string[]> {
  const { data } = await api.get<string[]>('/employees/skills');
  return data;
}

export async function getEmployee(id: number): Promise<EmployeeProfile> {
  const { data } = await api.get<EmployeeProfile>(`/employees/${id}`);
  return data;
}

export async function createEmployee(payload: CreateEmployeeInput): Promise<EmployeeCreateOut> {
  const { data } = await api.post<EmployeeCreateOut>('/employees', payload);
  return data;
}

export async function updateEmployee(
  id: number,
  payload: UpdateEmployeeInput,
): Promise<EmployeeProfile> {
  const { data } = await api.patch<EmployeeProfile>(`/employees/${id}`, payload);
  return data;
}

export async function deactivateEmployee(id: number): Promise<void> {
  await api.delete(`/employees/${id}`);
}

export interface UserCredentials {
  user_id: number;
  name: string;
  email: string;
  password: string | null;
}

export async function getUserCredentials(userId: number): Promise<UserCredentials> {
  const { data } = await api.get<UserCredentials>(`/users/${userId}/credentials`);
  return data;
}

export async function getOrgChart(): Promise<OrgChartNode[]> {
  const { data } = await api.get<OrgChartNode[]>('/employees/org-chart');
  return data;
}

export async function getEmployeeAttendanceSummary(
  id: number,
  month?: number,
  year?: number,
): Promise<AttendanceSummary> {
  const { data } = await api.get<AttendanceSummary>(`/employees/${id}/attendance-summary`, {
    params: { month, year },
  });
  return data;
}

export async function getEmployeeSalary(id: number): Promise<SalaryRecord> {
  const { data } = await api.get<SalaryRecord>(`/employees/${id}/salary`);
  return data;
}

export async function saveEmployeeSalary(id: number, payload: SalaryInput): Promise<SalaryRecord> {
  const { data } = await api.put<SalaryRecord>(`/employees/${id}/salary`, payload);
  return data;
}

export async function getEmployeeDocuments(id: number): Promise<EmployeeDocument[]> {
  const { data } = await api.get<{ items: EmployeeDocument[] }>(`/employees/${id}/documents`);
  return data.items ?? [];
}

export async function uploadEmployeeDocument(
  id: number,
  file: File,
  docType: string,
): Promise<EmployeeDocument> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await api.post<EmployeeDocument>(`/employees/${id}/documents`, form, {
    params: { doc_type: docType },
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function downloadEmployeeDocument(id: number, docId: number): Promise<void> {
  const response = await api.get(`/employees/${id}/documents/${docId}/download`, {
    responseType: 'blob',
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export async function deleteEmployeeDocument(userId: number, docId: number): Promise<void> {
  await api.delete(`/employees/${userId}/documents/${docId}`);
}

export async function getEmployeeLeaves(id: number): Promise<LeaveRecord[]> {
  const { data } = await api.get<{ items: LeaveRecord[] }>(`/employees/${id}/leaves`);
  return data.items ?? [];
}

export async function getDepartments(): Promise<Department[]> {
  const { data } = await api.get<Department[]>('/departments');
  return data;
}

export async function createDepartment(payload: {
  name: string;
  head_id?: number | null;
  description?: string;
}): Promise<Department> {
  const { data } = await api.post<Department>('/departments', payload);
  return data;
}

export async function updateDepartment(
  id: number,
  payload: { name?: string; head_id?: number | null; description?: string; is_active?: boolean },
): Promise<Department> {
  const { data } = await api.patch<Department>(`/departments/${id}`, payload);
  return data;
}

export async function deleteDepartment(id: number): Promise<void> {
  await api.delete(`/departments/${id}`);
}
