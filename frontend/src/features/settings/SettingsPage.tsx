import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, Settings as SettingsIcon, Globe } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { getSettings, upsertSettings } from '../../api/settings';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/Toast';
import { useAuthStore } from '../../store/authStore';
import { canAccess } from '../../lib/constants';
import type { Setting } from '../../lib/types';
import { HolidaysTab } from './HolidaysTab';
import { SecurityTab } from './SecurityTab';
import { UsersTab } from './UsersTab';
import RateLimitDashboard from './RateLimitDashboard';

type TabKey = 'company' | 'attendance' | 'leave' | 'holidays' | 'users' | 'security' | 'language' | 'api-monitor';

const BASE_TABS: { key: TabKey; label: string }[] = [
  { key: 'company', label: 'Company' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'leave', label: 'Leave Policy' },
  { key: 'holidays', label: 'Holidays' },
  { key: 'users', label: 'Users' },
  { key: 'security', label: 'Security' },
  { key: 'language', label: 'Language' },
];

const inputClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:opacity-50';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';

export default function SettingsPage() {
  const [tab, setTab] = useState<TabKey>('company');
  const user = useAuthStore((s) => s.user);
  const isAdmin = !!user && canAccess(user.role, 'admin');

  const tabs = isAdmin
    ? [...BASE_TABS, { key: 'api-monitor' as TabKey, label: 'API Monitor' }]
    : BASE_TABS;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Settings & Admin</h1>
        <p className="mt-1 text-sm text-muted">
          Company profile, attendance & leave policy, holidays and user accounts.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'bg-orange text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'company' && <CompanyTab />}
      {tab === 'attendance' && <AttendanceTab />}
      {tab === 'leave' && <LeaveTab />}
      {tab === 'holidays' && <HolidaysTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'language' && <LanguageTab />}
      {tab === 'api-monitor' && isAdmin && <RateLimitDashboard />}
    </div>
  );
}

function SettingsForm({
  title,
  subtitle,
  icon,
  children,
  saving,
  onSave,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/10 text-navy">
          {icon}
        </div>
        <div>
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5 space-y-4">{children}</div>
      <div className="mt-5 flex justify-end border-t border-border pt-4">
        <button onClick={onSave} disabled={saving} className={primaryBtnClass}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save changes
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <label className={modalLabelClass}>
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function useSettingsGroup(group: string) {
  return useQuery({
    queryKey: ['settings', group],
    queryFn: () => getSettings(group),
  });
}

function CompanyTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const settings = useSettingsGroup('company');

  const [form, setForm] = useState<Record<string, string>>({});
  const initialized = useFormSync(settings.data, 'company', 'profile', form, setForm);

  const save = useMutation({
    mutationFn: () => upsertSettings([{ group: 'company', key: 'profile', value: form }]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'company'] });
      toast('Company profile saved', 'success');
    },
    onError: () => toast('Failed to save company profile', 'error'),
  });

  if (!initialized) return <FormSkeleton />;

  const fields: { key: string; label: string }[] = [
    { key: 'name', label: 'Company name' },
    { key: 'tagline', label: 'Tagline' },
    { key: 'address', label: 'Address' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'gstin', label: 'GSTIN' },
    { key: 'website', label: 'Website' },
  ];

  return (
    <SettingsForm
      title="Company profile"
      subtitle="Details shown on invoices and PDF reports."
      icon={<SettingsIcon className="h-5 w-5" />}
      saving={save.isPending}
      onSave={() => save.mutate()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <Field key={f.key} label={f.label}>
            <input
              value={form[f.key] ?? ''}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className={inputClass}
            />
          </Field>
        ))}
      </div>
    </SettingsForm>
  );
}

function AttendanceTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const settings = useSettingsGroup('attendance');

  const [form, setForm] = useState<{ start: string; end: string; break_minutes: string; min_hours: string }>({
    start: '09:00',
    end: '18:00',
    break_minutes: '60',
    min_hours: '8',
  });
  const [late, setLate] = useState<Record<string, string | number | boolean>>({});
  const initialized = useSettingsLoaded(
    settings.data,
    (list) => {
      const wh = list.find((s: Setting) => s.key === 'working_hours')?.value as Record<string, string | number> | undefined;
      if (wh) {
        setForm({
          start: String(wh.start ?? '09:00'),
          end: String(wh.end ?? '18:00'),
          break_minutes: String(wh.break_minutes ?? 60),
          min_hours: String(wh.min_hours ?? 8),
        });
      }
      const lp = list.find((s: Setting) => s.key === 'late_policy')?.value as Record<string, string | number | boolean> | undefined;
      if (lp) setLate({ ...lp });
    },
  );

  const save = useMutation({
    mutationFn: () =>
      upsertSettings([
        {
          group: 'attendance',
          key: 'working_hours',
          value: { start: form.start, end: form.end, break_minutes: Number(form.break_minutes), min_hours: Number(form.min_hours) },
        },
        { group: 'attendance', key: 'late_policy', value: late },
      ]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'attendance'] });
      toast('Attendance settings saved', 'success');
    },
    onError: () => toast('Failed to save attendance settings', 'error'),
  });

  if (!initialized) return <FormSkeleton />;

  return (
    <SettingsForm
      title="Attendance policy"
      subtitle="Working hours, grace period and late thresholds."
      icon={<SettingsIcon className="h-5 w-5" />}
      saving={save.isPending}
      onSave={() => save.mutate()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Work start">
          <input
            type="time"
            value={form.start}
            onChange={(e) => setForm((p) => ({ ...p, start: e.target.value }))}
            className={inputClass}
          />
        </Field>
        <Field label="Work end">
          <input
            type="time"
            value={form.end}
            onChange={(e) => setForm((p) => ({ ...p, end: e.target.value }))}
            className={inputClass}
          />
        </Field>
        <Field label="Break (minutes)">
          <input
            type="number"
            value={form.break_minutes}
            onChange={(e) => setForm((p) => ({ ...p, break_minutes: e.target.value }))}
            className={inputClass}
          />
        </Field>
        <Field label="Minimum hours / day">
          <input
            type="number"
            step="0.5"
            value={form.min_hours}
            onChange={(e) => setForm((p) => ({ ...p, min_hours: e.target.value }))}
            className={inputClass}
          />
        </Field>
        <Field label="Grace minutes">
          <input
            type="number"
            value={String(late.grace_minutes ?? '')}
            onChange={(e) => setLate((p) => ({ ...p, grace_minutes: Number(e.target.value) }))}
            className={inputClass}
          />
        </Field>
        <Field label="Late threshold">
          <input
            type="time"
            value={String(late.late_threshold ?? '09:15')}
            onChange={(e) => setLate((p) => ({ ...p, late_threshold: e.target.value }))}
            className={inputClass}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={Boolean(late.three_late_equals_one_leave)}
          onChange={(e) => setLate((p) => ({ ...p, three_late_equals_one_leave: e.target.checked }))}
          className="rounded border-border"
        />
        Three late marks equal one leave
      </label>
    </SettingsForm>
  );
}

