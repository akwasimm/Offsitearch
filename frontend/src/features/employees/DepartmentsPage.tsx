import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { createDepartment, getDepartments } from '../../api/employees';
import { EmployeeTabs } from './components/EmployeeTabs';

const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:cursor-not-allowed disabled:opacity-60';
const secondaryBtnClass =
  'inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const fieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

export default function DepartmentsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isSuperAdmin = currentUser?.role === 'super_admin';

  const departments = useQuery({ queryKey: ['departments'], queryFn: getDepartments });

  const createMutation = useMutation({
    mutationFn: () => createDepartment({ name, description: description || undefined }),
    onSuccess: () => {
      setShowCreate(false);
      setName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      setError(err.response?.data?.detail ?? 'Failed to create department. Please try again.');
    },
  });

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-ink">Departments</h1>
            <p className="mt-1 text-sm text-muted">Studio teams and their headcount.</p>
          </div>
          {isSuperAdmin && (
            <button onClick={() => setShowCreate(true)} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              New Department
            </button>
          )}
        </div>
        <EmployeeTabs />
      </header>

      {departments.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : departments.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-12 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-ink">Couldn't load departments.</p>
          <button onClick={() => departments.refetch()} className={secondaryBtnClass}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : departments.data?.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-12 text-center">
          <Building2 className="h-8 w-8 text-border" />
          <p className="text-sm font-medium text-ink">No departments yet.</p>
          <p className="text-xs text-muted">Create your first department to start organising the studio.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.data?.map((dept) => (
            <div key={dept.id} className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy/5 text-navy">
                  <Building2 className="h-5 w-5" />
                </span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    dept.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {dept.member_count} {dept.member_count === 1 ? 'member' : 'members'}
                </span>
              </div>
              <h2 className="mt-3 text-base font-semibold tracking-tight text-ink">{dept.name}</h2>
              {dept.description && <p className="mt-1 text-sm text-muted">{dept.description}</p>}
              {dept.head_name && (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-navy">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-orange" />
                  Head: {dept.head_name}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
          <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 shadow-overlay">
            <h2 className="text-lg font-semibold tracking-tight text-ink">New Department</h2>
            <p className="mt-0.5 text-sm text-muted">Add a team to the studio.</p>
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                createMutation.mutate();
              }}
            >
              <label className="block">
                <span className={labelClass}>Department name</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Department name"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Description</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Description (optional)"
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </label>
              {error && (
                <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
                  {error}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowCreate(false)} className={secondaryBtnClass}>
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending} className={primaryBtnClass}>
                  {createMutation.isPending ? 'Creating…' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
