import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Download, HardHat, MapPin, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getProjects } from '../../api/projects';
import {
  createSiteVisit,
  deleteSiteVisit,
  getSiteVisitPhoto,
  getSiteVisits,
  siteVisitReportUrl,
  updateSiteVisit,
  uploadSiteVisitPhoto,
} from '../../api/siteVisits';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { Loading } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import { siteVisitStatusMeta } from '../../lib/constants';
import { formatDate, formatTime } from '../../lib/date';
import type { ProjectListItem, SiteVisit, SiteVisitInput, SiteVisitPhoto, SiteVisitStatus } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';

const CAN_CREATE = new Set(['super_admin', 'admin', 'project_lead']);

export default function SiteVisitsPage() {
  const user = useAuthStore((s) => s.user);
  const canCreate = !!user && CAN_CREATE.has(user.role);
  const [statusFilter, setStatusFilter] = useState<SiteVisitStatus | 'all'>('all');
  const [creating, setCreating] = useState(false);

  const visits = useQuery({ queryKey: ['site-visits'], queryFn: () => getSiteVisits({}) });

  const filtered =
    statusFilter === 'all'
      ? visits.data ?? []
      : (visits.data ?? []).filter((v) => v.status === statusFilter);

  const sorted = [...filtered].sort((a, b) => new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Site Visits</h1>
          <p className="mt-1 text-sm text-text-secondary">Track on-site visits across active projects.</p>
        </div>
        {canCreate && (
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Log Site Visit
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'scheduled', 'completed', 'cancelled'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
              statusFilter === s
                ? 'bg-primary text-white'
                : 'border border-gray-200 bg-card text-text-secondary hover:bg-gray-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {visits.isPending ? (
        <Loading />
      ) : sorted.length === 0 ? (
        <EmptyState
          title="No site visits"
          description="Logged site visits will appear here."
          icon={HardHat}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sorted.map((v) => (
            <SiteVisitCard key={v.id} visit={v} canCreate={canCreate} />
          ))}
        </div>
      )}

      {creating && <SiteVisitFormModal onClose={() => setCreating(false)} />}
    </div>
  );
}

