import { CalendarPlus, ClipboardCheck, History } from 'lucide-react';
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
  { to: '/leaves/my', label: 'My Leaves', icon: History, minRole: 'employee' },
  { to: '/leaves/apply', label: 'Apply', icon: CalendarPlus, minRole: 'employee' },
  { to: '/leaves/approvals', label: 'Approvals', icon: ClipboardCheck, minRole: 'project_lead' },
];

export function LeaveTabs({ role }: { role: UserRole | undefined }) {
  const visible = TABS.filter((tab) => canAccess(role, tab.minRole));
  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-primary text-white'
                  : 'border border-gray-200 bg-card text-text-secondary hover:bg-gray-50 hover:text-text'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </NavLink>
        );
      })}
    </div>
  );
}
