import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronRight, Loader2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProjectBoard, getProjects, updatePhase } from '../../api/projects';
import { canAccess, phaseStatusMeta } from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import type { PhaseStatus } from '../../lib/types';
import { ProjectTabs } from './components/ProjectTabs';

function nextPhase(state: PhaseStatus): { status: PhaseStatus; completion_pct: number } {
  if (state === 'completed') return { status: 'in_progress', completion_pct: 0 };
  if (state === 'delayed') return { status: 'in_progress', completion_pct: 50 };
  if (state === 'not_started') return { status: 'in_progress', completion_pct: 50 };
  return { status: 'completed', completion_pct: 100 };
}

export default function ProjectBoardPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canManage = canAccess(user?.role, 'project_lead');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const projects = useQuery({
    queryKey: ['projects-options'],
    queryFn: () => getProjects({ page_size: 100, status: undefined }),
  });

  const active = selectedId ?? projects.data?.items[0]?.id ?? null;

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
          <h1 className="text-2xl font-bold text-text">Project Board</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Phase kanban — click a card to advance it through Not Started → In Progress → Completed.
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
                ? 'bg-primary text-white'
                : 'border border-gray-200 bg-card text-text-secondary hover:bg-gray-50 hover:text-text'
            }`}
          >
            {p.project_code}
          </button>
        ))}
      </div>

      {board.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : !board.data ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
          No projects yet.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/projects/${board.data.id}`}
              className="text-lg font-semibold text-text hover:text-primary"
            >
              {board.data.name}
              <ChevronRight className="ml-1 inline h-4 w-4" />
            </Link>
            <span className="text-sm text-text-secondary">
              Overall progress <span className="font-bold text-text">{board.data.progress_pct}%</span>
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {board.data.columns.map((col) => {
              const meta = phaseStatusMeta(col.status);
              return (
                <div key={col.status} className="rounded-xl border border-gray-200 bg-gray-50/60">
                  <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-text-secondary">
                      {col.phases.length}
                    </span>
                  </div>
                  <div className="space-y-2 p-3">
                    {col.phases.length === 0 && (
                      <p className="py-4 text-center text-xs text-text-secondary">Empty</p>
                    )}
                    {col.phases.map((phase) => (
                      <div
                        key={phase.id}
                        className="w-full rounded-lg border border-gray-200 bg-card p-3 text-left shadow-sm transition hover:border-primary/40"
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
                          <p className="text-sm font-medium text-text">{phase.name}</p>
                          <p className="mt-1 text-xs text-text-secondary">
                            {phase.start_date ?? '—'} → {phase.end_date ?? '—'}
                          </p>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className={`h-full rounded-full ${PHASE_BAR_COLOR[phase.status]}`}
                              style={{ width: `${Math.min(Number(phase.completion_pct), 100)}%` }}
                            />
                          </div>
                          <p className="mt-1 flex items-center justify-between text-xs text-text-secondary">
                            <span>{phase.completion_pct}%</span>
                            {phase.status === 'completed' && (
                              <span className="inline-flex items-center gap-0.5">
                                <RotateCcw className="h-3 w-3" /> reset
                              </span>
                            )}
                            {phase.status === 'delayed' && (
                              <span className="inline-flex items-center gap-0.5 text-red-600">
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
                            className="mt-2 w-full rounded-md border border-red-100 px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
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
  not_started: 'bg-gray-300',
  in_progress: 'bg-sky-500',
  completed: 'bg-emerald-500',
  delayed: 'bg-red-500',
};
