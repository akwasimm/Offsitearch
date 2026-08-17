import { CalendarDays, ClipboardList, History, UserCheck } from 'lucide-react';
import { lazy, Suspense, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { canAccess } from '../../lib/constants';
import type { UserRole } from '../../lib/types';
import { Skeleton } from '../../components/ui/Skeleton';

const MyAttendancePage = lazy(() => import('./MyAttendancePage'));
const TodayAttendancePage = lazy(() => import('./TodayAttendancePage'));
const AttendanceCalendarPage = lazy(() => import('./AttendanceCalendarPage'));
const BulkAttendancePage = lazy(() => import('./BulkAttendancePage'));

interface Tab {
  key: string;
  label: string;
  icon: typeof History;
  minRole: UserRole;
}

const TABS: Tab[] = [
  { key: 'my', label: 'My Attendance', icon: UserCheck, minRole: 'intern' },
  { key: 'today', label: 'Today', icon: History, minRole: 'project_lead' },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays, minRole: 'project_lead' },
  { key: 'bulk', label: 'Bulk Entry', icon: ClipboardList, minRole: 'admin' },
];

function TabSkeleton() {
  return (
    <div className="space-y-4 p-1">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function AttendancePage() {
  const user = useAuthStore((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const visibleTabs = useMemo(
    () => TABS.filter((tab) => canAccess(user?.role, tab.minRole)),
    [user?.role],
  );

  const activeKey = searchParams.get('tab') || 'my';
  const activeTab = visibleTabs.find((t) => t.key === activeKey) || visibleTabs[0];

  const setTab = (key: string) => {
    setSearchParams({ tab: key }, { replace: true });
  };

  return (
    <div className="space-y-0">
      <nav aria-label="Attendance sections" className="flex flex-wrap items-center gap-1 border-b border-border">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab.key === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setTab(tab.key)}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'border-orange text-ink'
                  : 'border-transparent text-muted hover:border-border hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="pt-4">
        <Suspense fallback={<TabSkeleton />}>
          {activeTab.key === 'my' && <MyAttendancePage />}
          {activeTab.key === 'today' && <TodayAttendancePage />}
          {activeTab.key === 'calendar' && <AttendanceCalendarPage />}
          {activeTab.key === 'bulk' && <BulkAttendancePage />}
        </Suspense>
      </div>
    </div>
  );
}
