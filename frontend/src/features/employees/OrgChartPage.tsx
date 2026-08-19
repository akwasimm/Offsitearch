import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Network, Pencil, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrgChart, updateEmployee } from '../../api/employees';
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/constants';
import type { OrgChartNode, UserRole } from '../../lib/types';
import { useAuthStore } from '../../store/authStore';
import { EmployeeTabs } from './components/EmployeeTabs';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useTranslation } from 'react-i18next';

const smallBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/40';
const modalFieldClass =
  'h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-ink transition focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/30';
const modalLabelClass = 'mb-1 block text-xs font-medium text-muted';
const primaryBtnClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange px-4 text-sm font-medium text-white transition hover:bg-orangeDark focus:outline-none focus-visible:ring-2 focus-visible:ring-orange/50 disabled:cursor-not-allowed disabled:opacity-60';
const secondaryBtnClass =
  'inline-flex h-10 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink transition hover:bg-surfaceWarm focus:outline-none focus-visible:ring-2 focus-visible:ring-navy/30';

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const TIER_STYLES: Record<string, { border: string; bg: string; dot: string; labelBg: string; labelText: string }> = {
  super_admin: {
    border: 'border-danger/40',
    bg: 'bg-danger/5',
    dot: 'bg-danger',
    labelBg: 'bg-danger/10',
    labelText: 'text-danger',
  },
  admin: {
    border: 'border-orange/40',
    bg: 'bg-orange/5',
    dot: 'bg-orange',
    labelBg: 'bg-orange/10',
    labelText: 'text-orange',
  },
  project_lead: {
    border: 'border-navy/40',
    bg: 'bg-navy/5',
    dot: 'bg-navy',
    labelBg: 'bg-navy/10',
    labelText: 'text-navy',
  },
  employee: {
    border: 'border-graphite/30',
    bg: 'bg-graphite/5',
    dot: 'bg-graphite',
    labelBg: 'bg-graphite/10',
    labelText: 'text-graphite',
  },
  intern: {
    border: 'border-success/40',
    bg: 'bg-success/5',
    dot: 'bg-success',
    labelBg: 'bg-success/10',
    labelText: 'text-success',
  },
};

interface FlatPerson {
  user_id: number;
  name: string;
  designation: string | null;
  role: UserRole;
}

interface TierGroup {
  role: UserRole;
  label: string;
  people: FlatPerson[];
}

function flattenTree(nodes: OrgChartNode[]): FlatPerson[] {
  const result: FlatPerson[] = [];
  const seen = new Set<number>();
  function walk(list: OrgChartNode[]) {
    for (const node of list) {
      if (!seen.has(node.user_id)) {
        seen.add(node.user_id);
        result.push({
          user_id: node.user_id,
          name: node.name,
          designation: node.designation,
          role: node.role as UserRole,
        });
      }
      if (node.children.length > 0) walk(node.children);
    }
  }
  walk(nodes);
  return result;
}

