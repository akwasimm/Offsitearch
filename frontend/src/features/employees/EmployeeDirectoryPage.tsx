import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Search, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createEmployee, getDepartments, getEmployees } from '../../api/employees';
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/constants';
import type { UserRole } from '../../lib/types';
import { EmployeeTabs } from './components/EmployeeTabs';

export default function EmployeeDirectoryPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const departments = useQuery({ queryKey: ['departments'], queryFn: getDepartments });

  const employees = useQuery({
    queryKey: ['employees', search, departmentId, page],
    queryFn: () =>
      getEmployees({
        search: search || undefined,
        department_id: departmentId === '' ? undefined : departmentId,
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

  const total = employees.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Employees</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Directory of everyone at the studio.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EmployeeTabs />
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, employee id…"
            className="w-72 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm text-text focus:border-primary focus:outline-none"
          />
        </label>
        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value === '' ? '' : Number(e.target.value));
            setPage(1);
          }}
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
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
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Designation</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {employees.isPending ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-text-secondary" />
                </td>
              </tr>
            ) : employees.data?.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-text-secondary">
                  No employees found.
                </td>
              </tr>
            ) : (
              employees.data?.items.map((emp) => (
                <tr key={emp.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link to={`/employees/${emp.id}`} className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <UserRound className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-medium text-text hover:underline">{emp.name}</p>
                        <p className="text-xs text-text-secondary">
                          {emp.employee_id ?? '—'} · {emp.email}
                        </p>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{emp.department ?? '—'}</td>
                  <td className="px-4 py-3 text-text-secondary">{emp.designation ?? '—'}</td>
                  <td className="px-4 py-3 text-text">{ROLE_LABELS[emp.role]}</td>
                  <td className="px-4 py-3 text-text-secondary">{emp.employment_type}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        emp.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${emp.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`}
                      />
                      {emp.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          Showing {total === 0 ? 0 : (page - 1) * 10 + 1}–{Math.min(page * 10, total)} of {total}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            ← Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={page >= pageCount}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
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
    <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
      <h2 className="text-lg font-bold text-text">Add Employee</h2>
      <p className="mt-1 text-sm text-text-secondary">Creates the user account too.</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <input
          required
          type="password"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Temporary password"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="Employee ID (e.g. EMP-006)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Designation"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            <option value="">No department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            {ROLE_ORDER.filter((r) => r === 'admin' || r === 'project_lead' || r === 'employee' || r === 'intern').map(
              (r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ),
            )}
          </select>
        </div>
        {error?.response?.data?.detail && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.response.data.detail}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
          >
            {pending ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}
