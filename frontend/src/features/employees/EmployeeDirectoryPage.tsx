import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, Check, ChevronDown, ChevronRight, Copy, Eye, EyeOff, Plus, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createEmployee,
  getDepartments,
  getEmployees,
  getEmployeeSkills,
  updateEmployee,
} from '../../api/employees';
import { Modal } from '../../components/Modal';
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/constants';
import type { EmployeeCreateOut, EmployeeListItem, UserRole } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { EmployeeTabs } from './components/EmployeeTabs';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useTranslation } from 'react-i18next';

const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const pageBtnClass =
  'inline-flex h-8 items-center justify-center gap-1 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30 disabled:cursor-not-allowed disabled:opacity-40';
const secondaryBtnClass =
  'inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30';
const primaryBtnSmallClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:cursor-not-allowed disabled:opacity-60';

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const ROLE_BADGE: Record<string, string> = {
  super_admin: 'bg-danger/10 text-danger',
  admin: 'bg-orange/10 text-orange',
  project_lead: 'bg-navy/10 text-navy',
  employee: 'bg-graphite/10 text-graphite',
  intern: 'bg-success/10 text-success',
};

interface DepartmentGroup {
  name: string;
  employees: EmployeeListItem[];
}

export default function EmployeeDirectoryPage() {
  const { t } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [skill, setSkill] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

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
        page_size: 50,
      }),
  });

  const [createdCredentials, setCreatedCredentials] = useState<EmployeeCreateOut | null>(null);

  const createMutation = useMutation({
    mutationFn: createEmployee,
    onSuccess: (data) => {
      setShowCreate(false);
      setCreatedCredentials(data);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => updateEmployee(id, { is_active: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });

  const groups = useMemo(() => {
    const empMap = new Map<string, EmployeeListItem[]>();
    if (employees.data?.items) {
      for (const emp of employees.data.items) {
        const dept = emp.department ?? 'Unassigned';
        if (!empMap.has(dept)) empMap.set(dept, []);
        empMap.get(dept)!.push(emp);
      }
    }
    const result: DepartmentGroup[] = [];
    if (departments.data) {
      for (const dept of departments.data) {
        result.push({ name: dept.name, employees: empMap.get(dept.name) ?? [] });
      }
    }
    const assignedNames = new Set(departments.data?.map((d) => d.name) ?? []);
    for (const [name, items] of empMap) {
      if (!assignedNames.has(name)) {
        result.push({ name, employees: items });
      }
    }
    result.sort((a, b) => {
      if (a.name === 'Unassigned') return 1;
      if (b.name === 'Unassigned') return -1;
      return a.name.localeCompare(b.name);
    });
    return result;
  }, [employees.data?.items, departments.data]);

  const total = employees.data?.total ?? 0;

  function toggleGroup(name: string) {
    setCollapsed((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{t('employees.title')}</h1>
             <p className="mt-1 text-sm text-muted">{t('employees.directoryOfEveryone')}</p>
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
            placeholder={t('employees.searchPlaceholder')}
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
          <option value="">{t('attendance.allDepartments')}</option>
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
          <option value="">{t('employees.allSkills')}</option>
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
          <option value="all">{t('employees.allStatuses')}</option>
          <option value="active">{t('employees.activeOnly')}</option>
          <option value="inactive">{t('employees.inactiveOnly')}</option>
        </select>
        {!employees.isPending && employees.data && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink">
            {total} {total === 1 ? 'employee' : 'employees'}
          </span>
        )}
      </div>

      {employees.isPending ? (
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <Skeleton className="mb-4 h-5 w-40" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Skeleton key={j} className="h-24 w-full rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : employees.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-12 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
           <p className="text-sm font-medium text-ink">{t('employees.couldntLoadDirectory')}</p>
          <button onClick={() => employees.refetch()} className={pageBtnClass}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t('employees.noEmployeesFound')}
          text={t('employees.tryDifferentSearch')}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => {
            const isCollapsed = collapsed[group.name];
            return (
              <div key={group.name} className="rounded-lg border border-border bg-surface shadow-card">
                <button
                  onClick={() => toggleGroup(group.name)}
                  className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-surfaceWarm"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
                  )}
                  <Building2 className="h-4 w-4 shrink-0 text-navy" />
                  <span className="text-sm font-semibold text-ink">{group.name}</span>
                  <span className="rounded-full bg-navy/5 px-2 py-0.5 text-xs font-medium text-navy">
                    {group.employees.length}
                  </span>
                </button>
                {!isCollapsed && (
                  <div className="grid grid-cols-1 gap-3 border-t border-border px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
                    {group.employees.map((emp) => (
                      <Link
                        key={emp.id}
                        to={`/employees/${emp.id}`}
                        className="group rounded-lg border border-border bg-paper/40 p-4 transition hover:border-orange/40 hover:shadow-card"
                      >
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy/5 text-xs font-semibold text-navy">
                            {initials(emp.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink group-hover:underline">
                              {emp.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {emp.designation ?? '—'}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {emp.employee_id ?? '—'} · {emp.email}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${ROLE_BADGE[emp.role] ?? 'bg-graphite/10 text-graphite'}`}>
                            {ROLE_LABELS[emp.role as UserRole] ?? emp.role}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${emp.is_active ? 'bg-success' : 'bg-muted'}`}
                            />
                            <span className="text-xs text-muted">
                              {emp.is_active ? t('common.active') : t('common.inactive')}
                            </span>
                          </span>
                        </div>
                        {!emp.is_active && isSuperAdmin && (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              restoreMutation.mutate(emp.id);
                            }}
                            disabled={restoreMutation.isPending}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-navy underline-offset-2 hover:underline"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {total > 50 && (
        <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span>
            Page {page} of {Math.max(1, Math.ceil(total / 50))}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className={pageBtnClass}
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(Math.ceil(total / 50), p + 1))}
              disabled={page >= Math.ceil(total / 50)}
              className={pageBtnClass}
            >
              Next
            </button>
          </div>
        </footer>
      )}

      {showCreate && (
        <Modal onClose={() => setShowCreate(false)} maxWidth="max-w-md">
          <CreateEmployeeModal
            departments={departments.data ?? []}
            onClose={() => setShowCreate(false)}
            onSubmit={(payload) => createMutation.mutate(payload)}
            pending={createMutation.isPending}
            error={createMutation.error as { response?: { data?: { detail?: string } } } | null}
          />
        </Modal>
      )}

      {createdCredentials && (
        <CredentialsCard
          credentials={createdCredentials}
          onClose={() => setCreatedCredentials(null)}
        />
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
    contact_email?: string;
    role: UserRole;
    department_id?: number | null;
    designation?: string;
    employee_id?: string;
  }) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [role, setRole] = useState<UserRole>('employee');

  const fieldClass =
    'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
  const labelClass = 'mb-1 block text-xs font-medium text-muted';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      contact_email: contactEmail || undefined,
      role,
      employee_id: employeeId || undefined,
      designation: designation || undefined,
      department_id: departmentId === '' ? null : departmentId,
    });
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-overlay">
      <h2 className="text-lg font-semibold tracking-tight text-ink">{t('employees.addEmployee')}</h2>
      <p className="mt-0.5 text-sm text-muted">{t('employees.loginEmailAutoGenerated')}</p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block">
          <span className={labelClass}>{t('employees.fullNameRequired')}</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={fieldClass} />
        </label>
        <label className="block">
          <span className={labelClass}>{t('employees.contactEmailOptional')}</span>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="personal@email.com"
            className={fieldClass}
          />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>{t('employees.employeeId')}</span>
            <input
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="EMP-006"
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>{t('employees.designation')}</span>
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
            <span className={labelClass}>{t('employees.department')}</span>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))}
              className={fieldClass}
            >
              <option value="">{t('employees.noDepartment')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>{t('common.role')}</span>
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
          <button type="button" onClick={onClose} className={secondaryBtnClass}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className={primaryBtnSmallClass}>
            {pending ? 'Creating…' : 'Create Employee'}
          </button>
        </div>
      </form>
    </div>
  );
}


function CredentialsCard({
  credentials,
  onClose,
}: {
  credentials: EmployeeCreateOut;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  function copyToClipboard(text: string, field: 'email' | 'password') {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  return (
    <Modal onClose={onClose} maxWidth="max-w-md">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">{t('employees.employeeCreated')}</h2>
            <p className="text-sm text-muted">{t('employees.shareCredentialsWith', { name: credentials.name })}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3 rounded-lg border border-border bg-paper/60 p-4">
          <div>
            <p className="text-xs font-medium text-muted">{t('employees.loginEmail')}</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded bg-navy/5 px-2 py-1.5 text-sm font-medium text-ink">{credentials.email}</code>
              <button
                onClick={() => copyToClipboard(credentials.email, 'email')}
                className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
              >
                {copiedField === 'email' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted">{t('common.password')}</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded bg-navy/5 px-2 py-1.5 text-sm font-medium text-ink">
                {showPassword ? credentials.generated_password : '••••••'}
              </code>
              <button
                onClick={() => setShowPassword((v) => !v)}
                className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button
                onClick={() => copyToClipboard(credentials.generated_password, 'password')}
                className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
              >
                {copiedField === 'password' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button onClick={onClose} className={primaryBtnSmallClass}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