function PersonCard({
  person,
  isAdmin,
  onPromote,
}: {
  person: FlatPerson;
  isAdmin: boolean;
  onPromote: (person: FlatPerson) => void;
}) {
  const tier = TIER_STYLES[person.role] ?? TIER_STYLES.employee;
  return (
    <div className="group relative">
      <Link
        to={`/employees/${person.user_id}`}
        className={`flex flex-col items-center rounded-lg border ${tier.border} ${tier.bg} px-4 py-3 text-center shadow-card transition hover:shadow-overlay`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-xs font-semibold text-navy shadow-sm">
          {initials(person.name)}
        </span>
        <p className="mt-2 truncate text-sm font-medium text-ink max-w-[8rem] hover:underline">{person.name}</p>
        {person.designation && (
          <p className="truncate text-xs text-muted max-w-[8rem]">{person.designation}</p>
        )}
      </Link>
      {isAdmin && (
        <button
          onClick={() => onPromote(person)}
          className="absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-card opacity-0 transition group-hover:opacity-100 hover:text-ink"
          title="Edit role / designation"
        >
          <Pencil className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function TierRow({
  tier,
  isAdmin,
  onPromote,
  isLast,
}: {
  tier: TierGroup;
  isAdmin: boolean;
  onPromote: (person: FlatPerson) => void;
  isLast: boolean;
}) {
  const style = TIER_STYLES[tier.role] ?? TIER_STYLES.employee;
  return (
    <div className="flex flex-col items-center">
      {!isLast && <div className="h-8 w-px bg-border" />}
      <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-6 py-5 shadow-card">
        <div className="mb-4 flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${style.dot}`} />
          <span className={`text-xs font-semibold uppercase tracking-wider ${style.labelText}`}>
            {tier.label}
          </span>
          <span className={`rounded-full ${style.labelBg} px-2 py-0.5 text-[11px] font-medium ${style.labelText}`}>
            {tier.people.length}
          </span>
        </div>
        <div className="flex flex-wrap justify-center gap-4">
          {tier.people.map((person) => (
            <PersonCard key={person.user_id} person={person} isAdmin={isAdmin} onPromote={onPromote} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function OrgChartPage() {
  const { t } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [promoting, setPromoting] = useState<FlatPerson | null>(null);

  const isAdmin = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';

  const chart = useQuery({ queryKey: ['employees', 'org-chart'], queryFn: getOrgChart });

  const tiers = useMemo(() => {
    if (!chart.data || chart.data.length === 0) return [];
    const people = flattenTree(chart.data);
    const grouped = new Map<UserRole, FlatPerson[]>();
    for (const p of people) {
      if (!grouped.has(p.role)) grouped.set(p.role, []);
      grouped.get(p.role)!.push(p);
    }
    return ROLE_ORDER
      .filter((role) => grouped.has(role) && grouped.get(role)!.length > 0)
      .map((role) => ({
        role,
        label: ROLE_LABELS[role],
        people: grouped.get(role)!.sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [chart.data]);

  const promoteMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: number; payload: { role?: UserRole; designation?: string } }) =>
      updateEmployee(userId, payload),
    onSuccess: () => {
      setPromoting(null);
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{t('employees.title')}</h1>
           <p className="mt-1 text-sm text-muted">{t('employees.orgChartSubtitle')}</p>
        </div>
        <EmployeeTabs role={currentUser?.role} />
      </header>

      <section className="overflow-x-auto rounded-lg border border-border bg-paper/40 shadow-card">
        {chart.isPending ? (
          <div className="flex flex-col items-center gap-6 py-16">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-4">
                <Skeleton className="h-5 w-24 rounded-full" />
                <div className="flex gap-4">
                  {Array.from({ length: Math.min(i + 1, 4) }).map((_, j) => (
                    <Skeleton key={j} className="h-28 w-36 rounded-lg" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : chart.isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <AlertCircle className="h-6 w-6 text-danger" />
             <p className="text-sm font-medium text-ink">{t('employees.couldntLoadOrgChart')}</p>
            <button onClick={() => chart.refetch()} className={smallBtnClass}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : tiers.length === 0 ? (
          <EmptyState
            icon={Network}
            title={t('employees.noEmployeesYet')}
            text={t('employees.addEmployeesSeeHierarchy')}
          />
        ) : (
          <div className="flex flex-col items-center gap-0 p-8">
            {tiers.map((tier, i) => (
              <TierRow
                key={tier.role}
                tier={tier}
                isAdmin={isAdmin}
                onPromote={setPromoting}
                isLast={i === tiers.length - 1}
              />
            ))}
          </div>
        )}
      </section>

      {promoting && (
        <PromoteModal
          person={promoting}
          pending={promoteMutation.isPending}
          error={promoteMutation.error as { response?: { data?: { detail?: string } } } | null}
          onClose={() => {
            setPromoting(null);
            promoteMutation.reset();
          }}
          onSubmit={(payload) => promoteMutation.mutate({ userId: promoting.user_id, payload })}
        />
      )}
    </div>
  );
}

function PromoteModal({
  person,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  person: FlatPerson;
  pending: boolean;
  error: { response?: { data?: { detail?: string } } } | null;
  onClose: () => void;
  onSubmit: (payload: { role?: UserRole; designation?: string }) => void;
}) {
  const [role, setRole] = useState<UserRole>(person.role);
  const [designation, setDesignation] = useState(person.designation ?? '');
  const { t } = useTranslation();

  const promotableRoles = ROLE_ORDER.filter((r) => r !== 'super_admin');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: { role?: UserRole; designation?: string } = {};
    if (role !== person.role) payload.role = role;
    if (designation !== (person.designation ?? '')) payload.designation = designation || undefined;
    if (Object.keys(payload).length === 0) return;
    onSubmit(payload);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navyDark/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-overlay">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy/5 text-sm font-semibold text-navy">
            {initials(person.name)}
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">{person.name}</h2>
             <p className="text-sm text-muted">{t('employees.updateRoleDesignation')}</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block">
            <span className={modalLabelClass}>Role</span>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className={modalFieldClass}>
              {promotableRoles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={modalLabelClass}>Designation</span>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Senior Architect"
              className={modalFieldClass}
            />
          </label>
          {error?.response?.data?.detail && (
            <div className="rounded-md border border-danger/30 bg-dangerSoft px-3 py-2.5 text-sm text-danger">
              {error.response.data.detail}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtnClass}>
              {pending ? t('common.loading') : t('common.update')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
