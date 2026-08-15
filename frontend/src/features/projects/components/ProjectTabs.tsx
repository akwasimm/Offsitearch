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
              `inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isActive
                  ? 'border-navy bg-navy text-white'
                  : 'border-border bg-surface text-muted hover:bg-surfaceWarm hover:text-ink'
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
