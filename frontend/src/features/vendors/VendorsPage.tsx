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

function errDetail(err: unknown): string | null {
  return (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? null;
}

export default function VendorsPage() {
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
          <h1 className="text-2xl font-bold text-text">Vendors</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage contractors and suppliers working with the studio.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add Vendor
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendors…"
            className="w-64 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <select
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none"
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
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text-secondary transition hover:bg-gray-50 hover:text-text"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-gray-200 bg-card p-1">
          <button
            onClick={() => setCategory('')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              category === '' ? 'bg-primary text-white' : 'text-text-secondary hover:text-text'
            }`}
          >
            All
          </button>
          {VENDOR_CATEGORY_OPTIONS.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                category === c ? 'bg-primary text-white' : 'text-text-secondary hover:text-text'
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
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (vendors.data ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-card py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-violet-700">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-text">No vendors found</h3>
          <p className="mt-1 text-sm text-text-secondary">Add your first vendor to get started.</p>
        </div>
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
    <div className="rounded-xl border border-gray-200 bg-card p-5 transition hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-violet-50 text-violet-700"
          onClick={onOpen}
        >
          <Building2 className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            title="Edit"
            className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-0.5 px-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Number(vendor.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
      <h3
        className="mt-3 cursor-pointer text-base font-bold text-text hover:underline"
        onClick={onOpen}
      >
        {vendor.name}
      </h3>
      <span className="mt-1 inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
        {vendorCategoryLabel(vendor.category as VendorCategory)}
      </span>
      <div className="mt-3 space-y-1 text-sm text-text-secondary">
        <p className="flex items-center gap-2">
          <Phone className="h-3.5 w-3.5" /> {vendor.phone ?? vendor.contact_person ?? '—'}
        </p>
        <p className="truncate">{vendor.gst_number ? `GST: ${vendor.gst_number}` : 'No GST'}</p>
        {vendor.notes && (
          <p className="line-clamp-1 truncate text-xs italic text-text-secondary" title={vendor.notes}>
            {vendor.notes}
          </p>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-text-secondary">
        <span className="flex items-center gap-2">
          <b className="text-text">{vendor.project_count}</b> linked project
          {vendor.project_count === 1 ? '' : 's'}
          {vendor.bank_details && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
              <Landmark className="h-3 w-3" /> bank
            </span>
          )}
        </span>
        {!vendor.is_active && <span className="text-red-600">Inactive</span>}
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
      onSaved();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">{vendor ? 'Edit Vendor' : 'Add Vendor'}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" required>
              <input
                required
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Category">
              <select
                value={form.category}
                onChange={(e) => set('category', e.target.value as VendorCategory)}
                className="input"
              >
                {VENDOR_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {vendorCategoryLabel(c)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Contact person">
              <input
                value={form.contact_person}
                onChange={(e) => set('contact_person', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className="input" />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className="input"
              />
            </Field>
            <Field label="GST number">
              <input
                value={form.gst_number}
                onChange={(e) => set('gst_number', e.target.value)}
                className="input"
              />
            </Field>
          </div>
          <Field label="Address">
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              className="input"
            />
          </Field>
          <Field label="Bank details">
            <input
              value={form.bank_details}
              onChange={(e) => set('bank_details', e.target.value)}
              className="input"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={`Rating (${form.rating}/5)`}>
              <input
                type="number"
                min="0"
                max="5"
                step="0.5"
                value={form.rating}
                onChange={(e) => set('rating', Number(e.target.value))}
                className="input"
              />
            </Field>
            <Field label="Notes">
              <input value={form.notes} onChange={(e) => set('notes', e.target.value)} className="input" />
            </Field>
          </div>

          <Field label="Linked projects">
            <div className="max-h-28 space-y-1.5 overflow-y-auto rounded-lg border border-gray-200 p-2">
              {(projects.data?.items ?? []).map((p: ProjectListItem) => (
                <label key={p.id} className="flex items-center gap-2 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={form.project_ids.includes(p.id)}
                    onChange={() => toggleProject(p.id)}
                    className="rounded border-gray-300"
                  />
                  {p.project_code}
                </label>
              ))}
            </div>
          </Field>

          {errDetail(save.error) && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errDetail(save.error)}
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
              disabled={save.isPending || !form.name}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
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

function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block text-xs text-text-secondary">
      {label}
      {required ? ' *' : ''}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function VendorProfileModal({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const vendor = useQuery({ queryKey: ['vendor', id], queryFn: () => getVendor(id) });
  const remove = useMutation({
    mutationFn: () => deleteVendor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      onClose();
    },
  });

  if (vendor.isPending) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <Loader2 className="h-6 w-6 animate-spin text-white" />
      </div>
    );
  }

  const v: Vendor = vendor.data!;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text">{v.name}</h2>
              <span className="text-xs font-medium text-text-secondary">
                {vendorCategoryLabel(v.category as VendorCategory)}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-1">
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              className={`h-4 w-4 ${
                i < Number(v.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'
              }`}
            />
          ))}
          <span className="ml-2 text-xs text-text-secondary">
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
          <p className="mt-3 rounded-lg bg-gray-50 px-4 py-2 text-sm text-text-secondary">{v.notes}</p>
        )}

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            Linked projects
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(v.projects ?? []).length === 0 ? (
              <span className="text-sm text-text-secondary">No linked projects</span>
            ) : (
              (v.projects ?? []).map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  {p.project_code ?? p.project_name ?? `Project #${p.project_id}`}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-between border-t border-gray-100 pt-4">
          <button
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {remove.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Deactivate
          </button>
        </div>

        {errDetail(remove.error) && (
          <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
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
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="font-medium text-text">{value ?? '—'}</p>
    </div>
  );
}
