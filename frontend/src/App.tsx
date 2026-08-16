import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { RequireAuth, RequireRole } from './components/RequireAuth';
import { AppLayout } from './layouts/AppLayout';

const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const DashboardPageNew = lazy(() => import('./features/dashboard/DashboardPageNew'));
const MyAttendancePage = lazy(() => import('./features/attendance/MyAttendancePage'));
const TodayAttendancePage = lazy(() => import('./features/attendance/TodayAttendancePage'));
const AttendanceCalendarPage = lazy(() => import('./features/attendance/AttendanceCalendarPage'));
const BulkAttendancePage = lazy(() => import('./features/attendance/BulkAttendancePage'));
const MyLeavesPage = lazy(() => import('./features/leaves/MyLeavesPage'));
const ApplyLeavePage = lazy(() => import('./features/leaves/ApplyLeavePage'));
const LeaveApprovalsPage = lazy(() => import('./features/leaves/LeaveApprovalsPage'));
const EmployeeDirectoryPage = lazy(() => import('./features/employees/EmployeeDirectoryPage'));
const EmployeeProfilePage = lazy(() => import('./features/employees/EmployeeProfilePage'));
const OrgChartPage = lazy(() => import('./features/employees/OrgChartPage'));
const DepartmentsPage = lazy(() => import('./features/employees/DepartmentsPage'));
const ProjectsPage = lazy(() => import('./features/projects/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./features/projects/ProjectDetailPage'));
const ProjectBoardPage = lazy(() => import('./features/projects/ProjectBoardPage'));
const ClientsPage = lazy(() => import('./features/clients/ClientsPage'));
const ClientProfilePage = lazy(() => import('./features/clients/ClientProfilePage'));
const TaskBoardPage = lazy(() => import('./features/tasks/TaskBoardPage'));
const TimesheetsPage = lazy(() => import('./features/timesheets/TimesheetsPage'));
const DocumentsPage = lazy(() => import('./features/documents/DocumentsPage'));
const FinanceDashboardPage = lazy(() => import('./features/finance/FinanceDashboardPage'));
const InvoicesPage = lazy(() => import('./features/finance/InvoicesPage'));
const ExpensesPage = lazy(() => import('./features/finance/ExpensesPage'));
const PayrollPage = lazy(() => import('./features/finance/PayrollPage'));
const VendorsPage = lazy(() => import('./features/vendors/VendorsPage'));
const NotFoundPage = lazy(() => import('./features/errors/NotFoundPage'));
const ReportsPage = lazy(() => import('./features/reports/ReportsPage'));
const NoticeBoardPage = lazy(() => import('./features/notices/NoticeBoardPage'));
const MeetingsPage = lazy(() => import('./features/meetings/MeetingsPage'));
const NotificationsPage = lazy(() => import('./features/notifications/NotificationsPage'));
const SiteVisitsPage = lazy(() => import('./features/siteVisits/SiteVisitsPage'));
const AuditLogsPage = lazy(() => import('./features/audit/AuditLogsPage'));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage'));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper">
      <Loader2 className="h-6 w-6 animate-spin text-orange" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPageNew />} />

          <Route path="/attendance" element={<Navigate to="/attendance/my" replace />} />
          <Route path="/attendance/my" element={<MyAttendancePage />} />
          <Route element={<RequireRole minRole="project_lead" />}>
            <Route path="/attendance/today" element={<TodayAttendancePage />} />
            <Route path="/attendance/calendar" element={<AttendanceCalendarPage />} />
          </Route>
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/attendance/bulk" element={<BulkAttendancePage />} />
          </Route>

          <Route path="/leaves" element={<Navigate to="/leaves/my" replace />} />
          <Route path="/leaves/my" element={<MyLeavesPage />} />
          <Route path="/leaves/apply" element={<ApplyLeavePage />} />
          <Route element={<RequireRole minRole="project_lead" />}>
            <Route path="/leaves/approvals" element={<LeaveApprovalsPage />} />
          </Route>

          <Route element={<RequireRole minRole="project_lead" />}>
            <Route path="/employees" element={<EmployeeDirectoryPage />} />
            <Route path="/employees/org-chart" element={<OrgChartPage />} />
            <Route path="/employees/:id" element={<EmployeeProfilePage />} />
          </Route>
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/departments" element={<DepartmentsPage />} />
          </Route>

          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/board" element={<ProjectBoardPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />

          <Route element={<RequireRole minRole="project_lead" />}>
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:id" element={<ClientProfilePage />} />
          </Route>

          <Route path="/tasks" element={<TaskBoardPage />} />
          <Route path="/timesheets" element={<TimesheetsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/notices" element={<NoticeBoardPage />} />
          <Route path="/meetings" element={<MeetingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/site-visits" element={<SiteVisitsPage />} />

          <Route path="/finance" element={<Navigate to="/finance/overview" replace />} />
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/finance/overview" element={<FinanceDashboardPage />} />
            <Route path="/finance/invoices" element={<InvoicesPage />} />
            <Route path="/finance/expenses" element={<ExpensesPage />} />
          </Route>
          <Route element={<RequireRole minRole="super_admin" />}>
            <Route path="/finance/payroll" element={<PayrollPage />} />
          </Route>
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/vendors" element={<VendorsPage />} />
          </Route>

          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/audit" element={<AuditLogsPage />} />
          </Route>
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
