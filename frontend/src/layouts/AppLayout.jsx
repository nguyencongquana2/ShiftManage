import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getCurrentUser, clearCurrentUser } from '../utils/session.js';

const links = [
  { to: '/admin/dashboard', label: 'Dashboard', roles: ['ADMIN'] },
  { to: '/admin/employees', label: 'Nhân viên', roles: ['ADMIN'] },
  { to: '/admin/shifts', label: 'Ca làm', roles: ['ADMIN'] },
  { to: '/admin/scheduling', label: 'Xếp lịch', roles: ['ADMIN'] },
  { to: '/admin/reports', label: 'Báo cáo', roles: ['ADMIN'] },
  { to: '/staff/availability', label: 'Đăng ký lịch', roles: ['EMPLOYEE', 'ADMIN'] },
  { to: '/staff/schedule', label: 'Lịch cá nhân', roles: ['EMPLOYEE', 'ADMIN'] },
  { to: '/staff/timesheet', label: 'Chấm công', roles: ['EMPLOYEE'] },
  { to: '/staff/profile', label: 'Cá nhân', roles: ['EMPLOYEE', 'ADMIN'] }
];

export default function AppLayout() {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const visibleLinks = links.filter((link) => !currentUser || link.roles.includes(currentUser.role));

  return (
    <div className="container-fluid p-3 p-md-4 app-shell">
      <div className="row g-3">
        <aside className="col-12 col-lg-3 col-xl-2">
          <div className="sidebar-card p-3 h-100">
            <div className="brand-pill mb-3">
              <span>●</span>
              <span>Hệ thống Nhân sự Cửa hàng</span>
            </div>
            <h5 className="fw-bold mb-3">Quản lý Part-time</h5>
            <div className="sidebar-meta mb-3">
              <div className="small text-white-50">Hôm nay</div>
              <div className="value">12 Ca</div>
              <div className="small text-white-50 mt-1">8 nhân viên đã check-in</div>
            </div>
            <div className="d-grid gap-2">
              {visibleLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `btn text-start sidebar-link ${isActive ? 'btn-info text-dark' : 'btn-outline-light'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        </aside>
        <main className="col-12 col-lg-9 col-xl-10">
          <div className="app-topbar p-3 mb-3 d-flex flex-column flex-md-row gap-2 justify-content-between align-items-md-center">
            <div>
              <div className="fw-semibold">Hệ thống quản lý nhân viên part-time</div>
              <div className="text-muted small">Demo giao diện cho quản lý cửa hàng nhỏ lẻ</div>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <span className="badge-soft">Tỷ lệ đúng giờ 92%</span>
              <button className="btn btn-sm btn-light border">Thông báo</button>
              <button
                className="btn btn-sm btn-dark"
                onClick={() => {
                  if (!currentUser) navigate('/login');
                }}
              >
                {currentUser?.fullName || 'Khách'}
              </button>
              {currentUser && (
                <button
                  className="btn btn-sm btn-light border"
                  onClick={() => {
                    clearCurrentUser();
                    navigate('/login');
                  }}
                >
                  Đăng xuất
                </button>
              )}
            </div>
          </div>
          <div className="content-card p-3 p-md-4">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
