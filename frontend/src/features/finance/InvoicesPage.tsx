import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FilePlus2, Loader2, Plus, Send, Wallet, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getClients } from '../../api/clients';
import {
  createInvoice,
  downloadInvoicePdf,
  getInvoice,
  getInvoices,
  recordInvoicePayment,
  sendInvoice,
} from '../../api/finance';
import { getProjects } from '../../api/projects';
import { EmptyState } from '../../components/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/Toast';
import {
  formatINR,
  invoiceStatusMeta,
  PAYMENT_METHOD_OPTIONS,
  paymentMethodLabel,
} from '../../lib/constants';
import type {
  ClientListItem,
  InvoiceCreateInput,
  InvoiceItemInput,
  PaymentMethod,
  ProjectListItem,
} from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { FinanceTabs } from './components/FinanceTabs';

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
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

const STATUS_TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'draft', label: 'Draft' },
  { key: 'sent', label: 'Sent' },
  { key: 'partial', label: 'Partial' },
  { key: 'paid', label: 'Paid' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function InvoicesPage() {
  const user = useAuthStore((s) => s.user);
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const invoices = useQuery({
    queryKey: ['invoices', status],
    queryFn: () => getInvoices(status ? { status } : {}),
  });

  const invoicesByStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of invoices.data ?? []) {
      map.set(i.status, (map.get(i.status) ?? 0) + 1);
    }
    return map;
  }, [invoices.data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Invoices</h1>
          <p className="mt-1 text-sm text-muted">Create, send and track client invoices.</p>
        </div>
        <button onClick={() => setCreating(true)} className={primaryBtnClass}>
          <Plus className="h-4 w-4" /> New Invoice
        </button>
      </div>
      <FinanceTabs role={user?.role} />

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatus(tab.key)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              status === tab.key ? 'bg-orange text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.key !== '' && (
              <span className="ml-1.5 rounded-full bg-white/20 px-1.5 text-xs">
                {invoicesByStatus.get(tab.key) ?? 0}
              </span>
            )}
          </button>
        ))}
      </div>

      {invoices.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : (invoices.data ?? []).length === 0 ? (
        <EmptyState
          title="No invoices yet"
          description="Create your first invoice to get started."
          icon={FilePlus2}
          action={
            <button onClick={() => setCreating(true)} className={primaryBtnClass}>
              <Plus className="h-4 w-4" /> New Invoice
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surfaceWarm text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-3 font-semibold">Invoice</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Issued</th>
                <th className="px-4 py-3 font-semibold">Due</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold text-right">Paid</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {(invoices.data ?? []).map((inv) => {
                const meta = invoiceStatusMeta(inv.status);
                return (
                  <tr
                    key={inv.id}
                    onClick={() => setSelectedId(inv.id)}
                    className="cursor-pointer border-b border-border transition last:border-0 hover:bg-surfaceWarm"
                  >
                    <td className="px-4 py-3 font-semibold text-ink">{inv.invoice_number}</td>
                    <td className="px-4 py-3 text-muted">{inv.client_name ?? '—'}</td>
                    <td className="px-4 py-3 text-muted">{inv.invoice_date}</td>
                    <td className="px-4 py-3 text-muted">{inv.due_date}</td>
                    <td className="px-4 py-3 text-right font-semibold text-ink">{formatINR(inv.total)}</td>
                    <td className="px-4 py-3 text-right text-muted">{formatINR(inv.paid_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {creating && <CreateInvoiceModal onClose={() => setCreating(false)} />}
      {selectedId !== null && (
        <InvoiceDetailModal id={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

interface LineInput {
  description: string;
  quantity: string;
  rate: string;
}

function CreateInvoiceModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [clientId, setClientId] = useState<number | ''>('');
  const [projectId, setProjectId] = useState<number | ''>('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [taxPercent, setTaxPercent] = useState('18');
  const [lines, setLines] = useState<LineInput[]>([{ description: '', quantity: '1', rate: '' }]);

  const clients = useQuery({ queryKey: ['clients-options'], queryFn: () => getClients({ page_size: 100 }) });
  const projects = useQuery({ queryKey: ['projects-options'], queryFn: () => getProjects({ page_size: 100 }) });

  const subtotal = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.rate) || 0),
    0,
  );
  const tax = subtotal * ((Number(taxPercent) || 0) / 100);
  const total = subtotal + tax;

  const create = useMutation({
    mutationFn: (payload: InvoiceCreateInput) => createInvoice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
      toast('Invoice created', 'success');
      onClose();
    },
    onError: (err) => {
      toast(errDetail(err) ?? 'Failed to create invoice', 'error');
    },
  });

  function updateLine(idx: number, patch: Partial<LineInput>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const items: InvoiceItemInput[] = lines
      .filter((l) => l.description.trim() !== '')
      .map((l) => ({
        description: l.description,
        quantity: Number(l.quantity) || 0,
        rate: Number(l.rate) || 0,
      }));
    if (items.length === 0) return;
    create.mutate({
      client_id: Number(clientId),
      project_id: projectId === '' ? null : Number(projectId),
      invoice_date: invoiceDate,
      due_date: dueDate,
      tax_percent: Number(taxPercent) || 0,
      items,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">New Invoice</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className={modalLabelClass}>
              Client *
              <select
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value === '' ? '' : Number(e.target.value))}
                className={`${selectClass} mt-1`}
              >
                <option value="">Select client</option>
                {(clients.data?.items ?? []).map((c: ClientListItem) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={modalLabelClass}>
              Project (optional)
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value === '' ? '' : Number(e.target.value))}
                className={`${selectClass} mt-1`}
              >
                <option value="">No project</option>
                {(projects.data?.items ?? []).map((p: ProjectListItem) => (
                  <option key={p.id} value={p.id}>
                    {p.project_code}
                  </option>
                ))}
              </select>
            </label>
            <label className={modalLabelClass}>
              Invoice date
              <input
                required
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Due date
              <input
                required
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Line items</p>
              <button
                type="button"
                onClick={() => setLines((prev) => [...prev, { description: '', quantity: '1', rate: '' }])}
                className="text-xs font-medium text-navy hover:underline"
              >
                + Add item
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {lines.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    value={line.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    placeholder="Description"
                    className={`${inputClass} flex-1`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, { quantity: e.target.value })}
                    placeholder="Qty"
                    className={`${inputClass} w-20`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={line.rate}
                    onChange={(e) => updateLine(idx, { rate: e.target.value })}
                    placeholder="Rate"
                    className={`${inputClass} w-28`}
                  />
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    disabled={lines.length === 1}
                    className="rounded-lg p-2 text-muted transition hover:bg-dangerSoft hover:text-danger disabled:opacity-30"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 rounded-lg bg-surfaceWarm px-4 py-3 text-sm">
            <span className="text-muted">Tax %</span>
            <input
              type="number"
              min="0"
              max="100"
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value)}
              className={`${inputClass} w-20`}
            />
            <div className="flex-1" />
            <div className="space-y-1 text-right">
              <p className="text-muted">Subtotal: <b className="text-ink">{formatINR(subtotal)}</b></p>
              <p className="text-muted">Tax: <b className="text-ink">{formatINR(tax)}</b></p>
              <p className="text-base font-bold text-ink">Total: {formatINR(total)}</p>
            </div>
          </div>

          {errDetail(create.error) && (
            <div className="rounded-lg bg-dangerSoft px-3 py-2 text-sm text-danger">
              {errDetail(create.error)}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={create.isPending || Number(clientId) === 0}
              className={primaryBtnClass}
            >
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InvoiceDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [payment, setPayment] = useState(false);

  const invoice = useQuery({ queryKey: ['invoice', id], queryFn: () => getInvoice(id) });

  const send = useMutation({
    mutationFn: () => sendInvoice(id),
    onSuccess: invalidate,
  });
  const pay = useMutation({
    mutationFn: (payload: { amount: number; payment_date: string; method: PaymentMethod }) =>
      recordInvoicePayment(id, payload),
    onSuccess: () => {
      invalidate();
      setPayment(false);
    },
  });
  const pdf = useMutation({ mutationFn: () => downloadInvoicePdf(id) });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['invoice', id] });
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
    queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
  }

  if (invoice.isPending) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
        <Skeleton className="h-80 w-full max-w-2xl rounded-xl" />
      </div>
    );
  }

  const inv = invoice.data!;
  const meta = invoiceStatusMeta(inv.status);
  const outstanding = Number(inv.total) - Number(inv.paid_amount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-ink">{inv.invoice_number}</h2>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-muted">
              {inv.client_name ?? 'Client'} {inv.project_code ? `· ${inv.project_code}` : ''}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-surfaceWarm p-4 text-sm">
          <div>
            <p className="text-xs text-muted">Issued</p>
            <p className="font-semibold text-ink">{inv.invoice_date}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Due</p>
            <p className="font-semibold text-ink">{inv.due_date}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Last payment</p>
            <p className="font-semibold text-ink">{inv.payment_date ? `${inv.payment_date} (${paymentMethodLabel(inv.payment_method)})` : '—'}</p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surfaceWarm text-xs uppercase tracking-wide text-muted">
                <th className="px-4 py-2 font-semibold">Item</th>
                <th className="px-4 py-2 font-semibold text-right">Qty</th>
                <th className="px-4 py-2 font-semibold text-right">Rate</th>
                <th className="px-4 py-2 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-2 text-ink">{item.description}</td>
                  <td className="px-4 py-2 text-right text-muted">{item.quantity}</td>
                  <td className="px-4 py-2 text-right text-muted">{formatINR(item.rate)}</td>
                  <td className="px-4 py-2 text-right font-medium text-ink">{formatINR(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-1 px-4 py-3 text-right text-sm">
            <p className="text-muted">Subtotal: <b className="text-ink">{formatINR(inv.subtotal)}</b></p>
            <p className="text-muted">
              Tax ({inv.tax_percent}%): <b className="text-ink">{formatINR(inv.tax_amount)}</b>
            </p>
            <p className="text-base font-bold text-ink">Total: {formatINR(inv.total)}</p>
            <p className="text-muted">Paid: <b className="text-success">{formatINR(inv.paid_amount)}</b></p>
            <p className="text-muted">
              Outstanding: <b className={outstanding > 0 ? 'text-warning' : 'text-success'}>{formatINR(outstanding)}</b>
            </p>
          </div>
        </div>

        {inv.notes && (
          <p className="mt-3 rounded-lg bg-surfaceWarm px-4 py-2 text-sm text-muted">{inv.notes}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {inv.status === 'draft' && (
            <ActionButton
              onClick={() => send.mutate()}
              pending={send.isPending}
              icon={<Send className="h-4 w-4" />}
              label="Mark as sent"
            />
          )}
          {outstanding > 0 && inv.status !== 'cancelled' && (
            <ActionButton
              onClick={() => setPayment(true)}
              pending={pay.isPending}
              icon={<Wallet className="h-4 w-4" />}
              label="Record payment"
            />
          )}
          <ActionButton
            onClick={() => pdf.mutate()}
            pending={pdf.isPending}
            icon={<Download className="h-4 w-4" />}
            label="Download PDF"
            outline
          />
        </div>

        {errDetail(send.error) && (
          <div className="mt-3 rounded-lg bg-dangerSoft px-3 py-2 text-sm text-danger">
            {errDetail(send.error)}
          </div>
        )}

        {payment && (
          <PaymentForm
            outstanding={outstanding}
            pending={pay.isPending}
            error={pay.error}
            onSubmit={(amount, date, method) => pay.mutate({ amount, payment_date: date, method })}
            onClose={() => setPayment(false)}
          />
        )}
      </div>
    </div>
  );
}

function ActionButton({
  onClick,
  pending,
  icon,
  label,
  outline,
}: {
  onClick: () => void;
  pending: boolean;
  icon: React.ReactNode;
  label: string;
  outline?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={pending}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
        outline
          ? 'border border-border bg-surface text-muted hover:bg-surfaceWarm'
          : 'bg-orange text-white hover:bg-orangeDark'
      }`}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

function PaymentForm({
  outstanding,
  pending,
  error,
  onSubmit,
  onClose,
}: {
  outstanding: number;
  pending: boolean;
  error: unknown;
  onSubmit: (amount: number, date: string, method: PaymentMethod) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(String(outstanding));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(Number(amount), date, method);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-sm rounded-xl bg-surface p-6 shadow-overlay">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-ink">Record payment</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className={modalLabelClass}>
            Amount (outstanding: {formatINR(outstanding)})
            <input
              required
              type="number"
              min="0.01"
              step="any"
              max={outstanding}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={modalLabelClass}>
              Date
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className={modalLabelClass}>
              Method
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={`${selectClass} mt-1`}
              >
                {PAYMENT_METHOD_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {paymentMethodLabel(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {errDetail(error) && (
            <div className="rounded-lg bg-dangerSoft px-3 py-2 text-sm text-danger">
              {errDetail(error)}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtnClass}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
