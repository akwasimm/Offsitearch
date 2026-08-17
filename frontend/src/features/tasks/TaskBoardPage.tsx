import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getProject, getProjects } from '../../api/projects';
import { getEmployees } from '../../api/employees';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  addChecklistItem,
  createTask,
  deleteTask,
  getTask,
  getTaskBoard,
  toggleChecklistItem,
  updateTask,
} from '../../api/tasks';
import {
  canAccess,
  taskPriorityMeta,
  TASK_PRIORITY_OPTIONS,
  taskStatusMeta,
} from '../../lib/constants';
import { useAuthStore } from '../../store/authStore';
import { toISODate } from '../../lib/date';
import type { Task, TaskPriority, TaskStatus } from '../../lib/types';

const FLOW: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

const inputClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40';
const modalFieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

export default function TaskBoardPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canManage = canAccess(user?.role, 'project_lead');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);

  const projects = useQuery({
    queryKey: ['projects-options'],
    queryFn: () => getProjects({ page_size: 100 }),
  });

  const employees = useQuery({
    queryKey: ['employees-options'],
    queryFn: () => getEmployees({ active_only: true, page_size: 100 }),
  });

  const createMutation = useMutation({
    mutationFn: createTask,
  });

  const board = useQuery({
    queryKey: ['task-board', projectId],
    queryFn: () => getTaskBoard(projectId === '' ? undefined : Number(projectId)),
  });

  const canEdit = (task: Task) =>
    canManage || task.assigned_to === user?.id;

  const canManageTask = (task: Task) =>
    canAccess(user?.role, 'admin') ||
    (user?.role === 'project_lead' &&
      (task.project_id == null ||
        projects.data?.items.find((p) => p.id === task.project_id)?.project_lead_id === user.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-ink">Task Board</h1>
          <p className="mt-1 text-sm text-muted">
            Kanban board — click a card to advance it. Create tasks, manage checklists.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value === '' ? '' : Number(e.target.value))}
            className={`${inputClass} max-w-64`}
          >
            <option value="">All projects</option>
            {projects.data?.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.project_code} · {p.name}
              </option>
            ))}
          </select>
          {canManage && (
            <button onClick={() => setShowCreate(true)} className={primaryBtnClass}>
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {board.isPending ? (
        <div className="grid gap-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-5">
          {board.data?.columns.map((col) => {
            const meta = taskStatusMeta(col.status);
            return (
              <div key={col.status} className="rounded-lg border border-border bg-surfaceWarm">
                <div className="flex items-center justify-between border-b border-border px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-graphite/10 px-2 py-0.5 text-xs font-medium text-muted">
                    {col.tasks.length}
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  {col.tasks.length === 0 && (
                    <p className="py-4 text-center text-xs text-muted">Empty</p>
                  )}
                  {col.tasks.map((task) => {
                    const pmeta = taskPriorityMeta(task.priority);
                    const isOverdue =
                      task.due_date &&
                      task.status !== 'done' &&
                      toISODate(new Date()) > String(task.due_date).slice(0, 10);
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelected(task)}
                        className={`w-full rounded-lg border border-border bg-surface p-3 text-left shadow-card transition hover:border-orange/40 hover:shadow-overlay focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 ${
                          task.priority === 'urgent' ? 'border-l-4 border-l-danger' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug text-ink">{task.title}</p>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {task.priority === 'urgent' && (
                              <span className={`h-2 w-2 rounded-full ${pmeta.dot}`} title="Urgent" />
                            )}
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${pmeta.badge}`}>
                              {pmeta.label}
                            </span>
                          </div>
                        </div>
                        {task.project_name && (
                          <p className="mt-1 text-xs text-muted">{task.project_name}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                          {task.due_date && (
                            <span
                              className={`inline-flex items-center gap-1 ${
                                isOverdue ? 'font-medium text-danger' : ''
                              }`}
                            >
                              <CalendarDays className="h-3 w-3" />
                              {task.due_date}
                              {isOverdue && ' · overdue'}
                            </span>
                          )}
                          {task.estimated_hours && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {task.estimated_hours}h
                            </span>
                          )}
                          {task.checklist.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              {task.checklist.filter((c) => c.is_done).length}/{task.checklist.length}
                            </span>
                          )}
                          {task.assignee_name && <span>· {task.assignee_name}</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && (
        <CreateTaskModal
          projects={(projects.data?.items ?? []).map((p) => ({ id: p.id, code: p.project_code, name: p.name }))}
          employees={(employees.data?.items ?? []).map((e) => ({ id: e.id, name: e.name }))}
          onClose={() => setShowCreate(false)}
          onSubmit={(payload) =>
            createMutation.mutate(payload, {
              onSuccess: () => {
                setShowCreate(false);
                queryClient.invalidateQueries({ queryKey: ['task-board', projectId] });
              },
            })
          }
          pending={createMutation.isPending}
          error={createMutation.error as { response?: { data?: { detail?: string } } } | null}
        />
      )}

      {selected && (
        <TaskDetailModal
          taskId={selected.id}
          canEdit={canEdit(selected)}
          canReassign={canManageTask(selected)}
          canDelete={canManageTask(selected)}
          employees={(employees.data?.items ?? []).map((e) => ({ id: e.id, name: e.name }))}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function CreateTaskModal({
  projects,
  employees,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  projects: { id: number; code: string; name: string }[];
  employees: { id: number; name: string }[];
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    description?: string;
    project_id: number | null;
    phase_id?: number | null;
    assigned_to: number | null;
    priority: TaskPriority;
    start_date?: string | null;
    due_date: string | null;
    estimated_hours: number | null;
    tags?: string[];
  }) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [phaseId, setPhaseId] = useState<number | ''>('');
  const [assignee, setAssignee] = useState<number | ''>('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [hours, setHours] = useState('');
  const [tags, setTags] = useState('');

  const phases = useQuery({
    queryKey: ['task-create-phases', projectId],
    queryFn: () => getProject(Number(projectId)),
    enabled: projectId !== '',
    select: (p) => p.phases,
  });

  const phaseOptions = projectId === '' ? [] : phases.data ?? [];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      title,
      description: description || undefined,
      project_id: projectId === '' ? null : Number(projectId),
      phase_id: phaseId === '' ? null : Number(phaseId),
      assigned_to: assignee === '' ? null : Number(assignee),
      priority,
      start_date: startDate || null,
      due_date: dueDate || null,
      estimated_hours: hours ? Number(hours) : null,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-ink">New Task</h2>
          <button onClick={onClose} className="rounded-md p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className={modalFieldClass}
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            rows={3}
            className={`${modalFieldClass} h-auto py-2`}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value === '' ? '' : Number(e.target.value));
                setPhaseId('');
              }}
              className={modalFieldClass}
            >
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code}
                </option>
              ))}
            </select>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value === '' ? '' : Number(e.target.value))}
              className={modalFieldClass}
            >
              <option value="">Unassigned</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={modalLabelClass}>Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={modalFieldClass}
              >
                {TASK_PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={modalLabelClass}>Phase</span>
              <select
                value={phaseId}
                onChange={(e) => setPhaseId(e.target.value === '' ? '' : Number(e.target.value))}
                disabled={projectId === ''}
                className={`${modalFieldClass} disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <option value="">No phase</option>
                {phaseOptions.map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className={modalLabelClass}>Start date</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={modalFieldClass} />
            </label>
            <label className="block">
              <span className={modalLabelClass}>Due date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={modalFieldClass} />
            </label>
            <label className="block">
              <span className={modalLabelClass}>Est. hours</span>
              <input
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="0"
                className={modalFieldClass}
              />
            </label>
          </div>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags, comma separated (e.g. drawings, client review)"
            className={modalFieldClass}
          />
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
              {pending ? 'Creating…' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TaskDetailModal({
  taskId,
  canEdit,
  canReassign,
  canDelete,
  employees,
  onClose,
}: {
  taskId: number;
  canEdit: boolean;
  canReassign: boolean;
  canDelete: boolean;
  employees: { id: number; name: string }[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [newItem, setNewItem] = useState('');
  const [edit, setEdit] = useState(false);

  const task = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => getTask(taskId),
  });

  const advanceMutation = useMutation({
    mutationFn: (status: TaskStatus) => updateTask(taskId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-board'] });
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
    },
  });

  const editMutation = useMutation({
    mutationFn: (payload: Parameters<typeof updateTask>[1]) => updateTask(taskId, payload),
    onSuccess: () => {
      setEdit(false);
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      queryClient.invalidateQueries({ queryKey: ['task-board'] });
    },
  });

  const addItemMutation = useMutation({
    mutationFn: (text: string) => addChecklistItem(taskId, text),
    onSuccess: () => {
      setNewItem('');
      queryClient.invalidateQueries({ queryKey: ['task', taskId] });
    },
  });

  const toggleItemMutation = useMutation({
    mutationFn: (itemId: number) => toggleChecklistItem(taskId, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['task', taskId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTask(taskId),
    onSuccess: () => {
      onClose();
      queryClient.invalidateQueries({ queryKey: ['task-board'] });
    },
  });

  const data = task.data;
  const nextStatus =
    data && data.status !== 'blocked'
      ? FLOW[FLOW.indexOf(data.status) + 1]
      : data?.status === 'blocked'
        ? 'in_progress'
        : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-overlay">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${taskPriorityMeta(data?.priority ?? 'medium').badge}`}
              >
                {taskPriorityMeta(data?.priority ?? 'medium').label}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${taskStatusMeta(data?.status ?? 'todo').badge}`}>
                {taskStatusMeta(data?.status ?? 'todo').label}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-ink">{data?.title ?? '…'}</h2>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted transition hover:bg-surfaceWarm hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {edit && data ? (
            <EditTaskForm
              task={data}
              employees={employees}
              canReassign={canReassign}
              pending={editMutation.isPending}
              error={editMutation.error as { response?: { data?: { detail?: string } } } | null}
              onCancel={() => setEdit(false)}
              onSubmit={(payload) => editMutation.mutate(payload)}
            />
          ) : (
            <>
              {data?.description && (
                <p className="whitespace-pre-wrap text-sm text-muted">{data.description}</p>
              )}

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-md bg-graphite/5 px-3 py-2">
                  <p className="text-xs text-muted">Project</p>
                  <p className="font-medium text-ink">{data?.project_name ?? '—'}</p>
                </div>
                <div className="rounded-md bg-graphite/5 px-3 py-2">
                  <p className="text-xs text-muted">Assignee</p>
                  <p className="font-medium text-ink">{data?.assignee_name ?? 'Unassigned'}</p>
                </div>
                <div className="rounded-md bg-graphite/5 px-3 py-2">
                  <p className="text-xs text-muted">Due date</p>
                  <p className="font-medium text-ink">{data?.due_date ?? '—'}</p>
                </div>
                <div className="rounded-md bg-graphite/5 px-3 py-2">
                  <p className="text-xs text-muted">Est. / actual</p>
                  <p className="font-medium text-ink">
                    {data?.estimated_hours ?? '0'}h / {data?.actual_hours ?? '0'}h
                  </p>
                </div>
              </div>

              {data?.tags && data.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-muted" />
                  {data.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-graphite/10 px-2 py-0.5 text-xs font-medium text-muted">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          <div>
            <h3 className="text-sm font-semibold text-ink">Checklist</h3>
            <div className="mt-2 space-y-1.5">
              {data?.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
                  <button
                    disabled={!canEdit}
                    onClick={() => toggleItemMutation.mutate(item.id)}
                    className="text-muted transition hover:text-orange disabled:cursor-default"
                  >
                    {item.is_done ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <span
                    className={`text-sm ${item.is_done ? 'text-muted line-through' : 'text-ink'}`}
                  >
                    {item.text}
                  </span>
                </div>
              ))}
              {data?.checklist.length === 0 && (
                <p className="text-sm text-muted">No checklist items yet.</p>
              )}
            </div>
            {canEdit && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newItem.trim()) addItemMutation.mutate(newItem.trim());
                }}
                className="mt-2 flex gap-2"
              >
                <input
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  placeholder="Add a checklist item…"
                  className="h-9 flex-1 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30"
                />
                <button
                  type="submit"
                  disabled={!newItem.trim()}
                  className="rounded-md bg-graphite/10 px-3 text-sm font-medium text-ink transition hover:bg-graphite/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-3">
          <div className="flex items-center gap-2">
            {canEdit && !edit && (
              <>
                {nextStatus && (
                  <button
                    onClick={() => advanceMutation.mutate(nextStatus)}
                    disabled={advanceMutation.isPending}
                    className="rounded-md bg-orange px-3 py-2 text-sm font-medium text-white transition hover:bg-orangeDark disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Move to {taskStatusMeta(nextStatus).label} →
                  </button>
                )}
                <button
                  onClick={() => setEdit(true)}
                  disabled={!data}
                  className={secondaryBtnClass}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </>
            )}
            {canDelete && !edit && (
              <button
                onClick={() => deleteMutation.mutate()}
                title="Delete task"
                className="rounded-md border border-danger/30 bg-surface p-2 text-danger transition hover:bg-dangerSoft"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <button onClick={onClose} className={secondaryBtnClass}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function EditTaskForm({
  task,
  employees,
  canReassign,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  task: Task;
  employees: { id: number; name: string }[];
  canReassign: boolean;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
  onCancel: () => void;
  onSubmit: (payload: Parameters<typeof updateTask>[1]) => void;
}) {
  const [form, setForm] = useState({
    title: task.title,
    description: task.description ?? '',
    assigned_to: task.assigned_to ?? '',
    priority: task.priority,
    start_date: task.start_date ?? '',
    due_date: task.due_date ?? '',
    estimated_hours: task.estimated_hours ?? '',
    actual_hours: task.actual_hours ?? '',
    tags: (task.tags ?? []).join(', '),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      title: form.title,
      description: form.description || undefined,
      assigned_to: form.assigned_to === '' ? null : Number(form.assigned_to),
      priority: form.priority,
      start_date: form.start_date || null,
      due_date: form.due_date || null,
      estimated_hours: form.estimated_hours === '' ? null : Number(form.estimated_hours),
      actual_hours: form.actual_hours === '' ? null : Number(form.actual_hours),
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }

  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <form onSubmit={submit} className="space-y-4">
      <input
        required
        value={form.title}
        onChange={(e) => set('title', e.target.value)}
        placeholder="Task title"
        className={modalFieldClass}
      />
      <textarea
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        placeholder="Description"
        rows={3}
        className={`${modalFieldClass} h-auto py-2`}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={modalLabelClass}>Assignee</span>
          <select
            value={form.assigned_to}
            onChange={(e) => set('assigned_to', e.target.value)}
            disabled={!canReassign}
            className={`${modalFieldClass} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <option value="">Unassigned</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={modalLabelClass}>Priority</span>
          <select
            value={form.priority}
            onChange={(e) => set('priority', e.target.value)}
            className={modalFieldClass}
          >
            {TASK_PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={modalLabelClass}>Start date</span>
          <input type="date" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} className={modalFieldClass} />
        </label>
        <label className="block">
          <span className={modalLabelClass}>Due date</span>
          <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className={modalFieldClass} />
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={modalLabelClass}>Est. hours</span>
          <input
            type="number"
            min="0"
            value={form.estimated_hours}
            onChange={(e) => set('estimated_hours', e.target.value)}
            className={modalFieldClass}
          />
        </label>
        <label className="block">
          <span className={modalLabelClass}>Actual hours</span>
          <input
            type="number"
            min="0"
            value={form.actual_hours}
            onChange={(e) => set('actual_hours', e.target.value)}
            className={modalFieldClass}
          />
        </label>
      </div>
      <input
        value={form.tags}
        onChange={(e) => set('tags', e.target.value)}
        placeholder="Tags, comma separated"
        className={modalFieldClass}
      />
      {error?.response?.data?.detail && (
        <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
          {error.response.data.detail}
        </div>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onCancel} className={secondaryBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={primaryBtnClass}>
          {pending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
