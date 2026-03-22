import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/admin/DashboardPage.jsx';
import EmployeesPage from './pages/admin/EmployeesPage.jsx';
import ShiftsPage from './pages/admin/ShiftsPage.jsx';
import SchedulingPage from './pages/admin/SchedulingPage.jsx';
import ReportsPage from './pages/admin/ReportsPage.jsx';
import AvailabilityPage from './pages/staff/AvailabilityPage.jsx';
import MySchedulePage from './pages/staff/MySchedulePage.jsx';
import TimesheetPage from './pages/staff/TimesheetPage.jsx';
import ProfilePage from './pages/staff/ProfilePage.jsx';
import { getCurrentUser } from './utils/session.js';

function RequireAuth({ children }) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireRole({ roles, children }) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/staff/availability'} replace />;
  }
  return children;
}

function RedirectRoot() {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/staff/availability'} replace />;
}

function LoginRoute() {
  const user = getCurrentUser();
  if (user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/staff/availability'} replace />;
  }
  return <LoginPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<RedirectRoot />} />
        <Route path="admin/dashboard" element={<RequireRole roles={['ADMIN']}><DashboardPage /></RequireRole>} />
        <Route path="admin/employees" element={<RequireRole roles={['ADMIN']}><EmployeesPage /></RequireRole>} />
        <Route path="admin/shifts" element={<RequireRole roles={['ADMIN']}><ShiftsPage /></RequireRole>} />
        <Route path="admin/scheduling" element={<RequireRole roles={['ADMIN']}><SchedulingPage /></RequireRole>} />
        <Route path="admin/reports" element={<RequireRole roles={['ADMIN']}><ReportsPage /></RequireRole>} />
        <Route path="staff/availability" element={<RequireRole roles={['EMPLOYEE', 'ADMIN']}><AvailabilityPage /></RequireRole>} />
        <Route path="staff/schedule" element={<RequireRole roles={['EMPLOYEE', 'ADMIN']}><MySchedulePage /></RequireRole>} />
        <Route path="staff/timesheet" element={<RequireRole roles={['EMPLOYEE']}><TimesheetPage /></RequireRole>} />
        <Route path="staff/profile" element={<RequireRole roles={['EMPLOYEE', 'ADMIN']}><ProfilePage /></RequireRole>} />
      </Route>
      <Route path="*" element={<RedirectRoot />} />
    </Routes>
  );
}
