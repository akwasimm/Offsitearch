import { IndianRupee, Receipt, Wallet, FileText } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { UserRole } from '../../../lib/types';
import { canAccess } from '../../../lib/constants';

interface Tab {
  to: string;
  label: string;
  icon: typeof Wallet;
  minRole: UserRole;
}

const TABS: Tab[] = [
  { to: '/finance/overview', label: 'Overview', icon: Wallet, minRole: 'admin' },
  { to: '/finance/invoices', label: 'Invoices', icon: FileText, minRole: 'admin' },
  { to: '/finance/expenses', label: 'Expenses', icon: Receipt, minRole: 'admin' },
  { to: '/finance/payroll', label: 'Payroll', icon: IndianRupee, minRole: 'super_admin' },
];

export function FinanceTabs({ role }: { role: UserRole | undefined }) {
  const visible = TABS.filter((tab) => canAccess(role, tab.minRole));
  return (
    <nav aria-label="Finance sections" className="flex flex-wrap items-center gap-1 border-b border-gray-200">
      {visible.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'border-primary text-text'
                  : 'border-transparent text-text-secondary hover:border-gray-200 hover:text-text'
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
