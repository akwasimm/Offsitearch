import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronRight, Loader2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProjectBoard, getProjects, updatePhase } from '../../api/projects';
import { canAccess, phaseStatusMeta } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import { encodeId } from '../../lib/obfuscate';
import type { PhaseStatus } from '../../lib/types';
import { ProjectTabs } from './components/ProjectTabs';
import { useTranslation } from 'react-i18next';

function nextPhase(state: PhaseStatus): { status: PhaseStatus; completion_pct: number } {
  if (state === 'completed') return { status: 'in_progress', completion_pct: 0 };
  if (state === 'delayed') return { status: 'in_progress', completion_pct: 50 };
  if (state === 'not_started') return { status: 'in_progress', completion_pct: 50 };
  return { status: 'completed', completion_pct: 100 };
}

export default function ProjectBoardPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const projects = useQuery({
    queryKey: ['projects-options'],
    queryFn: () => getProjects({ page_size: 100, status: undefined }),
  });

  const active = selectedId ?? projects.data?.items[0]?.id ?? null;
  const canManage =
    canAccess(user?.role, 'admin') ||
    (user?.role === 'project_lead' &&
      projects.data?.items.find((p) => p.id === active)?.project_lead_id === user.id);

  const board = useQuery({
    queryKey: ['board', active],
    queryFn: () => getProjectBoard(active as number),
    enabled: active !== null,
  });

  const phaseMutation = useMutation({
    mutationFn: ({ phaseId, payload }: { phaseId: number; payload: { status?: PhaseStatus; completion_pct?: number } }) =>
      updatePhase(active as number, phaseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['board', active] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t('projects.projectBoard')}</h1>
          <p className="mt-1 text-sm text-graphite">
            {t('projects.phaseKanban')} — click a card to advance it through Not Started → In Progress → Completed.
          </p>
        </div>
        <ProjectTabs />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {projects.data?.items.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelectedId(p.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              active === p.id
                ? 'bg-navy text-white'
                : 'border border-border bg-surface text-graphite hover:bg-surfaceWarm hover:text-ink'
            }`}
          >
            {p.project_code}
          </button>
        ))}
      </div>

      {board.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-graphite" />
        </div>
      ) : !board.data ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center text-graphite">
          No projects yet.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/projects/${encodeId(board.data.id)}`}
              className="text-lg font-semibold text-ink hover:text-orange"
            >
              {board.data.name}
              <ChevronRight className="ml-1 inline h-4 w-4" />
            </Link>
            <span className="text-sm text-graphite">
              Overall progress <span className="font-bold text-ink">{board.data.progress_pct}%</span>
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {board.data.columns.map((col) => {
              const meta = phaseStatusMeta(col.status);
              return (
                <div key={col.status} className="rounded-xl border border-border bg-surfaceWarm/60">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-muted/20 px-2 py-0.5 text-xs font-medium text-graphite">
                      {col.phases.length}
                    </span>
                  </div>
                  <div className="space-y-2 p-3">
                    {col.phases.length === 0 && (
                      <p className="py-4 text-center text-xs text-graphite">Empty</p>
                    )}
                    {col.phases.map((phase) => (
                      <div
                        key={phase.id}
                        className="w-full rounded-lg border border-border bg-surface p-3 text-left shadow-sm transition hover:border-navy/40"
                      >
                        <button
                          disabled={!canManage}
                          onClick={() => {
                            phaseMutation.mutate({
                              phaseId: phase.id,
                              payload: nextPhase(phase.status),
                            });
                          }}
                          title={canManage ? 'Click to advance status' : 'Read-only'}
                          className="w-full text-left disabled:cursor-default"
                        >
                          <p className="text-sm font-medium text-ink">{phase.name}</p>
                          <p className="mt-1 text-xs text-graphite">
                            {phase.start_date ?? '—'} → {phase.end_date ?? '—'}
                          </p>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-border/50">
                            <div
                              className={`h-full rounded-full ${PHASE_BAR_COLOR[phase.status]}`}
                              style={{ width: `${Math.min(Number(phase.completion_pct), 100)}%` }}
                            />
                          </div>
                          <p className="mt-1 flex items-center justify-between text-xs text-graphite">
                            <span>{phase.completion_pct}%</span>
                            {phase.status === 'completed' && (
                              <span className="inline-flex items-center gap-0.5">
                                <RotateCcw className="h-3 w-3" /> reset
                              </span>
                            )}
                            {phase.status === 'delayed' && (
                              <span className="inline-flex items-center gap-0.5 text-danger">
                                <AlertTriangle className="h-3 w-3" /> recover
                              </span>
                            )}
                          </p>
                        </button>
                        {canManage && phase.status !== 'delayed' && phase.status !== 'completed' && (
                          <button
                            onClick={() =>
                              phaseMutation.mutate({ phaseId: phase.id, payload: { status: 'delayed', completion_pct: 50 } })
                            }
                            className="mt-2 w-full rounded-md border border-danger/30 px-2 py-1 text-xs font-medium text-danger transition hover:bg-dangerSoft"
                          >
                            Mark delayed
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const PHASE_BAR_COLOR: Record<PhaseStatus, string> = {
  not_started: 'bg-muted/40',
  in_progress: 'bg-navy',
  completed: 'bg-success',
  delayed: 'bg-danger',
};
