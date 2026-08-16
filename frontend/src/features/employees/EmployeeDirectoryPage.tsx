import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ChevronLeft, ChevronRight, Plus, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createEmployee,
  getDepartments,
  getEmployees,
  getEmployeeSkills,
  updateEmployee,
} from '../../api/employees';
import { ROLE_LABELS, ROLE_ORDER, employmentTypeLabel } from '../../lib/constants';
import type { UserRole } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { EmployeeTabs } from './components/EmployeeTabs';

const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const pageBtnClass =
  'inline-flex h-8 items-center justify-center gap-1 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40';
const modalBtnClass =
  'inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const modalPrimaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:cursor-not-allowed disabled:opacity-60';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function EmployeeDirectoryPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [skill, setSkill] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isAdmin = currentUser?.role === 'admin' || isSuperAdmin;

  const departments = useQuery({ queryKey: ['departments'], queryFn: getDepartments });

  const skills = useQuery({ queryKey: ['employees', 'skills'], queryFn: getEmployeeSkills });

  const employees = useQuery({
    queryKey: ['employees', search, departmentId, statusFilter, skill, page],
    queryFn: () =>
      getEmployees({
        search: search || undefined,
        department_id: departmentId === '' ? undefined : departmentId,
        skill: skill || undefined,
        active_only: statusFilter === 'active' ? true : false,
        inactive_only: statusFilter === 'inactive' ? true : false,
        page,
        page_size: 10,
      }),
  });

  const createMutation = useMutation({
    mutationFn: createEmployee,
    onSuccess: () => {
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => updateEmployee(id, { is_active: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });

  const total = employees.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 10));
  const start = total === 0 ? 0 : (page - 1) * 10 + 1;
  const end = Math.min(page * 10, total);

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-ink">Employees</h1>
            <p className="mt-1 text-sm text-muted">Directory of everyone at the studio.</p>
          </div>
          {isAdmin && (
            <button onClick={() => setShowCreate(true)} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              Add Employee
            </button>
          )}
        </div>
        <EmployeeTabs role={currentUser?.role} />
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, employee id…"
            className={`${inputClass} w-72 pl-9`}
          />
        </label>
        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value === '' ? '' : Number(e.target.value));
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All departments</option>
          {departments.data
            ?.filter((d) => d.is_active)
            .map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
        </select>
        <select
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All skills</option>
          {skills.data?.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="all">All statuses</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>
        {!employees.isPending && employees.data && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink">
            {total} {total === 1 ? 'employee' : 'employees'}
          </span>
        )}
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-paper/60 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {employees.isPending ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8">
                    <div className="space-y-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-5 w-full" />
                      ))}
                    </div>
                  </td>
                </tr>
              ) : employees.isError ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <AlertCircle className="h-6 w-6 text-danger" />
                      <p className="text-sm font-medium text-ink">Couldn't load the employee directory.</p>
                      <button onClick={() => employees.refetch()} className={pageBtnClass}>
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : employees.data?.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-ink">No employees found.</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Try a different search or clear the department filter.
                    </p>
                  </td>
                </tr>
              ) : (
                employees.data?.items.map((emp) => (
                  <tr key={emp.id} className="transition hover:bg-surfaceWarm">
                    <td className="px-4 py-3">
                      <Link to={`/employees/${emp.id}`} className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy/5 text-xs font-semibold text-navy">
                          {initials(emp.name)}
                        </span>
                        <span>
                          <span className="font-medium text-ink hover:underline">{emp.name}</span>
                          <span className="block text-xs text-muted">
                            {emp.employee_id ?? '—'} · {emp.email}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">{emp.department ?? '—'}</td>
                    <td className="px-4 py-3 text-muted">{emp.designation ?? '—'}</td>
                    <td className="px-4 py-3 text-ink">{ROLE_LABELS[emp.role]}</td>
                    <td className="px-4 py-3 text-muted">{employmentTypeLabel(emp.employment_type)}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            emp.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${emp.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`}
                          />
                          {emp.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {!emp.is_active && isSuperAdmin && (
                          <button
                            onClick={() => restoreMutation.mutate(emp.id)}
                            disabled={restoreMutation.isPending}
                            className="inline-flex items-center gap-1 text-sm font-medium text-navy underline-offset-2 hover:underline"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore
                          </button>
                        )}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm text-muted">
          <span>
            Showing {start}–{end} of {total}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className={pageBtnClass}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              disabled={page >= pageCount}
              className={pageBtnClass}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </section>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
          <CreateEmployeeModal
            departments={departments.data ?? []}
            onClose={() => setShowCreate(false)}
            onSubmit={(payload) => createMutation.mutate(payload)}
            pending={createMutation.isPending}
            error={createMutation.error as { response?: { data?: { detail?: string } } } | null}
          />
        </div>
      )}
    </div>
  );
}

function CreateEmployeeModal({
  departments,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  departments: { id: number; name: string }[];
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department_id?: number | null;
    designation?: string;
    employee_id?: string;
  }) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [role, setRole] = useState<UserRole>('employee');

  const fieldClass =
    'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
  const labelClass = 'mb-1 block text-xs font-medium text-muted';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      email,
      password,
      role,
      employee_id: employeeId || undefined,
      designation: designation || undefined,
      department_id: departmentId === '' ? null : departmentId,
    });
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-overlay">
      <h2 className="text-lg font-semibold tracking-tight text-ink">Add Employee</h2>
      <p className="mt-0.5 text-sm text-muted">Creates the user account too.</p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block">
          <span className={labelClass}>Full name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={fieldClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Email</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@studio.com"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Temporary password</span>
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className={fieldClass}
          />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Employee ID</span>
            <input
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="EMP-006"
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Designation</span>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Designation"
              className={fieldClass}
            />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Department</span>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))}
              className={fieldClass}
            >
              <option value="">No department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Role</span>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className={fieldClass}>
              {ROLE_ORDER.filter((r) => r === 'admin' || r === 'project_lead' || r === 'employee' || r === 'intern').map(
                (r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>
        {error?.response?.data?.detail && (
          <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
            {error.response.data.detail}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={modalBtnClass}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className={modalPrimaryBtnClass}>
            {pending ? 'Creating…' : 'Create Employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
