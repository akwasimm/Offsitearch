import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth, RequireRole } from './components/RequireAuth';
import { AppLayout } from './layouts/AppLayout';
import LoginPage from './features/auth/LoginPage';
import DashboardPage from './features/dashboard/DashboardPage';
import MyAttendancePage from './features/attendance/MyAttendancePage';
import TodayAttendancePage from './features/attendance/TodayAttendancePage';
import AttendanceCalendarPage from './features/attendance/AttendanceCalendarPage';
import BulkAttendancePage from './features/attendance/BulkAttendancePage';
import NotFoundPage from './features/errors/NotFoundPage';
import { Placeholder } from './components/Placeholder';

const MODULES = [
  { path: '/leaves', module: 'Leave Management', sprint: 'Sprint 2', description: 'Apply, approve, balances.' },
  { path: '/employees', module: 'Employees & HR', sprint: 'Sprint 2', description: 'Directory, profiles, departments.' },
  { path: '/projects', module: 'Project Management', sprint: 'Sprint 3', description: 'Projects, phases, boards, timelines.' },
  { path: '/clients', module: 'Client Management', sprint: 'Sprint 3', description: 'CRM, profiles, communication log.' },
  { path: '/documents', module: 'Document Management', sprint: 'Sprint 4', description: 'Folder tree, versioning, sharing.' },
  { path: '/finance', module: 'Finance & Accounting', sprint: 'Sprint 5', description: 'Invoices, expenses, payroll.' },
  { path: '/tasks', module: 'Tasks & Timesheets', sprint: 'Sprint 4', description: 'Kanban board, weekly timesheets.' },
  { path: '/reports', module: 'Reports & Analytics', sprint: 'Sprint 6', description: 'Attendance, project, financial reports.' },
];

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

          {MODULES.map((mod) => (
            <Route
              key={mod.path}
              path={mod.path}
              element={<Placeholder module={mod.module} sprint={mod.sprint} description={mod.description} />}
            />
          ))}
          <Route element={<RequireRole minRole="admin" />}>
            <Route
              path="/settings"
              element={
                <Placeholder module="Settings & Admin" sprint="Sprint 6" description="Company, attendance config, users." />
              }
            />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
