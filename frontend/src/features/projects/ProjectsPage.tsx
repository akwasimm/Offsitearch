import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getClients } from '../../api/clients';
import { getEmployees } from '../../api/employees';
import { createProject, getPhaseTemplates, getProjects } from '../../api/projects';
import {
  canAccess,
  formatINR,
  projectTypeLabel,
  PROJECT_STATUS_OPTIONS,
  PROJECT_TYPE_OPTIONS,
} from '../../lib/constants';
import { toISODate } from '../../lib/date';
import type { ProjectCreateInput, ProjectListItem, ProjectType } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { ProjectStatusBadge } from './components/ProjectStatusBadge';
import { ProjectTabs } from './components/ProjectTabs';

const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const pageBtnClass =
  'inline-flex h-8 items-center justify-center gap-1 rounded-md border border-border bg-surface px-2.5 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40';
const fieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const labelClass = 'mb-1 block text-xs font-medium text-muted';

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-graphite/10 ${className}`} />;
}

function ProjectCard({ project }: { project: ProjectListItem }) {
  const raw = Number(project.progress_pct) || 0;
  const progress = Math.min(raw, 100);
  const progressLabel = parseFloat(progress.toFixed(2));
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col rounded-lg border border-border bg-surface p-5 shadow-card transition hover:border-orange/40 hover:shadow-overlay focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy/5 text-navy">
          <FolderKanban className="h-5 w-5" />
        </span>
        <ProjectStatusBadge status={project.status} />
      </div>

      <h3 className="mt-4 text-lg font-semibold tracking-tight text-ink group-hover:text-navyDark">
        {project.name}
      </h3>
      <p className="mt-0.5 text-xs text-muted">
        {project.project_code} · {projectTypeLabel(project.project_type)}
      </p>

      {project.client_name && (
        <p className="mt-4 flex items-center gap-1.5 text-sm font-medium text-ink">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-muted" />
          {project.client_name}
        </p>
      )}
      {project.location && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          <MapPin className="h-3 w-3 shrink-0" />
          {project.location}
        </p>
      )}

      <div className="flex-1" />

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">Progress</span>
          <span className="font-medium tabular-nums text-ink">{progressLabel}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border/70">
          <div
            className={`h-full rounded-full transition-all ${progress > 0 ? 'bg-success' : ''}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        {project.studio_fee && (
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-muted">Studio fee</span>
            <span className="font-medium tabular-nums text-graphite">{formatINR(project.studio_fee)}</span>
          </div>
        )}
        {project.hours_logged !== null && (
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">Hours logged</span>
            <span className="font-medium tabular-nums text-graphite">
              {Number(project.hours_logged)}h
              {project.studio_fee && Number(project.studio_fee) > 0 && (
                <span className="ml-1 text-muted">
                  · {formatINR(Number(project.studio_fee) / Number(project.hours_logged))}/hr
                </span>
              )}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [leadFilter, setLeadFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const filtersActive = Boolean(search || type || status || clientFilter || leadFilter);

  const projects = useQuery({
    queryKey: ['projects', search, type, status, clientFilter, leadFilter, page],
    queryFn: () =>
      getProjects({
        search: search || undefined,
        project_type: type || undefined,
        status: status || undefined,
        client_id: clientFilter === '' ? undefined : Number(clientFilter),
        lead_id: leadFilter === '' ? undefined : Number(leadFilter),
        page,
        page_size: 9,
      }),
  });

  const clients = useQuery({ queryKey: ['clients-options'], queryFn: () => getClients({ page_size: 100 }) });
  const employees = useQuery({
    queryKey: ['employees-options'],
    queryFn: () => getEmployees({ active_only: true, page_size: 100 }),
  });
  const templates = useQuery({ queryKey: ['phase-templates'], queryFn: getPhaseTemplates });

  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const total = projects.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 9));

  const me = useAuthStore((s) => s.user);
  const canCreate = canAccess(me?.role, 'project_lead');

  function clearFilters() {
    setSearch('');
    setType('');
    setStatus('');
    setClientFilter('');
    setLeadFilter('');
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-ink">Projects</h1>
            <p className="mt-1 text-sm text-muted">
              Phases, teams, boards and timelines across the studio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProjectTabs />
            {canCreate && (
              <button onClick={() => setShowCreate(true)} className={primaryBtnClass}>
                <Plus className="h-4 w-4" />
                New Project
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or code…"
            className={`${inputClass} w-72 pl-9`}
          />
        </label>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All types</option>
          {PROJECT_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {projectTypeLabel(t)}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">All statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {projectStatusLabel(s)}
            </option>
          ))}
        </select>
        <select
          value={clientFilter}
          onChange={(e) => {
            setClientFilter(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} max-w-48`}
        >
          <option value="">All clients</option>
          {(clients.data?.items ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={leadFilter}
          onChange={(e) => {
            setLeadFilter(e.target.value);
            setPage(1);
          }}
          className={`${inputClass} max-w-48`}
        >
          <option value="">All leads</option>
          {(employees.data?.items ?? []).map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        {filtersActive && (
          <button onClick={clearFilters} className={secondaryBtnClass}>
            <X className="h-4 w-4" />
            Clear filters
          </button>
        )}
        {!projects.isPending && projects.data && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink">
            {total} {total === 1 ? 'project' : 'projects'}
          </span>
        )}
      </div>

      {projects.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full" />
          ))}
        </div>
      ) : projects.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-16 text-center">
          <AlertCircle className="h-6 w-6 text-danger" />
          <p className="text-sm font-medium text-ink">Projects couldn't be loaded.</p>
          <button onClick={() => projects.refetch()} className={secondaryBtnClass}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : projects.data?.items.length === 0 ? (
        filtersActive ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-16 text-center">
            <Search className="h-8 w-8 text-border" />
            <p className="text-sm font-medium text-ink">No projects match your current filters.</p>
            <p className="text-xs text-muted">Try adjusting your search or filters.</p>
            <button onClick={clearFilters} className={`${secondaryBtnClass} mt-3`}>
              <X className="h-4 w-4" />
              Clear filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-16 text-center">
            <FolderKanban className="h-8 w-8 text-border" />
            <p className="text-sm font-medium text-ink">No projects yet.</p>
            <p className="text-xs text-muted">Start one — phases are generated from the type template automatically.</p>
            {canCreate && (
              <button onClick={() => setShowCreate(true)} className={`${primaryBtnClass} mt-3`}>
                <Plus className="h-4 w-4" />
                New Project
              </button>
            )}
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projects.data?.items.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>
              Showing {total === 0 ? 0 : (page - 1) * 9 + 1}–{Math.min(page * 9, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className={pageBtnClass}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                disabled={page >= pageCount}
                className={pageBtnClass}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
          <CreateProjectModal
            clients={(clients.data?.items ?? []).map((c) => ({ id: c.id, name: c.name }))}
            leadOptions={(employees.data?.items ?? [])
              .filter((e) => e.role === 'project_lead' || e.role === 'admin' || e.role === 'super_admin')
              .map((e) => ({ id: e.id, name: e.name }))}
            templates={templates.data ?? []}
            forceLeadId={me?.role === 'project_lead' ? (me.id ?? null) : null}
            onClose={() => setShowCreate(false)}
            onSubmit={(payload) => createMutation.mutate(payload)}
            pending={createMutation.isPending}
            error={createMutation.error as { response?: { data?: { detail?: string } } } | null}
          />
        </div>
      )}
    </div>
  );
}

function projectStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

function CreateProjectModal({
  clients,
  leadOptions,
  templates,
  forceLeadId,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  clients: { id: number; name: string }[];
  leadOptions: { id: number; name: string }[];
  templates: { project_type: string; label: string; phases: string[] }[];
  forceLeadId: number | null;
  onClose: () => void;
  onSubmit: (payload: ProjectCreateInput) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const today = toISODate(new Date());
  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('residential');
  const [clientId, setClientId] = useState<number | ''>('');
  const [leadId, setLeadId] = useState<number | ''>(forceLeadId ?? '');
  const [status, setStatus] = useState('draft');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [studioFee, setStudioFee] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [priority, setPriority] = useState('medium');

  const templatePhases = templates.find((t) => t.project_type === projectType)?.phases ?? [];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      project_type: projectType,
      status: status as ProjectCreateInput['status'],
      client_id: clientId === '' ? null : Number(clientId),
      project_lead_id: forceLeadId !== null ? forceLeadId : leadId === '' ? null : Number(leadId),
      location: location || undefined,
      budget: budget ? Number(budget) : null,
      studio_fee: studioFee ? Number(studioFee) : null,
      start_date: startDate || null,
      end_date: endDate || null,
      priority,
    });
  }

  return (
    <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-overlay">
      <h2 className="text-lg font-semibold tracking-tight text-ink">New Project</h2>
      <p className="mt-0.5 text-sm text-muted">
        Phases ({templatePhases.length}) will be auto-created from the {projectType} template.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block">
          <span className={labelClass}>Project name</span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
            className={fieldClass}
          />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Type</span>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
              className={fieldClass}
            >
              {PROJECT_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {projectTypeLabel(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={fieldClass}>
              {PROJECT_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {projectStatusLabel(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Client</span>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value === '' ? '' : Number(e.target.value))}
              className={fieldClass}
            >
              <option value="">No client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Project lead</span>
            {forceLeadId !== null ? (
              <div className="flex h-10 items-center rounded-md border border-border bg-surfaceWarm px-3 text-sm text-muted">
                You will lead this project
              </div>
            ) : (
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value === '' ? '' : Number(e.target.value))}
                className={fieldClass}
              >
                <option value="">No project lead</option>
                {leadOptions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            )}
          </label>
        </div>
        <label className="block">
          <span className={labelClass}>Location</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Koregaon Park, Pune"
            className={fieldClass}
          />
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Budget (₹)</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Budget"
              className={fieldClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Studio fee (₹)</span>
            <input
              type="number"
              value={studioFee}
              onChange={(e) => setStudioFee(e.target.value)}
              placeholder="Studio fee"
              className={fieldClass}
            />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className={labelClass}>Start date</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={fieldClass} />
          </label>
          <label className="block">
            <span className={labelClass}>End date</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={fieldClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Priority</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={fieldClass}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        {error?.response?.data?.detail && (
          <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
            {error.response.data.detail}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className={primaryBtnClass}>
            {pending ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
