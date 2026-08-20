import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { getClients } from '../../../api/clients';
import { createInvoice } from '../../../api/finance';
import { Modal } from '../../../components/Modal';
import { getProjects } from '../../../api/projects';
import { useToast } from '../../../components/Toast';
import { formatINR } from '../../../lib/constants';
import type { ClientListItem, InvoiceCreateInput, InvoiceItemInput, ProjectListItem } from '../../../lib/types';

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

interface LineInput {
  description: string;
  quantity: string;
  rate: string;
}

export default function CreateInvoiceModal({ onClose }: { onClose: () => void }) {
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
    <Modal onClose={onClose} maxWidth="max-w-2xl">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">New Invoice</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-surfaceWarm">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
                  <input
                    value={line.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    placeholder="Description"
                    className={`${inputClass} flex-1`}
                  />
                  <div className="flex items-center gap-2">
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
                  </div>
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
    </Modal>
  );
}
