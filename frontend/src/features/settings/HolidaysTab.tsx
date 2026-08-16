import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { createHoliday, deleteHoliday, getHolidays, updateHoliday } from '../../api/settings';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../components/Toast';
import { formatDate } from '../../lib/date';
import type { HolidayFull, HolidayInput } from '../../lib/types';

export function HolidaysTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const holidays = useQuery({ queryKey: ['holidays'], queryFn: getHolidays });
  const [modal, setModal] = useState<{ editing?: HolidayFull } | null>(null);
  const [deleting, setDeleting] = useState<HolidayFull | null>(null);

  const remove = useMutation({
    mutationFn: () => deleteHoliday(deleting!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      toast('Holiday deleted', 'success');
      setDeleting(null);
    },
    onError: () => toast('Failed to delete holiday', 'error'),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">
          Office holidays. Recurring holidays repeat every year.
        </p>
        <button
          onClick={() => setModal({})}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add Holiday
        </button>
      </div>

      {holidays.isPending ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (holidays.data ?? []).length === 0 ? (
        <EmptyState title="No holidays" description="Add your first office holiday." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-surfaceWarm text-xs uppercase tracking-wide text-text-secondary">
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Recurring</th>
                <th className="px-4 py-3 font-semibold">Applies to</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(holidays.data ?? []).map((h) => (
                <tr key={h.id} className="border-b border-gray-50 last:border-0 hover:bg-surfaceWarm">
                  <td className="px-4 py-2.5 font-medium text-text">{h.name}</td>
                  <td className="px-4 py-2.5 text-text">{formatDate(h.date)}</td>
                  <td className="px-4 py-2.5">
                    {h.is_recurring ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Every year
                      </span>
                    ) : (
                      <span className="text-text-secondary">Once</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 capitalize text-text">{h.applicable_to}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setModal({ editing: h })}
                        className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleting(h)}
                        className="rounded-lg p-1.5 text-text-secondary transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <HolidayModal
          holiday={modal.editing}
          onClose={() => setModal(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete holiday?"
          message={`"${deleting.name}" will be removed.`}
          confirmLabel="Delete"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function HolidayModal({ holiday, onClose }: { holiday?: HolidayFull; onClose: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<HolidayInput>({
    name: holiday?.name ?? '',
    date: holiday?.date ?? '',
    is_recurring: holiday?.is_recurring ?? false,
    applicable_to: holiday?.applicable_to ?? 'all',
  });

  const save = useMutation({
    mutationFn: () => (holiday ? updateHoliday(holiday.id, form) : createHoliday(form)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      toast(holiday ? 'Holiday updated' : 'Holiday added', 'success');
      onClose();
    },
    onError: () => toast('Failed to save holiday', 'error'),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">{holiday ? 'Edit holiday' : 'Add holiday'}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="Name" required>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="input"
            />
          </Field>
          <Field label="Date" required>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              className="input"
            />
          </Field>
          <Field label="Applies to">
            <select
              value={form.applicable_to}
              onChange={(e) => setForm((p) => ({ ...p, applicable_to: e.target.value }))}
              className="input"
            >
              <option value="all">All employees</option>
              <option value="field">Field staff</option>
              <option value="office">Office staff</option>
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={form.is_recurring}
              onChange={(e) => setForm((p) => ({ ...p, is_recurring: e.target.checked }))}
              className="rounded border-gray-300"
            />
            Recurs every year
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
              disabled={save.isPending || !form.name || !form.date}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
            >
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {holiday ? 'Save changes' : 'Add holiday'}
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

export { CalendarDays };
