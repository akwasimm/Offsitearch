import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Network, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getOrgChart } from '../../api/employees';
import { ROLE_LABELS } from '../../lib/constants';
import type { OrgChartNode } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { EmployeeTabs } from './components/EmployeeTabs';

const smallBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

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

function NodeCard({ node, depth }: { node: OrgChartNode; depth: number }) {
  return (
    <div className="flex flex-col items-center" style={{ minWidth: '10rem' }}>
      <Link
        to={`/employees/${node.user_id}`}
        className="w-44 rounded-lg border border-border bg-surface p-4 text-center shadow-card transition hover:border-orange/50 hover:shadow-overlay"
      >
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-navy/5 text-sm font-semibold text-navy">
          {initials(node.name)}
        </span>
        <p className="mt-2 truncate text-sm font-medium text-ink">{node.name}</p>
        <p className="truncate text-xs text-muted">{node.designation ?? '—'}</p>
        <span className="mt-2 inline-flex items-center rounded-full bg-navy/5 px-2 py-0.5 text-[11px] font-medium text-navy">
          {ROLE_LABELS[node.role]}
        </span>
      </Link>
      {node.children.length > 0 && (
        <>
          <div className="h-6 w-px bg-border" />
          <div className="flex items-start justify-center gap-6 border-t border-border pt-6">
            {node.children.map((child) => (
              <div key={child.user_id} className="flex flex-col items-center">
                <div className="h-6 w-px bg-border" />
                <NodeCard node={child} depth={depth + 1} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function OrgChartPage() {
  const user = useAuthStore((s) => s.user);
  const chart = useQuery({ queryKey: ['employees', 'org-chart'], queryFn: getOrgChart });

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Org Chart</h1>
          <p className="mt-1 text-sm text-muted">Reporting structure built from each employee's manager.</p>
        </div>
        <EmployeeTabs role={user?.role} />
      </header>

      <section className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card">
        {chart.isPending ? (
          <div className="flex flex-col items-center gap-4 py-16">
            <Skeleton className="h-44 w-44 rounded-lg" />
            <Skeleton className="h-10 w-64" />
          </div>
        ) : chart.isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <AlertCircle className="h-6 w-6 text-danger" />
            <p className="text-sm font-medium text-ink">Couldn't load the org chart.</p>
            <button onClick={() => chart.refetch()} className={smallBtnClass}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : chart.data?.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <Network className="h-8 w-8 text-border" />
            <p className="text-sm font-medium text-ink">No reporting structure set up yet.</p>
            <p className="text-xs text-muted">The chart will appear once employees have a manager assigned.</p>
          </div>
        ) : (
          <div className="flex min-h-[400px] justify-center p-8">
            {chart.data?.map((root) => <NodeCard key={root.user_id} node={root} depth={0} />)}
          </div>
        )}
      </section>
    </div>
  );
}
