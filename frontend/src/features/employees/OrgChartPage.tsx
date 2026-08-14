import { useQuery } from '@tanstack/react-query';
import { Loader2, Network } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getOrgChart } from '../../api/employees';
import { ROLE_LABELS } from '../../lib/constants';
import type { OrgChartNode } from '../../lib/types';
import { EmployeeTabs } from './components/EmployeeTabs';

function NodeCard({ node, depth }: { node: OrgChartNode; depth: number }) {
  return (
    <div className="flex flex-col items-center" style={{ minWidth: '10rem' }}>
      <Link
        to={`/employees/${node.user_id}`}
        className="w-40 rounded-xl border border-gray-200 bg-card p-3 text-center shadow-sm transition hover:border-primary hover:shadow"
      >
        <p className="truncate text-sm font-semibold text-text">{node.name}</p>
        <p className="truncate text-xs text-text-secondary">{node.designation ?? '—'}</p>
        <p className="mt-1 text-xs font-medium text-primary">{ROLE_LABELS[node.role]}</p>
      </Link>
      {node.children.length > 0 && (
        <>
          <div className="h-6 w-px bg-gray-300" />
          <div className="flex items-start justify-center gap-6 border-t border-gray-300 pt-6">
            {node.children.map((child) => (
              <div key={child.user_id} className="flex flex-col items-center">
                <div className="h-6 w-px bg-gray-300" />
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
  const chart = useQuery({ queryKey: ['employees', 'org-chart'], queryFn: getOrgChart });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Org Chart</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Reporting structure built from each employee's manager.
          </p>
        </div>
        <EmployeeTabs />
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-card p-8 shadow-sm">
        {chart.isPending ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
          </div>
        ) : chart.data?.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-text-secondary">
            <Network className="h-8 w-8" />
            <p className="mt-3 text-sm">No reporting structure set up yet.</p>
          </div>
        ) : (
          <div className="flex justify-center">
            {chart.data?.map((root) => <NodeCard key={root.user_id} node={root} depth={0} />)}
          </div>
        )}
      </div>
    </div>
  );
}
