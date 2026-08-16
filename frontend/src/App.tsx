import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth, RequireRole } from './components/RequireAuth';
import { AppLayout } from './layouts/AppLayout';
import LoginPage from './features/auth/LoginPage';
import DashboardPage from './features/dashboard/DashboardPage';
import MyAttendancePage from './features/attendance/MyAttendancePage';
import TodayAttendancePage from './features/attendance/TodayAttendancePage';
import AttendanceCalendarPage from './features/attendance/AttendanceCalendarPage';
import BulkAttendancePage from './features/attendance/BulkAttendancePage';
import MyLeavesPage from './features/leaves/MyLeavesPage';
import ApplyLeavePage from './features/leaves/ApplyLeavePage';
import LeaveApprovalsPage from './features/leaves/LeaveApprovalsPage';
import EmployeeDirectoryPage from './features/employees/EmployeeDirectoryPage';
import EmployeeProfilePage from './features/employees/EmployeeProfilePage';
import OrgChartPage from './features/employees/OrgChartPage';
import DepartmentsPage from './features/employees/DepartmentsPage';
import ProjectsPage from './features/projects/ProjectsPage';
import ProjectDetailPage from './features/projects/ProjectDetailPage';
import ProjectBoardPage from './features/projects/ProjectBoardPage';
import ClientsPage from './features/clients/ClientsPage';
import ClientProfilePage from './features/clients/ClientProfilePage';
import TaskBoardPage from './features/tasks/TaskBoardPage';
import TimesheetsPage from './features/timesheets/TimesheetsPage';
import DocumentsPage from './features/documents/DocumentsPage';
import FinanceDashboardPage from './features/finance/FinanceDashboardPage';
import InvoicesPage from './features/finance/InvoicesPage';
import ExpensesPage from './features/finance/ExpensesPage';
import PayrollPage from './features/finance/PayrollPage';
import VendorsPage from './features/vendors/VendorsPage';
import NotFoundPage from './features/errors/NotFoundPage';
import ReportsPage from './features/reports/ReportsPage';
import NoticeBoardPage from './features/notices/NoticeBoardPage';
import MeetingsPage from './features/meetings/MeetingsPage';
import NotificationsPage from './features/notifications/NotificationsPage';
import SiteVisitsPage from './features/siteVisits/SiteVisitsPage';
import AuditLogsPage from './features/audit/AuditLogsPage';
import SettingsPage from './features/settings/SettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route path="/attendance" element={<Navigate to="/attendance/my" replace />} />
          <Route path="/attendance/my" element={<MyAttendancePage />} />
          <Route element={<RequireRole minRole="admin" />}>
            <Route path="/attendance/today" element={<TodayAttendancePage />} />
            <Route path="/attendance/calendar" element={<AttendanceCalendarPage />} />
            <Route path="/attendance/bulk" element={<BulkAttendancePage />} />
          </Route>

          <Route path="/leaves" element={<Navigate to="/leaves/my" replace />} />
          <Route path="/leaves/my" element={<MyLeavesPage />} />
          <Route path="/leaves/apply" element={<ApplyLeavePage />} />
          <Route element={<RequireRole minRole="project_lead" />}>
            <Route path="/leaves/approvals" element={<LeaveApprovalsPage />} />
          </Route>

          <Route element={<RequireRole minRole="admin" />}>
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

          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/clients/:id" element={<ClientProfilePage />} />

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
  );
}
