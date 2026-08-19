import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, Pencil, Plus, Search, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { getDepartments, getUserCredentials, type UserCredentials } from '../../api/employees';
import { createUser, getUsers, updateUser } from '../../api/settings';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/Toast';
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/constants';
import type {
  Department,
  UserAdminCreateOut,
  UserBrief,
  UserCreateInput,
  UserRole,
  UserUpdateInput,
} from '../../lib/types';
import { useAuthStore } from '../../store/authStore';

const ROLE_OPTIONS: UserRole[] = ROLE_ORDER.slice(0, 5);

const ROLE_RANK: Record<string, number> = {
  super_admin: 0,
  admin: 1,
  project_lead: 2,
  employee: 3,
  intern: 4,
};

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const selectClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:opacity-50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 disabled:opacity-50';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

export function UsersTab() {
  const me = useAuthStore((s) => s.user);
  const isSuperAdmin = me?.role === 'super_admin';
  const myRank = me ? ROLE_RANK[me.role] ?? 99 : 99;
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ editing?: UserBrief } | null>(null);
  const [createdCredentials, setCreatedCredentials] = useState<UserAdminCreateOut | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<UserCredentials | null>(null);

  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => getUsers({ active_only: false }) });

  const filtered = (users.data ?? []).filter(
    (u) =>
      !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users…"
            className={`${inputClass} w-64 pl-9`}
          />
        </div>
        {isSuperAdmin && (
          <button onClick={() => setModal({})} className={primaryBtnClass}>
            <Plus className="h-4 w-4" /> Add User
          </button>
        )}
      </div>

      {!isSuperAdmin && (
        <p className="rounded-lg bg-warningSoft px-4 py-2 text-sm text-warning">
          Only super admins can create or modify user accounts.
        </p>
      )}

      {users.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={UserRound} title="No users found" text="Try a different search." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surfaceWarm text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {(isSuperAdmin || me?.role === 'admin') && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-border last:border-0 hover:bg-surfaceWarm">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange text-xs font-bold text-white">
                          {initials(u.name)}
                        </div>
                        <div>
                          <p className="font-medium text-ink">{u.name}</p>
                          <p className="text-xs text-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 capitalize text-ink">{ROLE_LABELS[u.role]}</td>
                    <td className="px-4 py-2.5 text-ink">{u.designation ?? '—'}</td>
                    <td className="px-4 py-2.5 text-ink">{u.department ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      {u.is_active ? (
                        <span className="rounded-full bg-successSoft px-2 py-0.5 text-xs font-medium text-success">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-dangerSoft px-2 py-0.5 text-xs font-medium text-danger">
                          Inactive
                        </span>
                      )}
                    </td>
                    {(isSuperAdmin || me?.role === 'admin') && (
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          {ROLE_RANK[u.role] > myRank && (
                            <button
                              onClick={() => getUserCredentials(u.id).then(setCredentialsModal).catch(() => {})}
                              className="rounded-lg p-1.5 text-muted transition hover:bg-surfaceWarm hover:text-ink"
                              title="View credentials"
                            >
                              <KeyRound className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setModal({ editing: u })}
                            className="rounded-lg p-1.5 text-muted transition hover:bg-surfaceWarm hover:text-ink"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <UserFormModal
          editing={modal.editing}
          onClose={() => setModal(null)}
          onCreated={(data) => {
            setModal(null);
            setCreatedCredentials(data);
          }}
        />
      )}

      {createdCredentials && (
        <CredentialsCard
          credentials={createdCredentials}
          onClose={() => setCreatedCredentials(null)}
        />
      )}

      {credentialsModal && (
        <CredentialsModal
          data={credentialsModal}
          onClose={() => setCredentialsModal(null)}
        />
      )}
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

interface UserFormValues {
  name: string;
  contact_email: string;
  password: string;
  role: UserRole;
  designation: string;
  department_id: string;
  employee_id: string;
  phone: string;
  is_active: boolean;
}

function UserFormModal({ editing, onClose, onCreated }: { editing?: UserBrief; onClose: () => void; onCreated?: (data: UserAdminCreateOut) => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const departments = useQuery({ queryKey: ['departments'], queryFn: getDepartments });

  const [form, setForm] = useState<UserFormValues>({
    name: editing?.name ?? '',
    contact_email: editing?.contact_email ?? '',
    password: '',
    role: editing?.role ?? 'employee',
    designation: editing?.designation ?? '',
    department_id: editing?.department_id ? String(editing.department_id) : '',
    employee_id: editing?.employee_id ?? '',
    phone: '',
    is_active: editing?.is_active ?? true,
  });

  const save = useMutation({
    mutationFn: async () => {
      if (editing) {
        const payload: UserUpdateInput = {
          name: form.name,
          contact_email: form.contact_email || null,
          role: form.role,
          designation: form.designation,
          department_id: form.department_id === '' ? null : Number(form.department_id),
          employee_id: form.employee_id,
          is_active: form.is_active,
        };
        if (form.password) payload.password = form.password;
        return await updateUser(editing.id, payload);
      } else {
        const payload: UserCreateInput = {
          name: form.name,
          contact_email: form.contact_email || undefined,
          password: form.password || undefined,
          role: form.role,
          designation: form.designation,
          department_id: form.department_id === '' ? null : Number(form.department_id),
          employee_id: form.employee_id,
          phone: form.phone,
        };
        return await createUser(payload);
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      if (!editing && data && 'generated_password' in data) {
        onCreated?.(data as UserAdminCreateOut);
      } else {
        toast(editing ? 'User updated' : 'User created', 'success');
        onClose();
      }
    },
    onError: (err) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast(detail ?? 'Failed to save user', 'error');
    },
  });

  function set<K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/10 text-navy">
              <UserRound className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-ink">{editing ? 'Edit user' : 'Add user'}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className={modalLabelClass}>
              Full name *
              <input required value={form.name} onChange={(e) => set('name', e.target.value)} className={`${inputClass} mt-1`} />
            </label>
            <label className={modalLabelClass}>
              Contact email (optional)
              <input
                type="email"
                value={form.contact_email}
                onChange={(e) => set('contact_email', e.target.value)}
                placeholder="personal@email.com"
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Role
              <select value={form.role} onChange={(e) => set('role', e.target.value as UserRole)} className={`${selectClass} mt-1`}>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
            <label className={modalLabelClass}>
              Employee ID
              <input
                value={form.employee_id}
                onChange={(e) => set('employee_id', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Designation
              <input
                value={form.designation}
                onChange={(e) => set('designation', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Department
              <select
                value={form.department_id}
                onChange={(e) => set('department_id', e.target.value)}
                className={`${selectClass} mt-1`}
              >
                <option value="">None</option>
                {(departments.data ?? []).map((d: Department) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            {!editing && (
              <label className={modalLabelClass}>
                Phone
                <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className={`${inputClass} mt-1`} />
              </label>
            )}
            <label className={modalLabelClass}>
              {editing ? 'New password (optional)' : 'Password (optional)'}
              <input
                type="password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                className={`${inputClass} mt-1`}
                placeholder={editing ? 'Leave blank to keep current' : 'Auto-generated if blank'}
              />
            </label>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => set('is_active', e.target.checked)}
                className="rounded border-border"
              />
              Account active (deactivated users cannot log in)
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={save.isPending || !form.name}
              className={primaryBtnClass}
            >
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Create user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CredentialsCard({
  credentials,
  onClose,
}: {
  credentials: UserAdminCreateOut;
  onClose: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  function copyToClipboard(text: string, field: 'email' | 'password') {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-success/30 bg-surface p-6 shadow-overlay">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 text-success">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">User Created</h2>
            <p className="text-sm text-muted">Share these credentials with {credentials.name}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3 rounded-lg border border-border bg-paper/60 p-4">
          <div>
            <p className="text-xs font-medium text-muted">Login Email</p>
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
            <p className="text-xs font-medium text-muted">Password</p>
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
          <button onClick={onClose} className={primaryBtnClass}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function CredentialsModal({ data, onClose }: { data: UserCredentials; onClose: () => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  function copyToClipboard(text: string, field: 'email' | 'password') {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-navy/20 bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/10 text-navy">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-ink">User Credentials</h2>
              <p className="text-sm text-muted">{data.name}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 space-y-3 rounded-lg border border-border bg-paper/60 p-4">
          <div>
            <p className="text-xs font-medium text-muted">Login Email</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded bg-navy/5 px-2 py-1.5 text-sm font-medium text-ink">{data.email}</code>
              <button
                onClick={() => copyToClipboard(data.email, 'email')}
                className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
              >
                {copiedField === 'email' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Password</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded bg-navy/5 px-2 py-1.5 text-sm font-medium text-ink">
                {data.password ? (showPassword ? data.password : '••••••') : 'Not set'}
              </code>
              {data.password && (
                <>
                  <button
                    onClick={() => setShowPassword((v) => !v)}
                    className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => copyToClipboard(data.password!, 'password')}
                    className="rounded p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink"
                  >
                    {copiedField === 'password' ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Passwords are only visible to admins above this user's role level.
        </p>
        <div className="mt-4 flex justify-end">
          <button onClick={onClose} className={primaryBtnClass}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
