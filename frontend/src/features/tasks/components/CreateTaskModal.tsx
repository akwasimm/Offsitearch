import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState } from 'react';
import { getProject } from '../../../api/projects';
import { TASK_PRIORITY_OPTIONS } from '../../../lib/constants';
import type { TaskPriority } from '../../../lib/types';

const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40';
const modalFieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

export default function CreateTaskModal({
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
