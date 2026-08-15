import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  ChevronLeft,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addCommunication, getClientProfile } from '../../api/clients';
import {
  clientTypeLabel,
  COMMUNICATION_TYPE_LABELS,
  COMMUNICATION_TYPE_OPTIONS,
  formatINR,
  projectTypeLabel,
} from '../../lib/constants';
import { toISODate } from '../../lib/date';
import type { CommunicationInput, CommunicationType } from '../../lib/types';
import { ProjectStatusBadge } from '../projects/components/ProjectStatusBadge';

export default function ClientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const clientId = Number(id);
  const queryClient = useQueryClient();
  const [showCommForm, setShowCommForm] = useState(false);

  const profile = useQuery({ queryKey: ['client-profile', clientId], queryFn: () => getClientProfile(clientId) });

  const commMutation = useMutation({
    mutationFn: (payload: CommunicationInput) => addCommunication(clientId, payload),
    onSuccess: () => {
      setShowCommForm(false);
      queryClient.invalidateQueries({ queryKey: ['client-profile', clientId] });
    },
  });

  if (profile.isPending) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
      </div>
    );
  }

  const data = profile.data;
  if (!data) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
        Client not found.
      </div>
    );
  }

  const { client, projects, communications, financial_summary: fin } = data;

  return (
    <div className="space-y-6">
      <Link
        to="/clients"
        className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-text"
      >
        <ChevronLeft className="h-4 w-4" />
        All clients
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {client.client_type === 'individual' ? (
              <UserRound className="h-6 w-6" />
            ) : (
              <Building2 className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text">{client.name}</h1>
            <p className="mt-0.5 text-sm text-text-secondary">
              {clientTypeLabel(client.client_type)}
              {client.company_name ? ` · ${client.company_name}` : ''}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowCommForm(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Log Communication
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-text-secondary">Total projects</p>
          <p className="mt-1 text-2xl font-bold text-text">{fin.total_projects}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-text-secondary">Total budget</p>
          <p className="mt-1 text-2xl font-bold text-text">{formatINR(fin.total_budget)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-card p-4">
          <p className="text-xs uppercase tracking-wide text-text-secondary">Studio fee</p>
          <p className="mt-1 text-2xl font-bold text-text">{formatINR(fin.total_studio_fee)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-secondary">Projects</h2>
            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-text-secondary">
                No projects for this client yet.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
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
                          <Link to={`/projects/${p.id}`} className="font-medium text-text hover:underline">
                            {p.name}
                          </Link>
                          <p className="text-xs text-text-secondary">{p.project_code}</p>
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{projectTypeLabel(p.project_type)}</td>
                        <td className="px-4 py-3">
                          <ProjectStatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3 text-text-secondary">{p.progress_pct}%</td>
                        <td className="px-4 py-3 font-medium text-text">{formatINR(p.studio_fee)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-secondary">
              Contact log ({communications.length})
            </h2>
            <div className="space-y-3">
              {communications.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-sm text-text-secondary">
                  No communications logged yet.
                </div>
              )}
              {communications.map((c) => (
                <div key={c.id} className="rounded-xl border border-gray-200 bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      {COMMUNICATION_TYPE_LABELS[c.type]}
                    </span>
                    <span className="text-xs text-text-secondary">
                      {c.user_name} · {new Date(c.occurred_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                  {c.subject && <p className="mt-2 text-sm font-medium text-text">{c.subject}</p>}
                  {c.notes && <p className="mt-1 text-sm text-text-secondary">{c.notes}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-card p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-secondary">Details</h3>
            <dl className="space-y-2.5 text-sm">
              <DetailRow icon={<Phone className="h-4 w-4" />} label="Phone" value={client.phone ?? '—'} />
              <DetailRow icon={<Mail className="h-4 w-4" />} label="Email" value={client.email ?? '—'} />
              <DetailRow icon={<MapPin className="h-4 w-4" />} label="Address" value={client.address ?? '—'} />
              <DetailRow icon={<Landmark className="h-4 w-4" />} label="GST" value={client.gst_number ?? '—'} />
              <DetailRow icon={<Landmark className="h-4 w-4" />} label="PAN" value={client.pan_number ?? '—'} />
              <DetailRow icon={<UserRound className="h-4 w-4" />} label="Contact" value={client.contact_person ?? '—'} />
            </dl>
          </div>

          <div className="rounded-xl border border-gray-200 bg-card p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-text-secondary">Finance</h3>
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
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-text-secondary">
        {icon}
        {label}
      </dt>
      <dd className="text-right text-text">{value}</dd>
    </div>
  );
}

function FinanceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-0 last:pb-0">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="font-medium text-text">{value}</dd>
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
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <h2 className="text-lg font-bold text-text">Log Communication</h2>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CommunicationType)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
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
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            rows={3}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <label className="text-xs text-text-secondary">
            Date
            <input
              type="date"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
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
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-text-secondary transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
            >
              {pending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
