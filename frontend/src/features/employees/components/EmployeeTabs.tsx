import { Building2, Network, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/employees', label: 'Directory', icon: Users },
  { to: '/employees/org-chart', label: 'Org Chart', icon: Network },
  { to: '/departments', label: 'Departments', icon: Building2 },
];

export function EmployeeTabs() {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map((tab) => {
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
