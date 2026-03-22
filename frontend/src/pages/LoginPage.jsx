import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { setCurrentUser } from '../utils/session.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: 'admin', password: 'admin123' });
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      const data = await api.login(form);
      setCurrentUser(data);
      setMessage(`Đăng nhập thành công: ${data.fullName} (${data.role})`);
      setTimeout(() => {
        navigate(data.role === 'ADMIN' ? '/admin/dashboard' : '/staff/availability');
      }, 500);
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-grid">
        <div className="login-feature">
          <div className="brand-pill mb-3">Nhân sự Part-time</div>
          <h2 className="fw-bold mb-3">Quản lý ca làm, chấm công và tính lương trong 1 màn hình</h2>
          <p className="mb-4 text-white-50">
            Phù hợp cho quán cafe, cửa hàng tiện lợi, shop quần áo có nhân sự part-time và lịch làm thay đổi liên tục.
          </p>
          <div className="row g-3">
            <div className="col-sm-6">
              <div className="quick-action bg-transparent border border-light border-opacity-25 text-white">
                <div className="small text-white-50">Chức năng</div>
                <div className="fw-semibold">Xếp lịch thông minh</div>
                <div className="small text-white-50">Chặn trùng ca trước khi lưu</div>
              </div>
            </div>
            <div className="col-sm-6">
              <div className="quick-action bg-transparent border border-light border-opacity-25 text-white">
                <div className="small text-white-50">Chức năng</div>
                <div className="fw-semibold">Chấm công online</div>
                <div className="small text-white-50">Check-in / Check-out tại giao diện</div>
              </div>
            </div>
            <div className="col-sm-6">
              <div className="quick-action bg-transparent border border-light border-opacity-25 text-white">
                <div className="small text-white-50">Báo cáo</div>
                <div className="fw-semibold">Tổng hợp giờ làm</div>
                <div className="small text-white-50">Tính lương dự kiến theo hệ số ca</div>
              </div>
            </div>
            <div className="col-sm-6">
              <div className="quick-action bg-transparent border border-light border-opacity-25 text-white">
                <div className="small text-white-50">Vai trò</div>
                <div className="fw-semibold">Quản lý + Nhân viên</div>
                <div className="small text-white-50">Quản lý và nhân viên sử dụng chung hệ thống</div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-card p-4 p-md-5">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <div className="text-muted small">Đăng nhập hệ thống</div>
              <h3 className="mb-0">Xin chào</h3>
            </div>
            <span className="badge-soft">Demo</span>
          </div>

          <form className="d-grid gap-3" onSubmit={submit}>
            <div>
              <label className="form-label">Tài khoản</label>
              <input
                className="form-control form-control-lg"
                placeholder="admin"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div>
              <label className="form-label">Mật khẩu</label>
              <input
                className="form-control form-control-lg"
                type="password"
                placeholder="admin123"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button className="btn btn-gradient btn-lg">Đăng nhập</button>
            {message && <div className="alert alert-info mb-0">{message}</div>}
          </form>

          <div className="mt-4 pt-3 border-top text-muted small">
            Tài khoản mẫu: `admin / admin123`, `staff01 / 123456`
          </div>
        </div>
      </div>
    </div>
  );
}
