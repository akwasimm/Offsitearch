import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  CalendarCheck,
  CheckSquare,
  Building2,
  Clock,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Palmtree,
  Settings,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { UserRole } from '../lib/types';
import { canAccess, ROLE_LABELS } from '../lib/constants';
import { useAuthStore } from '../store/authStore';
import { useLogout } from '../hooks/useAuth';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  minRole: UserRole;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, minRole: 'employee' },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck, minRole: 'employee' },
  { to: '/leaves', label: 'Leaves', icon: Palmtree, minRole: 'employee' },
  { to: '/employees', label: 'Employees', icon: Users, minRole: 'admin' },
  { to: '/projects', label: 'Projects', icon: FolderKanban, minRole: 'employee' },
  { to: '/clients', label: 'Clients', icon: UserRound, minRole: 'employee' },
  { to: '/documents', label: 'Documents', icon: FileText, minRole: 'employee' },
  { to: '/finance', label: 'Finance', icon: Wallet, minRole: 'admin' },
  { to: '/vendors', label: 'Vendors', icon: Building2, minRole: 'admin' },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, minRole: 'employee' },
  { to: '/timesheets', label: 'Timesheets', icon: Clock, minRole: 'employee' },
  { to: '/reports', label: 'Reports', icon: BarChart3, minRole: 'admin' },
  { to: '/settings', label: 'Settings', icon: Settings, minRole: 'admin' },
];

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const visible = NAV_ITEMS.filter((item) => canAccess(user?.role, item.minRole));

  function handleLogout() {
    logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) });
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col border-r border-gray-200 bg-primary text-white">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">StudioERP</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visible.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-3 py-3">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white">
              {user ? initials(user.name) : '?'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-white/60">
                {user ? ROLE_LABELS[user.role] : ''}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="ml-60 flex-1">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-card/90 px-8 backdrop-blur">
          <p className="text-sm text-text-secondary">
            Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.name?.split(' ')[0]} 👋
          </p>
          <p className="text-sm text-text-secondary">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </header>

        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
