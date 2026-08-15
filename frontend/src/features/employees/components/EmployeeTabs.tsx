import { Building2, Network, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface Tab {
  to: string;
  label: string;
  icon: typeof Users;
}

const TABS: Tab[] = [
  { to: '/employees', label: 'Directory', icon: Users },
  { to: '/employees/org-chart', label: 'Org Chart', icon: Network },
  { to: '/departments', label: 'Departments', icon: Building2 },
];

export function EmployeeTabs() {
  return (
    <nav aria-label="Employees sections" className="flex flex-wrap items-center gap-1 border-b border-border">
      {TABS.map((tab) => {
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