const LEAVE_TYPE_FIELDS: { key: string; label: string }[] = [
  { key: 'casual', label: 'Casual leave' },
  { key: 'sick', label: 'Sick leave' },
  { key: 'earned', label: 'Earned leave' },
  { key: 'compensatory', label: 'Compensatory off' },
  { key: 'maternity', label: 'Maternity' },
  { key: 'paternity', label: 'Paternity' },
  { key: 'work_from_home', label: 'Work from home' },
  { key: 'unpaid', label: 'Unpaid' },
];

function LeaveTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const settings = useSettingsGroup('leave');
  const [form, setForm] = useState<Record<string, string>>({});
  const [carryForward, setCarryForward] = useState('5');
  const initialized = useSettingsLoaded(
    settings.data,
    (list) => {
      const policy = list.find((s: Setting) => s.key === 'policy')?.value as Record<string, number> | undefined;
      if (policy) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(policy)) {
          next[k] = String(v);
        }
        setForm(next);
        setCarryForward(String(policy.carry_forward ?? 5));
      }
    },
  );

  const save = useMutation({
    mutationFn: () => {
      const policy: Record<string, number> = { carry_forward: Number(carryForward) };
      for (const f of LEAVE_TYPE_FIELDS) {
        policy[f.key] = Number(form[f.key] ?? 0);
      }
      return upsertSettings([{ group: 'leave', key: 'policy', value: policy }]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'leave'] });
      toast('Leave policy saved', 'success');
    },
    onError: () => toast('Failed to save leave policy', 'error'),
  });

  if (!initialized) return <FormSkeleton />;

  return (
    <SettingsForm
      title="Leave policy"
      subtitle="Annual entitlement per leave type (in days)."
      icon={<SettingsIcon className="h-5 w-5" />}
      saving={save.isPending}
      onSave={() => save.mutate()}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {LEAVE_TYPE_FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <input
              type="number"
              value={form[f.key] ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
              className={inputClass}
            />
          </Field>
        ))}
        <Field label="Carry forward (days)">
          <input
            type="number"
            value={carryForward}
            onChange={(e) => setCarryForward(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
    </SettingsForm>
  );
}

function LanguageTab() {
  const { t } = useTranslation();
  const currentLang = i18n.language?.startsWith('hi') ? 'hi' : 'en';

  function changeLang(lang: string) {
    i18n.changeLanguage(lang);
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy/10 text-navy">
          <Globe className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink">{t('settings.language')}</h2>
          <p className="text-sm text-muted">{t('settings.languageDescription')}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-3">
        {[
          { value: 'en', label: t('language.en') },
          { value: 'hi', label: t('language.hi') },
        ].map((opt) => (
          <label
            key={opt.value}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition ${
              currentLang === opt.value
                ? 'border-orange bg-orange/5 text-ink'
                : 'border-border text-graphite hover:border-orange/30'
            }`}
          >
            <input
              type="radio"
              name="language"
              value={opt.value}
              checked={currentLang === opt.value}
              onChange={() => changeLang(opt.value)}
              className="accent-orange"
            />
            <span className="text-sm font-medium">{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function useFormSync(
  settingsData: Setting[] | undefined,
  group: string,
  key: string,
  form: Record<string, string>,
  setForm: (v: Record<string, string>) => void,
): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done || !settingsData) return;
    const entry = settingsData.find((s) => s.group === group && s.key === key);
    if (entry) {
      const value = (entry.value ?? {}) as Record<string, string>;
      if (Object.keys(form).length === 0) {
        setForm({ ...value });
      }
    }
    setDone(true);
  }, [done, settingsData, group, key, form, setForm]);
  return done;
}

function useSettingsLoaded(
  settingsData: Setting[] | undefined,
  apply: (list: Setting[]) => void,
): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done || !settingsData) return;
    apply(settingsData);
    setDone(true);
  }, [done, settingsData, apply]);
  return done;
}

function FormSkeleton() {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-card">
      <Skeleton className="h-6 w-1/3 rounded" />
      <Skeleton className="h-24 w-full rounded" />
      <Skeleton className="h-24 w-full rounded" />
    </div>
  );
}