function SiteVisitCard({ visit, canCreate }: { visit: SiteVisit; canCreate: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const canManage = canCreate || isAdmin;
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const status = siteVisitStatusMeta(visit.status);

  const markCompleted = useMutation({
    mutationFn: () => updateSiteVisit(visit.id, { status: 'completed' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-visits'] });
      toast('Visit marked completed', 'success');
    },
    onError: () => toast('Failed to update visit', 'error'),
  });

  const upload = useMutation({
    mutationFn: (file: File) => uploadSiteVisitPhoto(visit.id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-visits'] });
      toast('Photo uploaded', 'success');
    },
    onError: () => toast('Photo upload failed', 'error'),
  });

  const remove = useMutation({
    mutationFn: () => deleteSiteVisit(visit.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-visits'] });
      toast('Site visit deleted', 'success');
      setConfirmDelete(false);
    },
    onError: () => toast('Failed to delete visit', 'error'),
  });

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) upload.mutate(file);
    e.target.value = '';
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-text-secondary">
            {visit.project_name ? visit.project_name : visit.project_code ?? 'General site visit'}
          </p>
          <h3 className="mt-0.5 text-base font-bold text-text">{visit.purpose || 'Site visit'}</h3>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-text-secondary">
            <span className={`rounded-full px-2 py-0.5 font-medium ${status.badge}`}>{status.label}</span>
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {visit.location ?? 'Location not set'}
            </span>
          </div>
        </div>
        {canManage && (
          <button
            onClick={() => setConfirmDelete(true)}
            className="rounded-lg p-1.5 text-text-secondary transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-3 text-sm text-text-secondary">
        {formatDate(visit.visit_date)}
        {visit.start_time || visit.end_time ? ` · ${formatTime(visit.start_time)}–${formatTime(visit.end_time)}` : ''}
        {visit.creator_name ? ` · logged by ${visit.creator_name}` : ''}
      </p>

      {visit.notes && <p className="mt-3 rounded-lg bg-surfaceWarm px-3 py-2 text-sm text-text-secondary">{visit.notes}</p>}

      {visit.photos.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {visit.photos.map((p) => (
            <SiteVisitPhoto key={p.id} visitId={visit.id} photo={p} />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        {canManage && (
          <button
            onClick={() => fileRef.current?.click()}
            disabled={upload.isPending}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-text-secondary transition hover:bg-gray-50 disabled:opacity-50"
          >
            <Camera className="h-3.5 w-3.5" /> Add photo
          </button>
        )}
        <a
          href={siteVisitReportUrl(visit.id)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-text-secondary transition hover:bg-gray-50"
        >
          <Download className="h-3.5 w-3.5" /> PDF report
        </a>
        {visit.status === 'scheduled' && canManage && (
          <button
            onClick={() => markCompleted.mutate()}
            className="ml-auto rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
          >
            Mark completed
          </button>
        )}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete site visit?"
          message={`"${visit.purpose || 'This site visit'}" and its photos will be permanently removed.`}
          confirmLabel="Delete"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}

function SiteVisitPhoto({ visitId, photo }: { visitId: number; photo: SiteVisitPhoto }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;
    getSiteVisitPhoto(visitId, photo.id)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [visitId, photo.id]);

  if (failed) return <div className="h-16 w-16 rounded-lg bg-gray-100" title="Photo unavailable" />;
  if (!url) return <div className="h-16 w-16 animate-pulse rounded-lg bg-gray-100" />;
  return <img src={url} alt={photo.caption ?? 'Site visit photo'} className="h-16 w-16 rounded-lg object-cover" />;
}

function SiteVisitFormModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const projects = useQuery({
    queryKey: ['projects-light'],
    queryFn: () => getProjects({ page_size: 100 }),
    enabled: !!user,
  });

  const [form, setForm] = useState<SiteVisitInput>({
    project_id: 0,
    visit_date: new Date().toISOString().slice(0, 10),
    start_time: '',
    end_time: '',
    purpose: '',
    notes: '',
    location: '',
  });

  const save = useMutation({
    mutationFn: () => createSiteVisit({ ...form, project_id: Number(form.project_id) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-visits'] });
      toast('Site visit logged', 'success');
      onClose();
    },
    onError: (err) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast(detail ?? 'Failed to log visit', 'error');
    },
  });

  function set<K extends keyof SiteVisitInput>(key: K, value: SiteVisitInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  const projectsList = (projects.data as unknown as { results: ProjectListItem[] } | undefined)?.results ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">Log site visit</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Purpose" required>
            <input
              required
              value={form.purpose ?? ''}
              onChange={(e) => set('purpose', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Project" required>
            <select
              required
              value={form.project_id}
              onChange={(e) => set('project_id', Number(e.target.value))}
              className="input"
            >
              <option value={0} disabled>
                Select project…
              </option>
              {projectsList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_code} — {p.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Visit date" required>
              <input
                type="date"
                required
                value={form.visit_date}
                onChange={(e) => set('visit_date', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Location">
              <input
                value={form.location ?? ''}
                onChange={(e) => set('location', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Start time">
              <input
                type="time"
                value={form.start_time ?? ''}
                onChange={(e) => set('start_time', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="End time">
              <input
                type="time"
                value={form.end_time ?? ''}
                onChange={(e) => set('end_time', e.target.value)}
                className="input"
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              rows={3}
              value={form.notes ?? ''}
              onChange={(e) => set('notes', e.target.value)}
              className="input"
            />
          </Field>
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
              disabled={save.isPending || !form.purpose || !form.visit_date || form.project_id === 0}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
            >
              Log visit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs text-text-secondary">
      {label}
      {required ? ' *' : ''}
      <div className="mt-1">{children}</div>
    </label>
  );
}
