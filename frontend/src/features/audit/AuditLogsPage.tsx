import { useQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getAuditLogs } from '../../api/auditLogs';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { auditActionLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/date';
import { useTranslation } from 'react-i18next';

const ENTITY_COLORS: Record<string, string> = {
  notice: 'bg-infoSoft text-info',
  meeting: 'bg-navy/10 text-navy',
  site_visit: 'bg-warningSoft text-warning',
  user: 'bg-successSoft text-success',
  setting: 'bg-dangerSoft text-danger',
  holiday: 'bg-orange/10 text-orange',
};

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const selectClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';

export default function AuditLogsPage() {
  const { t } = useTranslation();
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
        <h1 className="text-2xl font-bold text-ink">{t('audit.title')}</h1>
        <p className="mt-1 text-sm text-muted">{t('audit.trailOfChanges')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('audit.searchActionsUsers')}
            className={`${inputClass} w-64 pl-9`}
          />
        </div>
        <select value={entity} onChange={(e) => setEntity(e.target.value)} className={`${selectClass} w-44`}>
          <option value="all">{t('audit.allEntities')}</option>
          {entities.map((e) => (
            <option key={e} value={e}>
              {e.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      {logs.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={t('audit.noAuditEntries')}
          text={t('audit.actionsRecorded')}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surfaceWarm text-xs uppercase tracking-wide text-muted">
                  <th className="px-4 py-3 font-semibold">{t('audit.when')}</th>
                  <th className="px-4 py-3 font-semibold">{t('audit.user')}</th>
                  <th className="px-4 py-3 font-semibold">{t('audit.action')}</th>
                  <th className="px-4 py-3 font-semibold">{t('audit.entity')}</th>
                  <th className="px-4 py-3 font-semibold">{t('audit.target')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-border last:border-0 hover:bg-surfaceWarm">
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">
                      {formatDateTime(l.created_at)}
                    </td>
                    <td className="px-4 py-2.5 text-ink">{l.user_name ?? t('audit.system')}</td>
                    <td className="px-4 py-2.5 text-ink">{auditActionLabel(l.action)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          ENTITY_COLORS[l.entity_type] ?? 'bg-surfaceWarm text-muted'
                        }`}
                      >
                        {l.entity_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-muted">{l.entity_id ?? '—'}</td>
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
