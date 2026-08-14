import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Loader2, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { createDepartment, getDepartments } from '../../api/employees';
import { EmployeeTabs } from './components/EmployeeTabs';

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
      setError(err.response?.data?.detail ?? 'Failed to create department');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Departments</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Studio teams and their headcount.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <EmployeeTabs />
          {isSuperAdmin && (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
            >
              <Plus className="h-4 w-4" />
              New Department
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.isPending ? (
          <Loader2 className="h-5 w-5 animate-spin text-text-secondary" />
        ) : (
          departments.data?.map((dept) => (
            <div key={dept.id} className="rounded-xl border border-gray-200 bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    dept.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {dept.member_count} member{dept.member_count === 1 ? '' : 's'}
                </span>
              </div>
              <h2 className="mt-3 text-base font-semibold text-text">{dept.name}</h2>
              {dept.description && (
                <p className="mt-1 text-sm text-text-secondary">{dept.description}</p>
              )}
              {dept.head_name && (
                <p className="mt-3 text-xs font-medium text-primary">Head: {dept.head_name}</p>
              )}
            </div>
          ))
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-xl">
            <h2 className="text-lg font-bold text-text">New Department</h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                createMutation.mutate();
              }}
            >
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Department name"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Description (optional)"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
                >
                  {createMutation.isPending ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
