import { useQuery } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import { CheckCircle2, FolderKanban, IndianRupee, Users } from 'lucide-react';
import { fetchDashboardSummary } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import type { DashboardSummary } from '../../lib/types';

interface StatCard {
  key: keyof DashboardSummary;
  label: string;
  icon: LucideIcon;
  currency?: boolean;
}

const STAT_CARDS: StatCard[] = [
  { key: 'total_employees', label: 'Total Employees', icon: Users },
  { key: 'present_today', label: 'Present Today', icon: CheckCircle2 },
  { key: 'active_projects', label: 'Active Projects', icon: FolderKanban },
  { key: 'revenue_this_month', label: 'Revenue This Month', icon: IndianRupee, currency: true },
];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isPending } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchDashboardSummary,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Dashboard</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Sprint 0 foundation — modules land from Sprint 1 onward.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          const value = data?.[card.key] ?? 0;
          return (
            <div key={card.key} className="rounded-xl border border-gray-200 bg-card p-5 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="h-5 w-5 text-primary" />
              </div>
              <p className="mt-4 text-2xl font-bold text-text">
                {card.currency ? `₹${value.toLocaleString('en-IN')}` : value}
              </p>
              <p className="mt-1 text-sm text-text-secondary">{card.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            What's next
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-text">
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-secondary" /> Sprint 1 — Attendance module
              (check-in/out, calendar, bulk entry)
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-secondary" /> Sprint 2 — Leave management &
              employee profiles
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-secondary" /> Sprint 3 — Projects & clients
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-secondary" /> Sprint 4 — Tasks, timesheets &
              document management
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-text-secondary/50" /> Sprint 5+ — Finance,
              reports…
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            Auth status
          </h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-secondary">Signed in as</dt>
              <dd className="font-medium text-text">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Role</dt>
              <dd className="font-medium text-text">{user?.role}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Designation</dt>
              <dd className="font-medium text-text">{user?.designation ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">API summary</dt>
              <dd className="font-medium text-text">{isPending ? 'loading…' : 'connected'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
