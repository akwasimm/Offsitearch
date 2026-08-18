import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface RouteStats {
  total_requests: number;
  rate_limited: number;
  requests_last_60s: number;
  avg_response_ms: number;
}

interface StatsResponse {
  uptime_seconds: number;
  routes: Record<string, RouteStats>;
  total_requests: number;
  total_rate_limited: number;
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function RateLimitDashboard() {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery<StatsResponse>({
    queryKey: ['rate-limit-stats'],
    queryFn: () => api.get('/rate-limit/stats').then((r) => r.data),
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-navy" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-surface rounded-lg">
        <p className="text-danger">Failed to load rate limit stats.</p>
      </div>
    );
  }

  if (!data) return null;

  const routeEntries = Object.entries(data.routes);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface rounded-lg p-4 border border-border">
          <p className="text-sm text-muted">{t('common.total')} Requests</p>
          <p className="text-2xl font-bold text-ink">{data.total_requests.toLocaleString()}</p>
        </div>
        <div className="bg-surface rounded-lg p-4 border border-border">
          <p className="text-sm text-muted">Rate Limited</p>
          <p className="text-2xl font-bold text-danger">{data.total_rate_limited}</p>
        </div>
        <div className="bg-surface rounded-lg p-4 border border-border">
          <p className="text-sm text-muted">Uptime</p>
          <p className="text-2xl font-bold text-navy">{formatUptime(data.uptime_seconds)}</p>
        </div>
      </div>

      <div className="bg-surface rounded-lg border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="font-semibold text-ink">Route Usage</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-warm">
                <th className="text-left p-3 text-muted font-medium">Route</th>
                <th className="text-right p-3 text-muted font-medium">Total</th>
                <th className="text-right p-3 text-muted font-medium">Last 60s</th>
                <th className="text-right p-3 text-muted font-medium">Limited</th>
                <th className="text-right p-3 text-muted font-medium">Avg Response</th>
              </tr>
            </thead>
            <tbody>
              {routeEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted">
                    No API requests recorded yet
                  </td>
                </tr>
              ) : (
                routeEntries.map(([route, stats]) => (
                  <tr key={route} className="border-b border-border hover:bg-surface-warm transition-colors">
                    <td className="p-3 font-mono text-xs text-ink">{route}</td>
                    <td className="p-3 text-right text-ink">{stats.total_requests}</td>
                    <td className="p-3 text-right text-ink">{stats.requests_last_60s}</td>
                    <td className="p-3 text-right">
                      <span className={stats.rate_limited > 0 ? 'text-danger font-semibold' : 'text-graphite'}>
                        {stats.rate_limited}
                      </span>
                    </td>
                    <td className="p-3 text-right text-ink">{stats.avg_response_ms.toFixed(0)}ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
