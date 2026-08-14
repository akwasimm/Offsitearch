import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Banknote,
  CalendarClock,
  FileText,
  Loader2,
  Pencil,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import {
  deactivateEmployee,
  downloadEmployeeDocument,
  getEmployee,
  getEmployeeAttendanceSummary,
  getEmployeeDocuments,
  getEmployeeSalary,
  saveEmployeeSalary,
  updateEmployee,
  uploadEmployeeDocument,
} from '../../api/employees';
import { ROLE_LABELS } from '../../lib/constants';
import type { EmployeeProfile } from '../../lib/types';
import { EmployeeTabs } from './components/EmployeeTabs';

type Section = 'overview' | 'salary' | 'documents';

const DOC_TYPES = ['offer_letter', 'resume', 'id_proof', 'education', 'appraisal', 'other'];

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const userId = Number(id);
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [section, setSection] = useState<Section>('overview');
  const [editing, setEditing] = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const profile = useQuery({
    queryKey: ['employees', userId],
    queryFn: () => getEmployee(userId),
    enabled: Number.isFinite(userId),
  });

  const attendance = useQuery({
    queryKey: ['employees', userId, 'attendance-summary'],
    queryFn: () => getEmployeeAttendanceSummary(userId),
    enabled: Number.isFinite(userId) && isAdmin,
  });

  const salary = useQuery({
    queryKey: ['employees', userId, 'salary'],
    queryFn: () => getEmployeeSalary(userId),
    enabled: Number.isFinite(userId) && isAdmin,
  });

  const documents = useQuery({
    queryKey: ['employees', userId, 'documents'],
    queryFn: () => getEmployeeDocuments(userId),
    enabled: Number.isFinite(userId),
  });

  const deactivateMutation = useMutation({
    mutationFn: deactivateEmployee,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees'] }),
  });

  const p = profile.data;

  if (profile.isPending) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-text-secondary" />
      </div>
    );
  }

  if (!p) {
    return <p className="py-20 text-center text-text-secondary">Employee not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text">{p.name}</h1>
            <p className="text-sm text-text-secondary">
              {p.employee_id ?? '—'} · {p.designation ?? '—'} · {ROLE_LABELS[p.role]}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <button
              onClick={() => setEditing(!editing)}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-card px-3 py-1.5 text-sm font-medium text-text-secondary transition hover:bg-gray-50 hover:text-text"
            >
              <Pencil className="h-4 w-4" />
              {editing ? 'Done' : 'Edit'}
            </button>
          )}
          {isSuperAdmin && (
            <button
              onClick={() => deactivateMutation.mutate(p.id)}
              disabled={deactivateMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-card px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Deactivate
            </button>
          )}
          <EmployeeTabs />
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        {(
          [
            ['overview', 'Overview'],
            ['salary', 'Salary'],
            ['documents', 'Documents'],
          ] as [Section, string][]
        )
          .filter(([key]) => key !== 'salary' || isAdmin)
          .map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSection(key)}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
                section === key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-secondary hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
      </div>

      {section === 'overview' && (
        <Overview
          profile={p}
          editing={editing}
          attendance={attendance.data}
          onSaved={() => {
            setEditing(false);
            queryClient.invalidateQueries({ queryKey: ['employees', userId] });
          }}
        />
      )}
      {section === 'salary' && isAdmin && <SalarySection userId={userId} salary={salary.data} />}
      {section === 'documents' && (
        <DocumentsSection userId={userId} documents={documents.data ?? []} isAdmin={isAdmin} />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg bg-gray-50 px-4 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-text">{value || '—'}</dd>
    </div>
  );
}

function Overview({
  profile,
  editing,
  attendance,
  onSaved,
}: {
  profile: EmployeeProfile;
  editing: boolean;
  attendance: { totals: Record<string, number>; total_hours: string; days_worked: number } | undefined;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    phone: profile.phone ?? '',
    emergency_contact_name: profile.emergency_contact_name ?? '',
    emergency_contact_phone: profile.emergency_contact_phone ?? '',
    address: profile.address ?? '',
    skills: (profile.skills ?? []).join(', '),
  });
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: typeof form) =>
      updateEmployee(profile.id, {
        phone: payload.phone || undefined,
        emergency_contact_name: payload.emergency_contact_name || undefined,
        emergency_contact_phone: payload.emergency_contact_phone || undefined,
        address: payload.address || undefined,
        skills: payload.skills
          ? payload.skills.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees', profile.id] });
      onSaved();
    },
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      setError(err.response?.data?.detail ?? 'Failed to save');
    },
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-text">Professional</h2>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Row label="Department" value={profile.department} />
            <Row label="Designation" value={profile.designation} />
            <Row label="Employment type" value={profile.employment_type} />
            <Row label="Date of joining" value={profile.date_of_joining} />
            <Row label="Reports to" value={profile.reports_to_name} />
            <Row label="Email" value={profile.email} />
          </dl>
        </div>

        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold text-text">Personal & Contact</h2>
          {editing ? (
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                mutation.mutate(form);
              }}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone"
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  value={form.emergency_contact_name}
                  onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
                  placeholder="Emergency contact name"
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  value={form.emergency_contact_phone}
                  onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
                  placeholder="Emergency contact phone"
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  placeholder="Skills (comma separated)"
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
              <textarea
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                rows={2}
                placeholder="Address"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              {error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              )}
              <button
                type="submit"
                disabled={mutation.isPending}
                className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
              >
                {mutation.isPending ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          ) : (
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Row label="Phone" value={profile.phone} />
              <Row label="Date of birth" value={profile.date_of_birth} />
              <Row label="Gender" value={profile.gender} />
              <Row label="Blood group" value={profile.blood_group} />
              <Row label="Emergency contact" value={profile.emergency_contact_name} />
              <Row label="Emergency phone" value={profile.emergency_contact_phone} />
              <Row label="Skills" value={(profile.skills ?? []).join(', ')} />
              <div className="sm:col-span-2">
                <Row label="Address" value={profile.address} />
              </div>
            </dl>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-text">This month</h2>
          </div>
          {!attendance ? (
            <p className="mt-3 text-sm text-text-secondary">No attendance data yet.</p>
          ) : (
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Days worked</span>
                <span className="font-semibold text-text">{attendance.days_worked ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Total hours</span>
                <span className="font-semibold text-text">{attendance.total_hours ?? '0'} h</span>
              </div>
              <div className="my-2 border-t border-gray-100" />
              {Object.entries(attendance.totals ?? {}).map(([key, count]) => (
                <div key={key} className="flex justify-between">
                  <span className="capitalize text-text-secondary">{key.replace('_', ' ')}</span>
                  <span className="font-semibold text-text">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold text-text">Status</h2>
          <p className="mt-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                profile.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${profile.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`}
              />
              {profile.is_active ? 'Active' : 'Inactive'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

function SalarySection({
  userId,
  salary,
}: {
  userId: number;
  salary: { ctc_annual: string; basic: string; hra: string; special_allowance: string; pf_deduction: string; bank_name: string | null; account_number: string | null; ifsc_code: string | null } | undefined;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    ctc_annual: salary?.ctc_annual ?? '',
    basic: salary?.basic ?? '',
    hra: salary?.hra ?? '',
    special_allowance: salary?.special_allowance ?? '',
    pf_deduction: salary?.pf_deduction ?? '',
    bank_name: salary?.bank_name ?? '',
    account_number: salary?.account_number ?? '',
    ifsc_code: salary?.ifsc_code ?? '',
  });
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: typeof form) =>
      saveEmployeeSalary(userId, {
        ctc_annual: payload.ctc_annual || undefined,
        basic: payload.basic || undefined,
        hra: payload.hra || undefined,
        special_allowance: payload.special_allowance || undefined,
        pf_deduction: payload.pf_deduction || undefined,
        bank_name: payload.bank_name || undefined,
        account_number: payload.account_number || undefined,
        ifsc_code: payload.ifsc_code || undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['employees', userId, 'salary'] }),
    onError: (err: { response?: { data?: { detail?: string } } }) => {
      setError(err.response?.data?.detail ?? 'Failed to save salary');
    },
  });

  const fmt = (value: string) => {
    const num = Number(value);
    return Number.isFinite(num) ? num.toLocaleString('en-IN') : value;
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm lg:col-span-2">
        <div className="flex items-center gap-2">
          <Banknote className="h-5 w-5 text-primary" />
          <h2 className="text-base font-semibold text-text">Salary Components</h2>
        </div>
        <form
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            mutation.mutate(form);
          }}
        >
          <input
            value={form.ctc_annual}
            onChange={(e) => setForm({ ...form, ctc_annual: e.target.value })}
            placeholder="Annual CTC"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.basic}
            onChange={(e) => setForm({ ...form, basic: e.target.value })}
            placeholder="Basic / month"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.hra}
            onChange={(e) => setForm({ ...form, hra: e.target.value })}
            placeholder="HRA / month"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.special_allowance}
            onChange={(e) => setForm({ ...form, special_allowance: e.target.value })}
            placeholder="Special allowance"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.pf_deduction}
            onChange={(e) => setForm({ ...form, pf_deduction: e.target.value })}
            placeholder="PF deduction"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.bank_name}
            onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
            placeholder="Bank name"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.account_number}
            onChange={(e) => setForm({ ...form, account_number: e.target.value })}
            placeholder="Account number"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            value={form.ifsc_code}
            onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })}
            placeholder="IFSC code"
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
              {error}
            </div>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
            >
              {mutation.isPending ? 'Saving…' : 'Save salary'}
            </button>
          </div>
        </form>
      </div>
      <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
        <h2 className="text-base font-semibold text-text">Current package</h2>
        <p className="mt-4 text-3xl font-bold text-text">{salary ? fmt(salary.ctc_annual) : '—'}</p>
        <p className="text-sm text-text-secondary">INR / annum</p>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-text-secondary">Basic</dt>
            <dd className="font-medium text-text">{salary ? fmt(salary.basic) : '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-text-secondary">HRA</dt>
            <dd className="font-medium text-text">{salary ? fmt(salary.hra) : '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-text-secondary">Special</dt>
            <dd className="font-medium text-text">
              {salary ? fmt(salary.special_allowance) : '—'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-text-secondary">PF deduction</dt>
            <dd className="font-medium text-text">{salary ? fmt(salary.pf_deduction) : '—'}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function DocumentsSection({
  userId,
  documents,
  isAdmin,
}: {
  userId: number;
  documents: { id: number; doc_type: string; file_name: string; uploaded_at: string }[];
  isAdmin: boolean;
}) {
  const queryClient = useQueryClient();
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [file, setFile] = useState<File | null>(null);

  const upload = useMutation({
    mutationFn: () => uploadEmployeeDocument(userId, file as File, docType),
    onSuccess: () => {
      setFile(null);
      queryClient.invalidateQueries({ queryKey: ['employees', userId, 'documents'] });
    },
  });

  return (
    <div className="space-y-6">
      {isAdmin && (
        <div className="rounded-xl border border-gray-200 bg-card p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-semibold text-text">
            <Upload className="h-5 w-5 text-primary" />
            Upload document
          </h2>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-text-secondary">Type</span>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                {DOC_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-text-secondary">File</span>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
              />
            </label>
            <button
              onClick={() => file && upload.mutate()}
              disabled={!file || upload.isPending}
              className="rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:bg-secondary-dark disabled:opacity-50"
            >
              {upload.isPending ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-text-secondary">
            <tr>
              <th className="px-4 py-3 font-semibold">Document</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Uploaded</th>
              <th className="px-4 py-3 font-semibold">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {documents.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-text-secondary">
                  No documents uploaded yet.
                </td>
              </tr>
            ) : (
              documents.map((doc) => (
                <tr key={doc.id} className="transition hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 font-medium text-text">
                      <FileText className="h-4 w-4 text-text-secondary" />
                      {doc.file_name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{doc.doc_type}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {new Date(doc.uploaded_at).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => downloadEmployeeDocument(userId, doc.id)}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
