import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getProjects } from '../../api/projects';
import { getEmployees } from '../../api/employees';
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
import type { Task, TaskPriority, TaskStatus } from '../../lib/types';

const FLOW: TaskStatus[] = ['todo', 'in_progress', 'review', 'done'];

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Task Board</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Kanban board — click a card to advance it. Create tasks, manage checklists.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value === '' ? '' : Number(e.target.value))}
            className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="">All projects</option>
            {projects.data?.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.project_code} · {p.name}
              </option>
            ))}
          </select>
          {canManage && (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {board.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-5">
          {board.data?.columns.map((col) => {
            const meta = taskStatusMeta(col.status);
            return (
              <div key={col.status} className="rounded-xl border border-gray-200 bg-gray-50/60">
                <div className="flex items-center justify-between border-b border-gray-200 px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-text-secondary">
                    {col.tasks.length}
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  {col.tasks.length === 0 && (
                    <p className="py-4 text-center text-xs text-text-secondary">Empty</p>
                  )}
                  {col.tasks.map((task) => {
                    const pmeta = taskPriorityMeta(task.priority);
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelected(task)}
                        className="w-full rounded-lg border border-gray-200 bg-card p-3 text-left shadow-sm transition hover:border-primary/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-snug text-text">{task.title}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${pmeta.badge}`}>
                            {pmeta.label}
                          </span>
                        </div>
                        {task.project_name && (
                          <p className="mt-1 text-xs text-text-secondary">{task.project_name}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
                          {task.due_date && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" /> {task.due_date}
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
    project_id: number | null;
    assigned_to: number | null;
    priority: TaskPriority;
    due_date: string | null;
    estimated_hours: number | null;
  }) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [assignee, setAssignee] = useState<number | ''>('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [hours, setHours] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      title,
      project_id: projectId === '' ? null : Number(projectId),
      assigned_to: assignee === '' ? null : Number(assignee),
      priority,
      due_date: dueDate || null,
      estimated_hours: hours ? Number(hours) : null,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">New Task</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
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
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="">Unassigned</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="text-xs text-text-secondary">
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                {TASK_PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-text-secondary">
              Due date
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </label>
            <label className="text-xs text-text-secondary">
              Est. hours
              <input
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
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
  onClose,
}: {
  taskId: number;
  canEdit: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [newItem, setNewItem] = useState('');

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
  const canDelete = canAccess(user?.role, 'project_lead');
  const nextStatus =
    data && data.status !== 'blocked'
      ? FLOW[FLOW.indexOf(data.status) + 1]
      : data?.status === 'blocked'
        ? 'in_progress'
        : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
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
            <h2 className="mt-2 text-lg font-bold text-text">{data?.title ?? '…'}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          {data?.description && (
            <p className="whitespace-pre-wrap text-sm text-text-secondary">{data.description}</p>
          )}

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-text-secondary">Project</p>
              <p className="font-medium text-text">{data?.project_name ?? '—'}</p>
            </div>
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-text-secondary">Assignee</p>
              <p className="font-medium text-text">{data?.assignee_name ?? 'Unassigned'}</p>
            </div>
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-text-secondary">Due date</p>
              <p className="font-medium text-text">{data?.due_date ?? '—'}</p>
            </div>
            <div className="rounded-lg bg-gray-50 px-3 py-2">
              <p className="text-xs text-text-secondary">Est. / actual</p>
              <p className="font-medium text-text">
                {data?.estimated_hours ?? '0'}h / {data?.actual_hours ?? '0'}h
              </p>
            </div>
          </div>

          {data?.tags && data.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-text-secondary" />
              {data.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-text-secondary">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-text">Checklist</h3>
            <div className="mt-2 space-y-1.5">
              {data?.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2">
                  <button
                    disabled={!canEdit}
                    onClick={() => toggleItemMutation.mutate(item.id)}
                    className="text-text-secondary transition hover:text-primary disabled:cursor-default"
                  >
                    {item.is_done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </button>
                  <span
                    className={`text-sm ${item.is_done ? 'text-text-secondary line-through' : 'text-text'}`}
                  >
                    {item.text}
                  </span>
                </div>
              ))}
              {data?.checklist.length === 0 && (
                <p className="text-sm text-text-secondary">No checklist items yet.</p>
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
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newItem.trim()}
                  className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-text transition hover:bg-gray-200 disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-gray-200 px-6 py-3">
          <div className="flex items-center gap-2">
            {canEdit && nextStatus && (
              <button
                onClick={() => advanceMutation.mutate(nextStatus)}
                disabled={advanceMutation.isPending}
                className="rounded-lg bg-secondary px-3 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
              >
                Move to {taskStatusMeta(nextStatus).label} →
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => deleteMutation.mutate()}
                title="Delete task"
                className="rounded-lg border border-red-200 p-2 text-red-500 transition hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
