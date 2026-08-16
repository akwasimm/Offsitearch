import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarRange,
  GanttChart,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getClients } from '../../api/clients';
import { getEmployees } from '../../api/employees';
import {
  addPhase,
  addTeamMember,
  deleteProject,
  getProject,
  getProjectTimeline,
  removeTeamMember,
  updatePhase,
  updateProject,
} from '../../api/projects';
import {
  canAccess,
  formatINR,
  phaseStatusMeta,
  PROJECT_STATUS_OPTIONS,
  PROJECT_TYPE_OPTIONS,
  projectTypeLabel,
} from '../../lib/constants';
import { toISODate } from '../../lib/date';
import { useAuthStore } from '../../store/authStore';
import type { PhaseStatus, ProjectCreateInput, ProjectDetail, ProjectType } from '../../lib/types';
import { ProjectStatusBadge } from './components/ProjectStatusBadge';
import Breadcrumbs from '../../components/ui/Breadcrumbs';

type Tab = 'overview' | 'phases' | 'team' | 'timeline';

const PHASE_FLOW: PhaseStatus[] = ['not_started', 'in_progress', 'completed'];

const PHASE_BAR_COLOR: Record<PhaseStatus, string> = {
  not_started: 'bg-gray-300',
  in_progress: 'bg-sky-500',
  completed: 'bg-emerald-500',
  delayed: 'bg-red-500',
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = Number(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>('overview');
  const [showAddMember, setShowAddMember] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const project = useQuery({ queryKey: ['project', projectId], queryFn: () => getProject(projectId) });
  const employees = useQuery({
    queryKey: ['employees-options'],
    queryFn: () => getEmployees({ active_only: true, page_size: 100 }),
  });
  const clients = useQuery({ queryKey: ['clients-options'], queryFn: () => getClients({ page_size: 100 }) });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['project', projectId] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  };

  const phaseMutation = useMutation({
    mutationFn: ({ phaseId, payload }: { phaseId: number; payload: Parameters<typeof updatePhase>[2] }) =>
      updatePhase(projectId, phaseId, payload),
    onSuccess: invalidate,
  });

  const teamMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: number; role?: string }) => addTeamMember(projectId, userId, role),
    onSuccess: () => {
      setShowAddMember(false);
      invalidate();
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: number) => removeTeamMember(projectId, userId),
    onSuccess: invalidate,
  });

  const addPhaseMutation = useMutation({
    mutationFn: (name: string) => addPhase(projectId, { name }),
    onSuccess: invalidate,
  });

  const editMutation = useMutation({
    mutationFn: (payload: Partial<ProjectCreateInput>) => updateProject(projectId, payload),
    onSuccess: () => {
      setShowEdit(false);
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      navigate('/projects');
    },
  });

  const data = project.data;

  const canManage =
    canAccess(user?.role, 'admin') ||
    (user?.role === 'project_lead' && data?.project_lead_id === user.id);

  return (
    <div className="space-y-6">
      {project.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-graphite" />
        </div>
      ) : project.isError || !data ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-graphite">
          Project not found or no longer active.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Breadcrumbs items={[{ label: 'Projects', to: '/projects' }, { label: data.name }]} />
              <h1 className="text-2xl font-bold text-ink">{data.name}</h1>
              <p className="mt-1 text-sm text-graphite">
                {data.project_code} · {projectTypeLabel(data.project_type)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <ProjectStatusBadge status={data.status} />
              <span className="text-xs text-graphite">
                Priority · <span className="font-medium capitalize text-ink">{data.priority}</span>
              </span>
              {canManage && (
                <button
                  onClick={() => setShowEdit(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-gray-50"
                >
                  <Pencil className="h-4 w-4" />
                  Edit project
                </button>
              )}
              {user?.role === 'super_admin' && (
                <button
                  onClick={() => {
                    if (window.confirm(`Delete project "${data.name}"? This cannot be undone.`)) {
                      deleteMutation.mutate();
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-surface px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleteMutation.isPending ? 'Deleting…' : 'Delete project'}
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-surface p-4">
              <p className="text-xs uppercase tracking-wide text-graphite">Progress</p>
              <p className="mt-1 text-2xl font-bold text-ink">{data.progress_pct}%</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.min(Number(data.progress_pct), 100)}%` }}
                />
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-surface p-4">
              <p className="text-xs uppercase tracking-wide text-graphite">Studio fee</p>
              <p className="mt-1 text-2xl font-bold text-ink">{formatINR(data.studio_fee)}</p>
              <p className="mt-1 text-xs text-graphite">Budget {formatINR(data.budget)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-surface p-4">
              <p className="text-xs uppercase tracking-wide text-graphite">Timeline</p>
              <p className="mt-1 text-sm font-medium text-ink">
                {data.start_date ?? '—'} → {data.end_date ?? '—'}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-graphite">
                <MapPin className="h-3 w-3" />
                {data.location ?? 'No location set'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-gray-200">
            {(
              [
                { key: 'overview', label: 'Overview', icon: Layers },
                { key: 'phases', label: `Phases (${data.phases.length})`, icon: GanttChart },
                { key: 'team', label: `Team (${data.team.length})`, icon: Users },
                { key: 'timeline', label: 'Timeline', icon: CalendarRange },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${
                    tab === t.key
                      ? 'border-navy text-navy'
                      : 'border-transparent text-graphite hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'overview' && <OverviewTab data={data} />}
          {tab === 'phases' && (
            <PhasesTab
              phases={data.phases}
              canManage={canManage}
              onUpdatePhase={(phaseId, payload) => phaseMutation.mutate({ phaseId, payload })}
              onAddPhase={(name) => addPhaseMutation.mutate(name)}
              addPending={addPhaseMutation.isPending}
            />
          )}
          {tab === 'team' && (
            <TeamTab
              members={data.team}
              canManage={canManage}
              employees={employees.data?.items ?? []}
              onAdd={(userId, role) => teamMutation.mutate({ userId, role })}
              onRemove={(userId) => removeMemberMutation.mutate(userId)}
              showAddMember={showAddMember}
              setShowAddMember={setShowAddMember}
              addPending={teamMutation.isPending}
            />
          )}
          {tab === 'timeline' && <TimelineTab projectId={projectId} start={data.start_date} end={data.end_date} />}
        </>
      )}

      {showEdit && data && (
        <EditProjectModal
          project={data}
          clients={(clients.data?.items ?? []).map((c) => ({ id: c.id, name: c.name }))}
          employees={(employees.data?.items ?? []).map((e) => ({ id: e.id, name: e.name }))}
          canAssignLead={canAccess(user?.role, 'admin')}
          onClose={() => setShowEdit(false)}
          onSubmit={(payload) => editMutation.mutate(payload)}
          pending={editMutation.isPending}
          error={editMutation.error as { response?: { data?: { detail?: string } } } | null}
        />
      )}
    </div>
  );
}

function EditProjectModal({
  project,
  clients,
  employees,
  canAssignLead,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  project: ProjectDetail;
  clients: { id: number; name: string }[];
  employees: { id: number; name: string }[];
  canAssignLead: boolean;
  onClose: () => void;
  onSubmit: (payload: Partial<ProjectCreateInput>) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [form, setForm] = useState({
    name: project.name,
    project_type: project.project_type as ProjectType,
    status: project.status,
    priority: project.priority,
    client_id: project.client_id ?? '',
    project_lead_id: project.project_lead_id ?? '',
    location: project.location ?? '',
    budget: project.budget ?? '',
    studio_fee: project.studio_fee ?? '',
    start_date: project.start_date ?? toISODate(new Date()),
    end_date: project.end_date ?? '',
    description: project.description ?? '',
  });

  const fieldClass = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name: form.name,
      project_type: form.project_type,
      status: form.status,
      priority: form.priority,
      client_id: form.client_id === '' ? null : Number(form.client_id),
      project_lead_id: form.project_lead_id === '' ? null : Number(form.project_lead_id),
      location: form.location || undefined,
      budget: form.budget === '' ? null : Number(form.budget),
      studio_fee: form.studio_fee === '' ? null : Number(form.studio_fee),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      description: form.description || undefined,
    });
  }

  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Edit project</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-graphite hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-xs text-graphite">
            Name
            <input
              required
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className={`${fieldClass} mt-1`}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Type
              <select
                value={form.project_type}
                onChange={(e) => set('project_type', e.target.value)}
                className={`${fieldClass} mt-1`}
              >
                {PROJECT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {projectTypeLabel(t)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-graphite">
              Status
              <select value={form.status} onChange={(e) => set('status', e.target.value)} className={`${fieldClass} mt-1`}>
                {PROJECT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Client
              <select value={form.client_id} onChange={(e) => set('client_id', e.target.value)} className={`${fieldClass} mt-1`}>
                <option value="">No client</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-graphite">
              Project lead
              <select
                value={form.project_lead_id}
                onChange={(e) => set('project_lead_id', e.target.value)}
                disabled={!canAssignLead}
                className={`${fieldClass} mt-1 disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">No project lead</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Location
              <input value={form.location} onChange={(e) => set('location', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              Priority
              <select value={form.priority} onChange={(e) => set('priority', e.target.value)} className={`${fieldClass} mt-1`}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Budget (₹)
              <input
                type="number"
                value={form.budget}
                onChange={(e) => set('budget', e.target.value)}
                className={`${fieldClass} mt-1`}
              />
            </label>
            <label className="text-xs text-graphite">
              Studio fee (₹)
              <input
                type="number"
                value={form.studio_fee}
                onChange={(e) => set('studio_fee', e.target.value)}
                className={`${fieldClass} mt-1`}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Start date
              <input type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              End date
              <input type="date" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <label className="block text-xs text-graphite">
            Description
            <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} className={`${fieldClass} mt-1`} />
          </label>
          {error?.response?.data?.detail && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error.response.data.detail}</div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-graphite transition hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={pending} className="rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white transition hover:bg-orangeDark disabled:opacity-50">
              {pending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OverviewTab({ data }: { data: ProjectDetail }) {
  const rows: [string, string][] = [
    ['Client', data.client_name ?? '—'],
    ['Project lead', data.lead_name ?? '—'],
    ['Category', data.category ?? '—'],
    ['Plot area', data.plot_area ?? '—'],
    ['Built-up area', data.built_up_area ?? '—'],
    ['Floors', data.no_of_floors ?? '—'],
    ['Fee type', data.fee_type ?? '—'],
    ['Fee %', data.fee_percent ?? '—'],
    ['Description', data.description ?? '—'],
  ];
  return (
    <div className="rounded-xl border border-gray-200 bg-surface">
      {rows.map(([label, value], i) => (
        <div
          key={label}
          className={`grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm ${i !== rows.length - 1 ? 'border-b border-gray-100' : ''}`}
        >
          <span className="text-graphite">{label}</span>
          <span className="text-ink">{value}</span>
        </div>
      ))}
    </div>
  );
}

function PhasesTab({
  phases,
  canManage,
  onUpdatePhase,
  onAddPhase,
  addPending,
}: {
  phases: { id: number; name: string; order_index: number; start_date: string | null; end_date: string | null; status: PhaseStatus; completion_pct: string }[];
  canManage: boolean;
  onUpdatePhase: (phaseId: number, payload: { status?: PhaseStatus; completion_pct?: number }) => void;
  onAddPhase: (name: string) => void;
  addPending: boolean;
}) {
  const [newPhaseName, setNewPhaseName] = useState('');

  return (
    <div className="space-y-3">
      {phases.map((p) => {
        const meta = phaseStatusMeta(p.status);
        const isLast = p.status === 'completed';
        const nextStatus = PHASE_FLOW[PHASE_FLOW.indexOf(p.status) + 1];
        return (
          <div key={p.id} className="rounded-xl border border-gray-200 bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-graphite">
                  {p.order_index}
                </span>
                <div>
                  <p className="font-medium text-ink">{p.name}</p>
                  <p className="text-xs text-graphite">
                    {p.start_date ?? '—'} → {p.end_date ?? '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                  {meta.label}
                </span>
                <span className="w-10 text-right text-sm font-semibold text-ink">{p.completion_pct}%</span>
                {canManage && (
                  <button
                    onClick={() =>
                      onUpdatePhase(p.id, {
                        status: isLast ? 'in_progress' : nextStatus,
                        completion_pct: isLast ? 0 : 100,
                      })
                    }
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-graphite transition hover:bg-gray-50 hover:text-ink"
                  >
                    {isLast ? 'Reset' : 'Mark complete'}
                  </button>
                )}
              </div>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all ${PHASE_BAR_COLOR[p.status]}`}
                style={{ width: `${Math.min(Number(p.completion_pct), 100)}%` }}
              />
            </div>
          </div>
        );
      })}
      {canManage && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newPhaseName.trim()) {
              onAddPhase(newPhaseName.trim());
              setNewPhaseName('');
            }
          }}
          className="flex gap-2 pt-1"
        >
          <input
            value={newPhaseName}
            onChange={(e) => setNewPhaseName(e.target.value)}
            placeholder="New phase name…"
            className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
          />
          <button
            type="submit"
            disabled={addPending || !newPhaseName.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white transition hover:bg-orangeDark disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add phase
          </button>
        </form>
      )}
    </div>
  );
}

function TeamTab({
  members,
  canManage,
  employees,
  onAdd,
  onRemove,
  showAddMember,
  setShowAddMember,
  addPending,
}: {
  members: { id: number; user_id: number; name: string; designation: string | null; role: string | null }[];
  canManage: boolean;
  employees: { id: number; name: string }[];
  onAdd: (userId: number, role?: string) => void;
  onRemove: (userId: number) => void;
  showAddMember: boolean;
  setShowAddMember: (v: boolean) => void;
  addPending: boolean;
}) {
  const [userId, setUserId] = useState<number | ''>('');
  const [role, setRole] = useState('');
  const already = new Set(members.map((m) => m.user_id));

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-xl border border-gray-200 bg-surface p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy/10 text-navy">
                <UserRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-ink">{m.name}</p>
                <p className="text-xs text-graphite">{m.designation ?? '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-graphite">{m.role ?? 'member'}</span>
              {canManage && (
                <button
                  onClick={() => onRemove(m.user_id)}
                  title="Remove from team"
                  className="rounded-lg p-1 text-graphite transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {members.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-sm text-graphite">
            No team members yet.
          </div>
        )}
      </div>

      {canManage &&
        (showAddMember ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (userId !== '') {
                onAdd(Number(userId), role || undefined);
              }
            }}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-surface p-3"
          >
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value === '' ? '' : Number(e.target.value))}
              className="min-w-48 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
            >
              <option value="">Select employee…</option>
              {employees
                .filter((e) => !already.has(e.id))
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (e.g. Architect)"
              className="w-48 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
            />
            <button
              type="submit"
              disabled={addPending || userId === ''}
              className="rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white transition hover:bg-orangeDark disabled:opacity-50"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowAddMember(false)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-graphite transition hover:bg-gray-50"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            onClick={() => setShowAddMember(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-surface px-4 py-2 text-sm font-medium text-graphite transition hover:bg-gray-50 hover:text-ink"
          >
            <Plus className="h-4 w-4" />
            Add team member
          </button>
        ))}
    </div>
  );
}

function TimelineTab({ projectId, start, end }: { projectId: number; start: string | null; end: string | null }) {
  const timeline = useQuery({
    queryKey: ['timeline', projectId],
    queryFn: () => getProjectTimeline(projectId),
  });

  return <TimelineView start={start} end={end} timeline={timeline.data} loading={timeline.isPending} />;
}

function TimelineView({
  start,
  end,
  timeline,
  loading,
}: {
  start: string | null;
  end: string | null;
  timeline: { start_date: string | null; end_date: string | null; rows: { id: number; name: string; order_index: number; status: PhaseStatus; start_date: string | null; end_date: string | null; completion_pct: string }[] } | undefined;
  loading: boolean;
}) {
  const rows = timeline?.rows ?? [];
  const rangeStart = timeline?.start_date ?? start;
  const rangeEnd = timeline?.end_date ?? end;

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-graphite" />
      </div>
    );
  }
  if (!rangeStart || !rangeEnd) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-graphite">
        Set project start and end dates to see the timeline.
      </div>
    );
  }

  const s = new Date(rangeStart);
  const e = new Date(rangeEnd);
  const totalDays = Math.max(1, (e.getTime() - s.getTime()) / 86400000);
  const months: string[] = [];
  const cursor = new Date(s.getFullYear(), s.getMonth(), 1);
  while (cursor <= e) {
    months.push(cursor.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const left = (d: string | null) => {
    if (!d) return 0;
    const diff = (new Date(d).getTime() - s.getTime()) / 86400000;
    return Math.max(0, Math.min(100, (diff / totalDays) * 100));
  };
  const width = (a: string | null, b: string | null) => {
    const startPct = left(a);
    const endPct = b ? left(b) : 100;
    return Math.max(2, endPct - startPct);
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-surface">
      <div className="min-w-[640px] p-4">
        <div className="mb-2 grid grid-cols-1" style={{ gridTemplateColumns: `220px 1fr` }}>
          <div />
          <div className="flex">
            {months.map((m, i) => (
              <div key={i} className="flex-1 border-l border-gray-100 px-2 text-xs text-graphite">
                {m}
              </div>
            ))}
          </div>
        </div>
        {rows.map((r) => {
          return (
            <div key={r.id} className="grid grid-cols-[220px_1fr] items-center gap-0 border-t border-gray-100 py-1.5">
              <div className="pr-3">
                <p className="truncate text-sm font-medium text-ink">{r.name}</p>
              </div>
              <div className="relative h-7">
                <div className="absolute inset-y-2 left-0 right-0 rounded bg-gray-50" />
                <div
                  className={`absolute inset-y-2 rounded ${PHASE_BAR_COLOR[r.status]}`}
                  style={{ left: `${left(r.start_date)}%`, width: `${width(r.start_date, r.end_date)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
