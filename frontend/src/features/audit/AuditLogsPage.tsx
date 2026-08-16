import { useQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getAuditLogs } from '../../api/auditLogs';
import { EmptyState } from '../../components/EmptyState';
import { Loading } from '../../components/Loading';
import { auditActionLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/date';

const ENTITY_COLORS: Record<string, string> = {
  notice: 'bg-sky-50 text-sky-700',
  meeting: 'bg-violet-50 text-violet-700',
  site_visit: 'bg-amber-50 text-amber-700',
  user: 'bg-emerald-50 text-emerald-700',
  setting: 'bg-rose-50 text-rose-700',
  holiday: 'bg-orange-50 text-orange-700',
};

export default function AuditLogsPage() {
  const [entity, setEntity] = useState('all');
  const [search, setSearch] = useState('');

  const logs = useQuery({ queryKey: ['audit-logs', entity], queryFn: () => getAuditLogs({ entity_type: entity === 'all' ? undefined : entity }) });

  const entities = useMemo(() => {
    const set = new Set((logs.data ?? []).map((l) => l.entity_type));
    return Array.from(set);
  }, [logs.data]);

  const filtered = (logs.data ?? []).filter(
    (l) =>
      !search ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      (l.user_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      l.entity_type.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Audit Log</h1>
        <p className="mt-1 text-sm text-text-secondary">A trail of administrative changes across the studio.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions, users…"
            className="w-64 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <select value={entity} onChange={(e) => setEntity(e.target.value)} className="input w-44">
          <option value="all">All entities</option>
          {entities.map((e) => (
            <option key={e} value={e}>
              {e.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {logs.isPending ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No audit entries"
          description="Administrative actions will be recorded here."
          icon={ScrollText}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-surfaceWarm text-xs uppercase tracking-wide text-text-secondary">
                  <th className="px-4 py-3 font-semibold">When</th>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-gray-50 last:border-0 hover:bg-surfaceWarm">
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-text-secondary">
                      {formatDateTime(l.created_at)}
                    </td>
                    <td className="px-4 py-2.5 text-text">{l.user_name ?? 'System'}</td>
                    <td className="px-4 py-2.5 text-text">{auditActionLabel(l.action)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          ENTITY_COLORS[l.entity_type] ?? 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {l.entity_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-text-secondary">{l.entity_id ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
