import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Loader2, Mail, Phone, Plus, Search, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createClient, getClients } from '../../api/clients';
import { clientTypeLabel, CLIENT_TYPE_OPTIONS } from '../../lib/constants';
import type { ClientCreateInput, ClientType } from '../../lib/types';

export default function ClientsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const clients = useQuery({
    queryKey: ['clients', search, type, page],
    queryFn: () =>
      getClients({
        search: search || undefined,
        client_type: type || undefined,
        page,
        page_size: 12,
      }),
  });

  const createMutation = useMutation({
    mutationFn: createClient,
    onSuccess: () => {
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });

  const total = clients.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 12));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Clients</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Every client and their projects, finances and conversations in one place.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, company, email…"
            className="w-72 rounded-lg border border-gray-200 bg-card py-2 pl-9 pr-3 text-sm text-text focus:border-primary focus:outline-none"
          />
        </label>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-200 bg-card px-3 py-2 text-sm text-text focus:border-primary focus:outline-none"
        >
          <option value="">All types</option>
          {CLIENT_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {clientTypeLabel(t)}
            </option>
          ))}
        </select>
      </div>

      {clients.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : clients.data?.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-text-secondary">
          No clients found.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clients.data?.items.map((c) => (
            <Link
              key={c.id}
              to={`/clients/${c.id}`}
              className="rounded-xl border border-gray-200 bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {c.client_type === 'individual' ? (
                    <UserRound className="h-5 w-5" />
                  ) : (
                    <Building2 className="h-5 w-5" />
                  )}
                </div>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                  {clientTypeLabel(c.client_type)}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-text">{c.name}</h3>
              <p className="text-xs text-text-secondary">{c.company_name ?? '—'}</p>
              <div className="mt-3 space-y-1 text-sm text-text-secondary">
                {c.contact_person && <p>Contact: {c.contact_person}</p>}
                {c.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {c.phone}
                  </p>
                )}
                {c.email && (
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {c.email}
                  </p>
                )}
              </div>
              <div className="mt-3 border-t border-gray-100 pt-2 text-xs text-text-secondary">
                <span className="font-semibold text-text">{c.project_count}</span> active project
                {c.project_count === 1 ? '' : 's'}
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm text-text-secondary">
        <span>
          Showing {total === 0 ? 0 : (page - 1) * 12 + 1}–{Math.min(page * 12, total)} of {total}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            ← Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={page >= pageCount}
            className="rounded-lg border border-gray-200 bg-card px-3 py-1.5 font-medium transition hover:bg-gray-50 disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <CreateClientModal
            onClose={() => setShowCreate(false)}
            onSubmit={(payload) => createMutation.mutate(payload)}
            pending={createMutation.isPending}
            error={createMutation.error as { response?: { data?: { detail?: string } } } | null}
          />
        </div>
      )}
    </div>
  );
}

function CreateClientModal({
  onClose,
  onSubmit,
  pending,
  error,
}: {
  onClose: () => void;
  onSubmit: (payload: ClientCreateInput) => void;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
}) {
  const [name, setName] = useState('');
  const [clientType, setClientType] = useState<ClientType>('individual');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [source, setSource] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      name,
      client_type: clientType,
      company_name: companyName || undefined,
      contact_person: contactPerson || undefined,
      phone: phone || undefined,
      email: email || undefined,
      address: address || undefined,
      source: source || undefined,
    });
  }

  return (
    <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
      <h2 className="text-lg font-bold text-text">Add Client</h2>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Client name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={clientType}
            onChange={(e) => setClientType(e.target.value as ClientType)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            {CLIENT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {clientTypeLabel(t)}
              </option>
            ))}
          </select>
          <input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company (if any)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="Contact person"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="Source (referral, walk-in…)"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>
        <textarea
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Address"
          rows={2}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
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
            {pending ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}
