import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Pencil,
  Phone,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { addCommunication, deleteClient, getClientProfile, updateClient } from '../../api/clients';
import {
  CLIENT_TYPE_OPTIONS,
  clientTypeLabel,
  COMMUNICATION_TYPE_LABELS,
  COMMUNICATION_TYPE_OPTIONS,
  formatINR,
  projectTypeLabel,
} from '../../lib/constants';
import { toISODate } from '../../lib/date';
import type { ClientCreateInput, CommunicationInput, CommunicationType, ClientType } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { ProjectStatusBadge } from '../projects/components/ProjectStatusBadge';
import Breadcrumbs from '../../components/ui/Breadcrumbs';

export default function ClientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const clientId = Number(id);
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.user);
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const queryClient = useQueryClient();
  const [showCommForm, setShowCommForm] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState(false);

  const profile = useQuery({ queryKey: ['client-profile', clientId], queryFn: () => getClientProfile(clientId) });

  const commMutation = useMutation({
    mutationFn: (payload: CommunicationInput) => addCommunication(clientId, payload),
    onSuccess: () => {
      setShowCommForm(false);
      queryClient.invalidateQueries({ queryKey: ['client-profile', clientId] });
    },
  });

  const editMutation = useMutation({
    mutationFn: (payload: Partial<ClientCreateInput>) => updateClient(clientId, payload),
    onSuccess: () => {
      setShowEdit(false);
      queryClient.invalidateQueries({ queryKey: ['client-profile', clientId] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: () => deleteClient(clientId),
    onSuccess: () => {
      setShowDeactivate(false);
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      navigate('/clients');
    },
  });

  if (profile.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-graphite" />
      </div>
    );
  }

  const data = profile.data;
  if (!data) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-graphite">
        Client not found.
      </div>
    );
  }

  const { client, projects, communications, financial_summary: fin } = data;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Clients', to: '/clients' }, { label: client.name }]} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy/10 text-navy">
            {client.client_type === 'individual' ? (
              <UserRound className="h-6 w-6" />
            ) : (
              <Building2 className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink">{client.name}</h1>
            <p className="mt-0.5 text-sm text-graphite">
              {clientTypeLabel(client.client_type)}
              {client.company_name ? ` · ${client.company_name}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowEdit(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-gray-50"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </button>
          {isSuperAdmin && (
            <button
              onClick={() => setShowDeactivate(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Deactivate
            </button>
          )}
          <button
            onClick={() => setShowCommForm(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white transition hover:bg-orangeDark"
          >
            <MessageSquarePlus className="h-4 w-4" />
            Log Communication
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-graphite">Total projects</p>
          <p className="mt-1 text-2xl font-bold text-ink">{fin.total_projects}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-graphite">Total budget</p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatINR(fin.total_budget)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-graphite">Studio fee</p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatINR(fin.total_studio_fee)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-graphite">Projects</h2>
            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-graphite">
                No projects for this client yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-surface">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-graphite">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Project</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Progress</th>
                      <th className="px-4 py-3 font-semibold">Studio fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {projects.map((p) => (
                      <tr key={p.id} className="transition hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <Link to={`/projects/${p.id}`} className="font-medium text-ink hover:underline">
                            {p.name}
                          </Link>
                          <p className="text-xs text-graphite">{p.project_code}</p>
                        </td>
                        <td className="px-4 py-3 text-graphite">{projectTypeLabel(p.project_type)}</td>
                        <td className="px-4 py-3">
                          <ProjectStatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3 text-graphite">{p.progress_pct}%</td>
                        <td className="px-4 py-3 font-medium text-ink">{formatINR(p.studio_fee)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-graphite">
              Contact log ({communications.length})
            </h2>
            <div className="space-y-3">
              {communications.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-graphite">
                  No communications logged yet.
                </div>
              )}
              {communications.map((c) => (
                <div key={c.id} className="rounded-xl border border-gray-200 bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-navy/10 px-2.5 py-0.5 text-xs font-medium text-navy">
                      {COMMUNICATION_TYPE_LABELS[c.type]}
                    </span>
                    <span className="text-xs text-graphite">
                      {c.user_name} · {new Date(c.occurred_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {c.subject && <p className="mt-2 text-sm font-medium text-ink">{c.subject}</p>}
                  {c.notes && <p className="mt-1 text-sm text-graphite">{c.notes}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-surface p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-graphite">Details</h3>
            <dl className="space-y-2.5 text-sm">
              <DetailRow icon={<Phone className="h-4 w-4" />} label="Phone" value={client.phone ?? '—'} />
              <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={client.email ?? '—'} />
              <DetailRow icon={<MapPin className="h-4 w-4" />} label="Address" value={client.address ?? '—'} />
              <DetailRow icon={<Landmark className="h-4 w-4" />} label="GST" value={client.gst_number ?? '—'} />
              <DetailRow icon={<Landmark className="h-4 w-4" />} label="PAN" value={client.pan_number ?? '—'} />
              <DetailRow icon={<UserRound className="h-4 w-4" />} label="Contact" value={client.contact_person ?? '—'} />
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 bg-surface p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-graphite">Finance</h3>
            <dl className="space-y-2.5 text-sm">
              <FinanceRow label="Invoiced" value={formatINR(fin.invoiced)} />
              <FinanceRow label="Received" value={formatINR(fin.received)} />
              <FinanceRow label="Outstanding" value={formatINR(fin.outstanding)} />
            </dl>
          </div>
        </aside>
      </div>

      {showCommForm && (
        <CommunicationModal
          onClose={() => setShowCommForm(false)}
          onSubmit={(payload) => commMutation.mutate(payload)}
          pending={commMutation.isPending}
          error={commMutation.error as { response?: { data?: { detail?: string } } } | null}
        />
      )}

      {showEdit && (
        <EditClientModal
          client={client}
          onClose={() => setShowEdit(false)}
          onSubmit={(payload) => editMutation.mutate(payload)}
          pending={editMutation.isPending}
          error={editMutation.error as { response?: { data?: { detail?: string } } } | null}
        />
      )}

      {showDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Deactivate client</h2>
              <button onClick={() => setShowDeactivate(false)} className="rounded-lg p-1 text-graphite hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-graphite">
              Deactivate <span className="font-medium text-ink">{client.name}</span>? The client is hidden from the
              directory but its records are kept.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setShowDeactivate(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-graphite transition hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deactivateMutation.mutate()}
                disabled={deactivateMutation.isPending}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deactivateMutation.isPending ? 'Deactivating…' : 'Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EditClientModal({
  client,
  onClose,
  onSubmit,
  pending,
  error,
}: {
  client: {
    name: string;
    client_type: string;
    company_name: string | null;
    contact_person: string | null;
    phone: string | null;
    phone_secondary: string | null;
    email: string | null;
    address: string | null;
    gst_number: string | null;
    pan_number: string | null;
    source: string | null;
    budget_range: string | null;
    interest: string | null;
    notes: string | null;
  };
  onClose: () => void;
  onSubmit: (payload: Partial<ClientCreateInput>) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [form, setForm] = useState({
    name: client.name,
    client_type: client.client_type as ClientType,
    company_name: client.company_name ?? '',
    contact_person: client.contact_person ?? '',
    phone: client.phone ?? '',
    phone_secondary: client.phone_secondary ?? '',
    email: client.email ?? '',
    address: client.address ?? '',
    gst_number: client.gst_number ?? '',
    pan_number: client.pan_number ?? '',
    source: client.source ?? '',
    budget_range: client.budget_range ?? '',
    interest: client.interest ?? '',
    notes: client.notes ?? '',
  });

  const fieldClass =
    'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name: form.name,
      client_type: form.client_type,
      company_name: form.company_name || undefined,
      contact_person: form.contact_person || undefined,
      phone: form.phone || undefined,
      phone_secondary: form.phone_secondary || undefined,
      email: form.email || undefined,
      address: form.address || undefined,
      gst_number: form.gst_number || undefined,
      pan_number: form.pan_number || undefined,
      source: form.source || undefined,
      budget_range: form.budget_range || undefined,
      interest: form.interest || undefined,
      notes: form.notes || undefined,
    });
  }

  const set = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Edit client</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-graphite hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Name
              <input
                required
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className={`${fieldClass} mt-1`}
              />
            </label>
            <label className="text-xs text-graphite">
              Type
              <select
                value={form.client_type}
                onChange={(e) => setForm({ ...form, client_type: e.target.value as ClientType })}
                className={`${fieldClass} mt-1`}
              >
                {CLIENT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {clientTypeLabel(t)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Company
              <input value={form.company_name} onChange={(e) => set('company_name', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              Contact person
              <input value={form.contact_person} onChange={(e) => set('contact_person', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Phone
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              Alt phone
              <input value={form.phone_secondary} onChange={(e) => set('phone_secondary', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Email
              <input value={form.email} onChange={(e) => set('email', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              GST
              <input value={form.gst_number} onChange={(e) => set('gst_number', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              PAN
              <input value={form.pan_number} onChange={(e) => set('pan_number', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              Source
              <input value={form.source} onChange={(e) => set('source', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-graphite">
              Budget range
              <input value={form.budget_range} onChange={(e) => set('budget_range', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
            <label className="text-xs text-graphite">
              Interest
              <input value={form.interest} onChange={(e) => set('interest', e.target.value)} className={`${fieldClass} mt-1`} />
            </label>
          </div>
          <label className="block text-xs text-graphite">
            Address
            <textarea value={form.address} onChange={(e) => set('address', e.target.value)} rows={2} className={`${fieldClass} mt-1`} />
          </label>
          <label className="block text-xs text-graphite">
            Notes
            <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} className={`${fieldClass} mt-1`} />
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

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-graphite">
        {icon}
        {label}
      </dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}

function FinanceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-0 last:pb-0">
      <dt className="text-graphite">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}

function CommunicationModal({
  onClose,
  onSubmit,
  pending,
  error,
}: {
  onClose: () => void;
  onSubmit: (payload: CommunicationInput) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [type, setType] = useState<CommunicationType>('call');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [occurredAt, setOccurredAt] = useState(toISODate(new Date()));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      type,
      subject: subject || undefined,
      notes: notes || undefined,
      occurred_at: occurredAt || undefined,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-xl">
        <h2 className="text-lg font-bold text-ink">Log Communication</h2>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CommunicationType)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
          >
            {COMMUNICATION_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {COMMUNICATION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (optional)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            rows={3}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
          />
          <label className="text-xs text-graphite">
            Date
            <input
              type="date"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-navy focus:outline-none"
            />
          </label>
          {error?.response?.data?.detail && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error.response.data.detail}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-graphite transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-white transition hover:bg-orangeDark disabled:opacity-50"
            >
              {pending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
