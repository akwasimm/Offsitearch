import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Pencil, Pin, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { createNotice, deleteNotice, getNotices, updateNotice } from '../../api/notices';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { Loading } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import { noticeImportanceMeta } from '../../lib/constants';
import { formatDate } from '../../lib/date';
import type { Notice, NoticeImportance, NoticeInput } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';

export default function NoticeBoardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const [modal, setModal] = useState<{ editing?: Notice } | null>(null);
  const [deleting, setDeleting] = useState<Notice | null>(null);

  const notices = useQuery({
    queryKey: ['notices', isAdmin],
    queryFn: () => getNotices({ include_inactive: isAdmin }),
  });

  const toggleActive = useMutation({
    mutationFn: (notice: Notice) => updateNotice(notice.id, { is_active: !notice.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notices'] });
      toast('Notice updated', 'success');
    },
    onError: () => toast('Failed to update notice', 'error'),
  });

  const remove = useMutation({
    mutationFn: () => deleteNotice(deleting!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notices'] });
      toast('Notice deleted', 'success');
      setDeleting(null);
    },
    onError: () => toast('Failed to delete notice', 'error'),
  });

  const sorted = [...(notices.data ?? [])].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Notice Board</h1>
          <p className="mt-1 text-sm text-text-secondary">Announcements and updates from the studio.</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Post Notice
          </button>
        )}
      </div>

      {notices.isPending ? (
        <Loading />
      ) : sorted.length === 0 ? (
        <EmptyState
          title="No notices yet"
          description="Announcements will appear here."
          icon={Megaphone}
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((n) => {
            const meta = noticeImportanceMeta(n.importance);
            return (
              <div
                key={n.id}
                className={`rounded-xl border border-gray-200 bg-card p-5 ${
                  n.is_pinned ? 'border-orange/40 ring-1 ring-orange/20' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {n.is_pinned && (
                      <Pin className="mt-1 h-4 w-4 shrink-0 fill-orange/60 text-orange" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-text">{n.title}</h2>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.badge}`}>
                          {meta.label}
                        </span>
                        {!n.is_active && isAdmin && (
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                            Inactive
                          </span>
                        )}
                      </div>
                      {n.body && <p className="mt-2 text-sm text-text-secondary">{n.body}</p>}
                      <p className="mt-3 text-xs text-text-secondary">
                        Posted {formatDate(n.created_at)}
                        {n.expiry_date ? ` · Expires ${formatDate(n.expiry_date)}` : ''}
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => setModal({ editing: n })}
                        className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleting(n)}
                        className="rounded-lg p-1.5 text-text-secondary transition hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                {isAdmin && (
                  <button
                    onClick={() => toggleActive.mutate(n)}
                    className="mt-3 text-xs font-medium text-text-secondary underline-offset-2 hover:text-primary hover:underline"
                  >
                    {n.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modal && <NoticeModal notice={modal.editing} onClose={() => setModal(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete notice?"
          message={`"${deleting.title}" will be permanently removed.`}
          confirmLabel="Delete"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function NoticeModal({ notice, onClose }: { notice?: Notice; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<NoticeInput>({
    title: notice?.title ?? '',
    body: notice?.body ?? '',
    importance: notice?.importance ?? 'medium',
    is_pinned: notice?.is_pinned ?? false,
    publish_date: notice?.publish_date ?? '',
    expiry_date: notice?.expiry_date ?? '',
  });

  const save = useMutation({
    mutationFn: () => {
      const payload: NoticeInput = {
        ...form,
        publish_date: form.publish_date || null,
        expiry_date: form.expiry_date || null,
      };
      return notice ? updateNotice(notice.id, payload) : createNotice(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notices'] });
      toast(notice ? 'Notice updated' : 'Notice posted', 'success');
      onClose();
    },
    onError: () => toast('Failed to save notice', 'error'),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">{notice ? 'Edit notice' : 'Post notice'}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Title" required>
            <input
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="input"
            />
          </Field>
          <Field label="Body">
            <textarea
              rows={4}
              value={form.body ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              className="input"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Importance">
              <select
                value={form.importance}
                onChange={(e) => setForm((p) => ({ ...p, importance: e.target.value as NoticeImportance }))}
                className="input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
            <Field label="Publish date">
              <input
                type="date"
                value={form.publish_date ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, publish_date: e.target.value }))}
                className="input"
              />
            </Field>
            <Field label="Expiry date">
              <input
                type="date"
                value={form.expiry_date ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, expiry_date: e.target.value }))}
                className="input"
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={form.is_pinned}
              onChange={(e) => setForm((p) => ({ ...p, is_pinned: e.target.checked }))}
              className="rounded border-gray-300"
            />
            Pin to top
          </label>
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
              disabled={save.isPending || !form.title}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
            >
              {notice ? 'Save changes' : 'Post notice'}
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
