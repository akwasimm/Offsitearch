import { CalendarDays, ClipboardList, History, UserCheck } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { UserRole } from '../../../lib/types';
import { canAccess } from '../../../lib/constants';

interface Tab {
  to: string;
  label: string;
  icon: typeof History;
  minRole: UserRole;
}

const TABS: Tab[] = [
  { to: '/attendance/my', label: 'My Attendance', icon: UserCheck, minRole: 'intern' },
  { to: '/attendance/today', label: 'Today', icon: History, minRole: 'project_lead' },
  { to: '/attendance/calendar', label: 'Calendar', icon: CalendarDays, minRole: 'project_lead' },
  { to: '/attendance/bulk', label: 'Bulk Entry', icon: ClipboardList, minRole: 'admin' },
];

export function AttendanceTabs({ role }: { role: UserRole | undefined }) {
  const visible = TABS.filter((tab) => canAccess(role, tab.minRole));
  return (
    <nav aria-label="Attendance sections" className="flex flex-wrap items-center gap-1 border-b border-border">
      {visible.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'border-orange text-ink'
                  : 'border-transparent text-muted hover:border-border hover:text-ink'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
