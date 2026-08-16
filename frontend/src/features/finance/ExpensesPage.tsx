import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, Loader2, Plus, Receipt, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getProjects } from '../../api/projects';
import {
  approveExpense,
  createExpense,
  downloadExpenseReceipt,
  getExpenses,
  uploadExpenseReceipt,
} from '../../api/finance';
import {
  expenseCategoryLabel,
  expenseStatusMeta,
  EXPENSE_CATEGORY_OPTIONS,
  formatINR,
} from '../../lib/constants';
import type { Expense, ExpenseCategory, ProjectListItem } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { FinanceTabs } from './components/FinanceTabs';

function errDetail(err: unknown): string | null {
  return (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? null;
}

const STATUS_TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function ExpensesPage() {
  const user = useAuthStore((s) => s.user);
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);

  const expenses = useQuery({
    queryKey: ['expenses', status],
    queryFn: () => getExpenses(status ? { status } : {}),
  });

  const totals = useMemo(() => {
    let total = 0;
    let approved = 0;
    for (const e of expenses.data ?? []) {
      total += Number(e.amount);
      if (e.status === 'approved') approved += Number(e.amount);
    }
    return { total, approved };
  }, [expenses.data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Expenses</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Record project costs and route them through approval.
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add Expense
        </button>
      </div>
      <FinanceTabs role={user?.role} />

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-gray-200 bg-card p-5">
          <p className="text-sm text-text-secondary">Total recorded</p>
          <p className="mt-1 text-2xl font-bold text-text">{formatINR(totals.total)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-card p-5">
          <p className="text-sm text-text-secondary">Approved</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{formatINR(totals.approved)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-gray-200 bg-card p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatus(tab.key)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              status === tab.key ? 'bg-primary text-white' : 'text-text-secondary hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {expenses.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
        </div>
      ) : (expenses.data ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-card py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-text">No expenses found</h3>
          <p className="mt-1 text-sm text-text-secondary">Add your first expense record.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Project</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(expenses.data ?? []).map((exp) => {
                const meta = expenseStatusMeta(exp.status);
                return (
                  <tr key={exp.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 text-text-secondary">{exp.expense_date ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {expenseCategoryLabel(exp.category as ExpenseCategory)}
                      </span>
                    </td>
                    <td className="max-w-56 truncate px-4 py-3 text-text">{exp.description ?? '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">{exp.project_code ?? '—'}</td>
                    <td className="px-4 py-3 text-right font-semibold text-text">{formatINR(exp.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ExpenseRowActions expense={exp} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {creating && <CreateExpenseModal onClose={() => setCreating(false)} />}
    </div>
  );
}

function ExpenseRowActions({ expense }: { expense: Expense }) {
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (approve: boolean) => approveExpense(expense.id, approve),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  });
  const download = useMutation({ mutationFn: () => downloadExpenseReceipt(expense.id) });

  if (expense.status === 'pending') {
    return (
      <div className="flex items-center justify-end gap-1">
        <button
          onClick={() => decide.mutate(true)}
          disabled={decide.isPending}
          title="Approve"
          className="rounded-lg p-1.5 text-emerald-600 transition hover:bg-emerald-50"
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          onClick={() => decide.mutate(false)}
          disabled={decide.isPending}
          title="Reject"
          className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end">
      <button
        onClick={() => download.mutate()}
        title="Receipt"
        className="rounded-lg p-1.5 text-text-secondary transition hover:bg-gray-100"
      >
        <Download className="h-4 w-4" />
      </button>
    </div>
  );
}

function CreateExpenseModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<ExpenseCategory>('travel');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState<number | ''>('');
  const [paidBy, setPaidBy] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const projects = useQuery({ queryKey: ['projects-options'], queryFn: () => getProjects({ page_size: 100 }) });

  const create = useMutation({
    mutationFn: () =>
      createExpense({
        category,
        amount: Number(amount),
        description: description || undefined,
        expense_date: date,
        project_id: projectId === '' ? null : Number(projectId),
        paid_by: paidBy || undefined,
      }),
    onSuccess: async (expense) => {
      if (file) {
        try {
          await uploadExpenseReceipt(expense.id, file);
        } catch {
          /* receipt is optional */
        }
      }
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
      onClose();
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-card p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-text">Add Expense</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-text-secondary hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-text-secondary">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                {EXPENSE_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {expenseCategoryLabel(c)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-text-secondary">
              Amount (INR)
              <input
                required
                type="number"
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </label>
            <label className="text-xs text-text-secondary">
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </label>
            <label className="text-xs text-text-secondary">
              Project (optional)
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value === '' ? '' : Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="">No project</option>
                {(projects.data?.items ?? []).map((p: ProjectListItem) => (
                  <option key={p.id} value={p.id}>
                    {p.project_code}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-xs text-text-secondary">
            Description
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-xs text-text-secondary">
            Paid by
            <input
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              placeholder="Person / company"
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </label>
          <label className="block text-xs text-text-secondary">
            Receipt (optional)
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-text hover:file:bg-gray-200"
            />
          </label>

          {errDetail(create.error) && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errDetail(create.error)}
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
              disabled={create.isPending || !amount}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary/90 disabled:opacity-50"
            >
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
