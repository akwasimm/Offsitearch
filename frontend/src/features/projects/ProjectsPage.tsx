import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Loader2, MapPin, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getClients } from '../../api/clients';
import { getEmployees } from '../../api/employees';
import { createProject, getPhaseTemplates, getProjects } from '../../api/projects';
import {
  formatINR,
  projectTypeLabel,
  PROJECT_STATUS_OPTIONS,
  PROJECT_TYPE_OPTIONS,
} from '../../lib/constants';
import { toISODate } from '../../lib/date';
import type { ProjectCreateInput, ProjectType } from '../../lib/types';
import { ProjectStatusBadge } from './components/ProjectStatusBadge';
import { ProjectTabs } from './components/ProjectTabs';

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const projects = useQuery({
    queryKey: ['projects', search, type, status, page],
    queryFn: () =>
      getProjects({
        search: search || undefined,
        project_type: type || undefined,
        status: status || undefined,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Projects</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Phases, teams, boards and timelines across the studio.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ProjectTabs />
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or code…"
            className="w-72 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm text-text focus:border-primary focus:outline-none"
          />
        </label>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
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
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
        >
          <option value="">All statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>
      </div>

      {projects.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : projects.data?.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
          No projects found. Start one — phases are generated from the type template automatically.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.data?.items.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="group rounded-xl border border-gray-200 bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FolderKanban className="h-5 w-5" />
                </div>
                <ProjectStatusBadge status={p.status} />
              </div>
              <h3 className="mt-3 text-base font-semibold text-text group-hover:text-primary">
                {p.name}
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">
                {p.project_code} · {projectTypeLabel(p.project_type)}
              </p>
              {p.location && (
                <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
                  <MapPin className="h-3 w-3" />
                  {p.location}
                </p>
              )}
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-text-secondary">{p.client_name ?? 'No client'}</span>
                <span className="font-semibold text-text">{formatINR(p.studio_fee)}</span>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-text-secondary">
                  <span>Progress</span>
                  <span>{p.progress_pct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(Number(p.progress_pct), 100)}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          Showing {total === 0 ? 0 : (page - 1) * 9 + 1}–{Math.min(page * 9, total)} of {total}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            ← Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={page >= pageCount}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <CreateProjectModal
            clients={(clients.data?.items ?? []).map((c) => ({ id: c.id, name: c.name }))}
            employees={(employees.data?.items ?? []).map((e) => ({ id: e.id, name: e.name }))}
            templates={templates.data ?? []}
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

function CreateProjectModal({
  clients,
  employees,
  templates,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  clients: { id: number; name: string }[];
  employees: { id: number; name: string }[];
  templates: { project_type: string; label: string; phases: string[] }[];
  onClose: () => void;
  onSubmit: (payload: ProjectCreateInput) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const today = toISODate(new Date());
  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('residential');
  const [clientId, setClientId] = useState<number | ''>('');
  const [leadId, setLeadId] = useState<number | ''>('');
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
      project_lead_id: leadId === '' ? null : Number(leadId),
      location: location || undefined,
      budget: budget ? Number(budget) : null,
      studio_fee: studioFee ? Number(studioFee) : null,
      start_date: startDate || null,
      end_date: endDate || null,
      priority,
    });
  }

  return (
    <div className="w-full max-w-lg rounded-xl bg-card p-6 shadow-xl">
      <h2 className="text-lg font-bold text-text">New Project</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Phases ({templatePhases.length}) will be auto-created from the {projectType} template.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Project name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={projectType}
            onChange={(e) => setProjectType(e.target.value as ProjectType)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            {PROJECT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {projectTypeLabel(t)}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            {PROJECT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            <option value="">No client</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={leadId}
            onChange={(e) => setLeadId(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            <option value="">No project lead</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location (e.g. Kothrud, Pune)"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Budget (₹)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            type="number"
            value={studioFee}
            onChange={(e) => setStudioFee(e.target.value)}
            placeholder="Studio fee (₹)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-xs text-text-secondary">
            Start date
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <label className="text-xs text-text-secondary">
            End date
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <label className="text-xs text-text-secondary">
            Priority
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>
        {error?.response?.data?.detail && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.response.data.detail}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
          >
            {pending ? 'Creating…' : 'Create Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
