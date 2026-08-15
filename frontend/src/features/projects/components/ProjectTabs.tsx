import { KanbanSquare, LayoutGrid } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const TABS = [
  { to: '/projects', label: 'All Projects', icon: LayoutGrid },
  { to: '/projects/board', label: 'Kanban Board', icon: KanbanSquare },
];

export function ProjectTabs() {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/projects'}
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
