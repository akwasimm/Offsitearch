import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CheckSquare,
  Building2,
  Bell,
  ChevronDown,
  Clock,
  FileText,
  FolderKanban,
  HardHat,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Palmtree,
  ScrollText,
  Settings,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo, OffsiteMark } from '../components/BrandLogo';
import type { User, UserRole } from '../lib/types';
import { canAccess, ROLE_LABELS } from '../lib/constants';
import { useAuthStore } from '../store/authStore';
import { useLogout } from '../hooks/useAuth';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  minRole: UserRole;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const TOP_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, minRole: 'employee' },
  { to: '/notifications', label: 'Notifications', icon: Bell, minRole: 'employee' },
];

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Studio',
    items: [
      { to: '/projects', label: 'Projects', icon: FolderKanban, minRole: 'employee' },
      { to: '/clients', label: 'Clients', icon: UserRound, minRole: 'employee' },
      { to: '/documents', label: 'Documents', icon: FileText, minRole: 'employee' },
      { to: '/notices', label: 'Notice Board', icon: Megaphone, minRole: 'employee' },
      { to: '/meetings', label: 'Meetings', icon: CalendarDays, minRole: 'employee' },
      { to: '/site-visits', label: 'Site Visits', icon: HardHat, minRole: 'employee' },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/employees', label: 'Employees', icon: Users, minRole: 'admin' },
      { to: '/attendance', label: 'Attendance', icon: CalendarCheck, minRole: 'employee' },
      { to: '/leaves', label: 'Leaves', icon: Palmtree, minRole: 'employee' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/tasks', label: 'Tasks', icon: CheckSquare, minRole: 'employee' },
      { to: '/timesheets', label: 'Timesheets', icon: Clock, minRole: 'employee' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { to: '/finance', label: 'Finance', icon: Wallet, minRole: 'admin' },
      { to: '/vendors', label: 'Vendors', icon: Building2, minRole: 'admin' },
    ],
  },
];

const BOTTOM_NAV: NavItem[] = [
  { to: '/reports', label: 'Reports', icon: BarChart3, minRole: 'admin' },
  { to: '/audit', label: 'Audit Log', icon: ScrollText, minRole: 'admin' },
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

function SidebarContent({
  user,
  openGroups,
  onToggleGroup,
  onNavigate,
  onLogout,
}: {
  user: User | null;
  openGroups: Set<string>;
  onToggleGroup: (label: string) => void;
  onNavigate: () => void;
  onLogout: () => void;
}) {
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const isAdmin = !!user && canAccess(user.role, 'admin');
  const pathname = location.pathname;

  const groupOpen = (group: NavGroup) =>
    group.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)) ||
    openGroups.has(group.label);

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
    }`;

  const closeMenu = () => {
    setProfileOpen(false);
    onNavigate();
  };

  return (
    <>
      <div className="arch-grid-light pointer-events-none absolute inset-0" aria-hidden="true" />
      <OffsiteMark
        className="pointer-events-none absolute -bottom-10 -right-10 h-40 w-40 text-white/[0.03]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center border-b border-white/10 px-5 py-4">
          <BrandLogo tone="light" />
        </div>

        <nav className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          <div className="space-y-0.5">
            {TOP_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={itemClass} onClick={closeMenu}>
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-3 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-orange"
                      />
                    )}
                    <item.icon
                      className={`h-4 w-4 shrink-0 transition ${
                        isActive ? 'text-orange' : 'text-white/50 group-hover:text-white'
                      }`}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((item) => canAccess(user?.role, item.minRole));
            if (items.length === 0) return null;
            const open = groupOpen(group);
            return (
              <div key={group.label}>
                <button
                  onClick={() => onToggleGroup(group.label)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition hover:bg-white/5"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/40">
                    {group.label}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-white/40 transition-transform duration-200 ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="space-y-0.5">
                    {items.map((item) => (
                      <NavLink key={item.to} to={item.to} className={itemClass} onClick={closeMenu}>
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute -left-3 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-orange"
                              />
                            )}
                            <item.icon
                              className={`h-4 w-4 shrink-0 transition ${
                                isActive ? 'text-orange' : 'text-white/50 group-hover:text-white'
                              }`}
                            />
                            {item.label}
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="mt-2 space-y-0.5 border-t border-white/10 pt-2">
            {BOTTOM_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} className={itemClass} onClick={closeMenu}>
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-3 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-orange"
                      />
                    )}
                    <item.icon
                      className={`h-4 w-4 shrink-0 transition ${
                        isActive ? 'text-orange' : 'text-white/50 group-hover:text-white'
                      }`}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="relative border-t border-white/10 px-3 py-3">
          {profileOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 overflow-hidden rounded-md border border-white/10 bg-navyDark shadow-overlay">
              {isAdmin && (
                <NavLink
                  to={`/employees/${user?.id}`}
                  onClick={closeMenu}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <UserRound className="h-4 w-4" />
                  Profile
                </NavLink>
              )}
              {isAdmin && (
                <NavLink
                  to="/settings"
                  onClick={closeMenu}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <Settings className="h-4 w-4" />
                  Account
                </NavLink>
              )}
              <button
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 border-t border-white/10 px-3 py-2.5 text-left text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}

          <button
            onClick={() => setProfileOpen((v) => !v)}
            className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition hover:bg-white/5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange text-xs font-bold text-white">
              {user ? initials(user.name) : '?'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-white/60">{user ? ROLE_LABELS[user.role] : ''}</p>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-white/40 transition-transform duration-200 ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>
    </>
  );
}

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(NAV_GROUPS.map((g) => g.label)));
  const [mobileOpen, setMobileOpen] = useState(false);

  function toggleGroup(label: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  }

  function handleLogout() {
    logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) });
  }

  const sidebarProps = {
    user,
    openGroups,
    onToggleGroup: toggleGroup,
    onLogout: handleLogout,
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col overflow-hidden bg-navy text-white lg:flex">
        <SidebarContent {...sidebarProps} onNavigate={() => undefined} />
      </aside>

      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!mobileOpen}
      >
        <div
          className={`absolute inset-0 bg-navy/50 transition-opacity duration-200 ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-64 max-w-[85vw] flex-col overflow-hidden bg-navy text-white shadow-overlay transition-transform duration-200 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SidebarContent
            {...sidebarProps}
            onNavigate={() => setMobileOpen(false)}
          />
        </aside>
      </div>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="rounded-md p-2 text-muted transition hover:bg-surfaceWarm hover:text-ink"
        >
          <Menu className="h-5 w-5" />
        </button>
        <BrandLogo />
      </header>

      <main className="min-w-0 flex-1 lg:ml-60">
        <div className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
