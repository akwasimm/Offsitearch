import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, Plus, Search, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { getDepartments } from '../../api/employees';
import { createUser, getUsers, updateUser } from '../../api/settings';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../components/Toast';
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/constants';
import type {
  Department,
  UserBrief,
  UserCreateInput,
  UserRole,
  UserUpdateInput,
} from '../../lib/types';
import { useAuthStore } from '../../store/authStore';

const ROLE_OPTIONS: UserRole[] = ROLE_ORDER.slice(0, 5);

export function UsersTab() {
  const me = useAuthStore((s) => s.user);
  const isSuperAdmin = me?.role === 'super_admin';
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ editing?: UserBrief } | null>(null);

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
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users…"
            className="w-64 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        {isSuperAdmin && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Add User
          </button>
        )}
      </div>

      {!isSuperAdmin && (
        <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Only super admins can create or modify user accounts.
        </p>
      )}

      {users.isPending ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No users found" description="Try a different search." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-surfaceWarm text-xs uppercase tracking-wide text-text-secondary">
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {isSuperAdmin && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} className="border-b border-gray-50 last:border-0 hover:bg-surfaceWarm">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange text-xs font-bold text-white">
                          {initials(u.name)}
                        </div>
                        <div>
                          <p className="font-medium text-text">{u.name}</p>
                          <p className="text-xs text-text-secondary">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 capitalize text-text">{ROLE_LABELS[u.role]}</td>
                    <td className="px-4 py-2.5 text-text">{u.designation ?? '—'}</td>
                    <td className="px-4 py-2.5 text-text">{u.department ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      {u.is_active ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          Active
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                          Inactive
                        </span>
                      )}
                    </td>
                    {isSuperAdmin && (
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end">
                          <button
                            onClick={() => setModal({ editing: u })}
                            className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100"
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
        <UserFormModal editing={modal.editing} onClose={() => setModal(null)} />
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
  email: string;
  password: string;
  role: UserRole;
  designation: string;
  department_id: string;
  employee_id: string;
  phone: string;
  is_active: boolean;
}

function UserFormModal({ editing, onClose }: { editing?: UserBrief; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const departments = useQuery({ queryKey: ['departments'], queryFn: getDepartments });

  const [form, setForm] = useState<UserFormValues>({
    name: editing?.name ?? '',
    email: editing?.email ?? '',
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
          email: form.email,
          role: form.role,
          designation: form.designation,
          department_id: form.department_id === '' ? null : Number(form.department_id),
          employee_id: form.employee_id,
          is_active: form.is_active,
        };
        if (form.password) payload.password = form.password;
        await updateUser(editing.id, payload);
      } else {
        const payload: UserCreateInput = {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          designation: form.designation,
          department_id: form.department_id === '' ? null : Number(form.department_id),
          employee_id: form.employee_id,
          phone: form.phone,
        };
        await createUser(payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast(editing ? 'User updated' : 'User created', 'success');
      onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <UserRound className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-text">{editing ? 'Edit user' : 'Add user'}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Full name" required>
              <input required value={form.name} onChange={(e) => set('name', e.target.value)} className="input" />
            </Field>
            <Field label="Email" required>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Role">
              <select value={form.role} onChange={(e) => set('role', e.target.value as UserRole)} className="input">
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Employee ID">
              <input
                value={form.employee_id}
                onChange={(e) => set('employee_id', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Designation">
              <input
                value={form.designation}
                onChange={(e) => set('designation', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Department">
              <select
                value={form.department_id}
                onChange={(e) => set('department_id', e.target.value)}
                className="input"
              >
                <option value="">None</option>
                {(departments.data ?? []).map((d: Department) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            {!editing && (
              <Field label="Phone">
                <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className="input" />
              </Field>
            )}
            <Field label={editing ? 'New password (optional)' : 'Password'} required={!editing}>
              <input
                type="password"
                required={!editing}
                minLength={8}
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                className="input"
                placeholder={editing ? 'Leave blank to keep current' : 'Min 8 characters'}
              />
            </Field>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-text">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => set('is_active', e.target.checked)}
                className="rounded border-gray-300"
              />
              Account active (deactivated users cannot log in)
            </label>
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
              disabled={save.isPending || !form.name || !form.email || (!editing && !form.password)}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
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

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs text-text-secondary">
      {label}
      {required ? ' *' : ''}
      <div className="mt-1">{children}</div>
    </label>
  );
}
