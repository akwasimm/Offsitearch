import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Landmark, Loader2, Pencil, Phone, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getProjects } from '../../api/projects';
import {
  createVendor,
  deleteVendor,
  getVendor,
  getVendors,
  updateVendor,
} from '../../api/vendors';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/Toast';
import {
  vendorCategoryLabel,
  VENDOR_CATEGORY_OPTIONS,
} from '../../lib/constants';

import type {
  ProjectListItem,
  Vendor,
  VendorCategory,
  VendorCreateInput,
  VendorListItem,
} from '../../lib/types';
import { useTranslation } from 'react-i18next';

function errDetail(err: unknown): string | null {
  return (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? null;
}

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const selectClass =
  'h-10 rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:opacity-50';
const secondaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40 disabled:opacity-50';
const dangerBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-danger/30 bg-surface px-3 text-sm font-medium text-danger transition hover:bg-dangerSoft focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 disabled:opacity-50';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

export default function VendorsPage() {
  const { t } = useTranslation();
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState('');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [editing, setEditing] = useState<VendorListItem | null>(null);

  const vendors = useQuery({
    queryKey: ['vendors', category, search, minRating],
    queryFn: () =>
      getVendors({
        category: category || undefined,
        search: search || undefined,
        rating: minRating === '' ? undefined : Number(minRating),
      }),
  });

  const vendorsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of vendors.data ?? []) {
      map.set(v.category, (map.get(v.category) ?? 0) + 1);
    }
    return map;
  }, [vendors.data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t('nav.vendors')}</h1>
          <p className="mt-1 text-sm text-muted">
            Manage contractors and suppliers working with the studio.
          </p>
        </div>
        <button onClick={() => setCreating(true)} className={primaryBtnClass}>
          <Plus className="h-4 w-4" /> Add Vendor
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendors…"
            className={`${inputClass} w-64 pl-9`}
          />
        </div>
        <select
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
          className={selectClass}
        >
          <option value="">Any rating</option>
          <option value="3">3★ and above</option>
          <option value="4">4★ and above</option>
          <option value="5">5★ only</option>
        </select>
        {(category || minRating) && (
          <button
            onClick={() => {
              setCategory('');
              setMinRating('');
            }}
            className={secondaryBtnClass}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-1">
          <button
            onClick={() => setCategory('')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              category === '' ? 'bg-orange text-white' : 'text-muted hover:text-ink'
            }`}
          >
            All
          </button>
          {VENDOR_CATEGORY_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                category === c ? 'bg-orange text-white' : 'text-muted hover:text-ink'
              }`}
            >
              {vendorCategoryLabel(c)}
              <span className="ml-1.5 rounded-full bg-white/20 px-1.5 text-xs">
                {vendorsByCategory.get(c) ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {vendors.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : (vendors.data ?? []).length === 0 ? (
        <EmptyState
          title="No vendors found"
          text="Add your first vendor to get started."
          icon={Building2}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(vendors.data ?? []).map((v) => (
            <VendorCard
              key={v.id}
              vendor={v}
              onOpen={() => setSelected(v.id)}
              onEdit={() => setEditing(v)}
            />
          ))}
        </div>
      )}

      {creating && (
        <VendorFormModal
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
          }}
        />
      )}
      {editing && (
        <VendorFormModal
          vendor={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
          }}
        />
      )}
      {selected !== null && <VendorProfileModal id={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function VendorCard({
  vendor,
  onOpen,
  onEdit,
}: {
  vendor: VendorListItem;
  onOpen: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card transition hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-info/10 text-info"
          onClick={onOpen}
        >
          <Building2 className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            title="Edit"
            className="rounded-lg p-1.5 text-muted transition hover:bg-surfaceWarm hover:text-ink"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-0.5 px-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Number(vendor.rating) ? 'fill-amber-400 text-amber-400' : 'text-border'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
      <h3
        className="mt-3 cursor-pointer text-base font-bold text-ink hover:underline"
        onClick={onOpen}
      >
        {vendor.name}
      </h3>
      <span className="mt-1 inline-block rounded-full bg-surfaceWarm px-2.5 py-0.5 text-xs font-medium text-graphite">
        {vendorCategoryLabel(vendor.category as VendorCategory)}
      </span>
      <div className="mt-3 space-y-1 text-sm text-muted">
        <p className="flex items-center gap-2">
          <Phone className="h-3.5 w-3.5" /> {vendor.phone ?? vendor.contact_person ?? '—'}
        </p>
        <p className="truncate">{vendor.gst_number ? `GST: ${vendor.gst_number}` : 'No GST'}</p>
        {vendor.notes && (
          <p className="line-clamp-1 truncate text-xs italic text-muted" title={vendor.notes}>
            {vendor.notes}
          </p>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
        <span className="flex items-center gap-2">
          <b className="text-ink">{vendor.project_count}</b> linked project
          {vendor.project_count === 1 ? '' : 's'}
          {vendor.bank_details && (
            <span className="inline-flex items-center gap-1 rounded-full bg-successSoft px-2 py-0.5 font-medium text-success">
              <Landmark className="h-3 w-3" /> bank
            </span>
          )}
        </span>
        {!vendor.is_active && <span className="text-danger">Inactive</span>}
      </div>
    </div>
  );
}

interface VendorFormValues {
  name: string;
  category: VendorCategory;
  contact_person: string;
  phone: string;
  email: string;
  address: string;
  gst_number: string;
  bank_details: string;
  rating: number;
  notes: string;
  project_ids: number[];
}

function VendorFormModal({
  vendor,
  onClose,
  onSaved,
}: {
  vendor?: VendorListItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const projects = useQuery({ queryKey: ['projects-options'], queryFn: () => getProjects({ page_size: 100 }) });

  const [form, setForm] = useState<VendorFormValues>({
    name: vendor?.name ?? '',
    category: (vendor?.category as VendorCategory) ?? 'contractor',
    contact_person: vendor?.contact_person ?? '',
    phone: vendor?.phone ?? '',
    email: vendor?.email ?? '',
    address: '',
    gst_number: vendor?.gst_number ?? '',
    bank_details: '',
    rating: Number(vendor?.rating ?? 0),
    notes: '',
    project_ids: [],
  });

  const save = useMutation({
    mutationFn: (payload: VendorCreateInput) =>
      vendor ? updateVendor(vendor.id, payload) : createVendor(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast(vendor ? 'Vendor updated' : 'Vendor created', 'success');
      onSaved();
    },
    onError: (err) => {
      toast(errDetail(err) ?? 'Failed to save vendor', 'error');
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate({
      ...form,
      rating: form.rating,
      project_ids: form.project_ids,
    });
  }

  function set<K extends keyof VendorFormValues>(key: K, value: VendorFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleProject(id: number) {
    set(
      'project_ids',
      form.project_ids.includes(id)
        ? form.project_ids.filter((p) => p !== id)
        : [...form.project_ids, id],
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{vendor ? 'Edit Vendor' : 'Add Vendor'}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className={modalLabelClass}>
              Name *
              <input
                required
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Category
              <select
                value={form.category}
                onChange={(e) => set('category', e.target.value as VendorCategory)}
                className={`${selectClass} mt-1`}
              >
                {VENDOR_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {vendorCategoryLabel(c)}
                  </option>
                ))}
              </select>
            </label>
            <label className={modalLabelClass}>
              Contact person
              <input
                value={form.contact_person}
                onChange={(e) => set('contact_person', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Phone
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className={`${inputClass} mt-1`} />
            </label>
            <label className={modalLabelClass}>
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              GST number
              <input
                value={form.gst_number}
                onChange={(e) => set('gst_number', e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
          </div>
          <label className={modalLabelClass}>
            Address
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>
          <label className={modalLabelClass}>
            Bank details
            <input
              value={form.bank_details}
              onChange={(e) => set('bank_details', e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={modalLabelClass}>
              Rating ({form.rating}/5)
              <input
                type="number"
                min="0"
                max="5"
                step="0.5"
                value={form.rating}
                onChange={(e) => set('rating', Number(e.target.value))}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Notes
              <input value={form.notes} onChange={(e) => set('notes', e.target.value)} className={`${inputClass} mt-1`} />
            </label>
          </div>

          <label className={modalLabelClass}>
            Linked projects
            <div className="mt-1 max-h-28 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">
              {(projects.data?.items ?? []).map((p: ProjectListItem) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={form.project_ids.includes(p.id)}
                    onChange={() => toggleProject(p.id)}
                    className="rounded border-border"
                  />
                  {p.project_code}
                </label>
              ))}
            </div>
          </label>

          {errDetail(save.error) && (
            <div className="rounded-lg bg-dangerSoft px-3 py-2 text-sm text-danger">
              {errDetail(save.error)}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={save.isPending || !form.name}
              className={primaryBtnClass}
            >
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {vendor ? 'Save changes' : 'Add vendor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function VendorProfileModal({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const vendor = useQuery({ queryKey: ['vendor', id], queryFn: () => getVendor(id) });
  const remove = useMutation({
    mutationFn: () => deleteVendor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      toast('Vendor deactivated', 'success');
      onClose();
    },
    onError: (err) => {
      toast(errDetail(err) ?? 'Failed to deactivate vendor', 'error');
    },
  });

  if (vendor.isPending) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
        <Skeleton className="h-64 w-full max-w-xl rounded-xl" />
      </div>
    );
  }

  const v: Vendor = vendor.data!;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-info/10 text-info">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">{v.name}</h2>
              <span className="text-xs font-medium text-muted">
                {vendorCategoryLabel(v.category as VendorCategory)}
              </span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-1">
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              className={`h-4 w-4 ${
                i < Number(v.rating) ? 'fill-amber-400 text-amber-400' : 'text-border'
              }`}
            />
          ))}
          <span className="ml-2 text-xs text-muted">
            {v.rating} / 5 {v.is_active ? '· Active' : '· Inactive'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <InfoRow label="Contact" value={v.contact_person} />
          <InfoRow label="Phone" value={v.phone} />
          <InfoRow label="Email" value={v.email} />
          <InfoRow label="GST" value={v.gst_number} />
          <InfoRow label="Address" value={v.address} />
          <InfoRow label="Bank details" value={v.bank_details} />
        </div>

        {v.notes && (
          <p className="mt-3 rounded-lg bg-surfaceWarm px-4 py-2 text-sm text-muted">{v.notes}</p>
        )}

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Linked projects
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(v.projects ?? []).length === 0 ? (
              <span className="text-sm text-muted">No linked projects</span>
            ) : (
              (v.projects ?? []).map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-surfaceWarm px-3 py-1 text-xs font-medium text-graphite"
                >
                  {p.project_code ?? p.project_name ?? `Project #${p.project_id}`}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-between border-t border-border pt-4">
          <button
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            className={dangerBtnClass}
          >
            {remove.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Deactivate
          </button>
        </div>

        {errDetail(remove.error) && (
          <div className="mt-3 rounded-lg bg-dangerSoft px-3 py-2 text-sm text-danger">
            {errDetail(remove.error)}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="font-medium text-ink">{value ?? '—'}</p>
    </div>
  );
}
