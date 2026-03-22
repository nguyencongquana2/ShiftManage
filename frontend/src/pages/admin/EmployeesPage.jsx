import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { getCurrentUser } from '../../utils/session.js';

const initialForm = () => ({
  username: '',
  password: '123456',
  fullName: '',
  phone: '',
  email: '',
  role: 'EMPLOYEE',
  hourlyRate: 25000,
  active: true
});

const initialFilters = () => ({
  keyword: '',
  role: 'ALL',
  active: 'ALL'
});

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function EmployeesPage() {
  const currentUser = getCurrentUser();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm());
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(initialFilters());

  async function load() {
    try {
      const data = await api.employees.list();
      setRows(data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  function resetForm() {
    setEditingId(null);
    setForm(initialForm());
  }

  function startEdit(row) {
    setEditingId(row.id);
    setError('');
    setMessage('');
    setForm({
      username: row.username || '',
      password: '',
      fullName: row.fullName || '',
      phone: row.phone || '',
      email: row.email || '',
      role: row.role || 'EMPLOYEE',
      hourlyRate: row.hourlyRate ?? 0,
      active: row.active ?? true
    });
  }

  async function submitEmployee(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    const payload = {
      ...form,
      hourlyRate: Number(form.hourlyRate || 0)
    };

    try {
      if (editingId) {
        await api.employees.update(editingId, payload);
        setMessage(`Đã cập nhật nhân viên #${editingId}`);
      } else {
        await api.employees.create(payload);
        setMessage('Đã thêm nhân viên');
      }
      resetForm();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function toggleActive(row) {
    setError('');
    setMessage('');
    try {
      await api.employees.update(row.id, { ...row, active: !row.active, password: '' });
      setMessage(`${row.active ? 'Đã tạm khóa' : 'Đã kích hoạt'} tài khoản ${row.username}`);
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeEmployee(row) {
    if (row.id === currentUser?.id) {
      setError('Không thể xóa tài khoản đang đăng nhập.');
      return;
    }
    if (!window.confirm(`Xóa nhân viên ${row.fullName || row.username}?`)) return;
    setError('');
    setMessage('');
    try {
      await api.employees.remove(row.id);
      setMessage(`Đã xóa nhân viên #${row.id}`);
      if (editingId === row.id) resetForm();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  function exportEmployeesCsv() {
    const header = ['ID', 'Họ tên', 'Username', 'Role', 'Trạng thái', 'Lương giờ', 'Số điện thoại', 'Email'];
    const csvLines = [
      header.map(csvCell).join(','),
      ...filteredRows.map((r) => [
        r.id,
        r.fullName,
        r.username,
        r.role,
        r.active ? 'ACTIVE' : 'INACTIVE',
        r.hourlyRate ?? 0,
        r.phone || '',
        r.email || ''
      ].map(csvCell).join(','))
    ];

    const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `employees-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setError('');
    setMessage(`Đã xuất ${filteredRows.length} nhân viên ra CSV`);
  }

  const keyword = filters.keyword.trim().toLowerCase();
  const filteredRows = rows.filter((r) => {
    const matchesKeyword = !keyword || [r.fullName, r.username, r.phone, r.email]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(keyword));
    const matchesRole = filters.role === 'ALL' || r.role === filters.role;
    const matchesActive = filters.active === 'ALL'
      || (filters.active === 'ACTIVE' && !!r.active)
      || (filters.active === 'INACTIVE' && !r.active);
    return matchesKeyword && matchesRole && matchesActive;
  });
  const hasActiveFilters = Boolean(filters.keyword.trim()) || filters.role !== 'ALL' || filters.active !== 'ALL';

  const adminCount = rows.filter((r) => r.role === 'ADMIN').length;
  const employeeCount = rows.filter((r) => r.role === 'EMPLOYEE').length;
  const activeCount = rows.filter((r) => r.active).length;

  return (
    <div>
      <PageHeader
        title="Quản lý Nhân viên"
        subtitle="CRUD nhân viên, quyền và trạng thái hoạt động"
        onFilterClick={() => setShowFilters((v) => !v)}
        onExportClick={exportEmployeesCsv}
        filterLabel={showFilters ? 'Đóng lọc' : 'Lọc'}
        exportLabel="Xuất CSV"
        disableExport={filteredRows.length === 0}
      />

      {showFilters && (
        <div className="panel-section mb-3">
          <div className="panel-section-header d-flex justify-content-between align-items-center">
            <div>
              <div className="fw-semibold">Bộ lọc nhân viên</div>
              <div className="small text-muted">Lọc theo từ khóa, vai trò và trạng thái</div>
            </div>
            <button type="button" className="btn btn-sm btn-light border" onClick={() => setFilters(initialFilters())}>
              Xóa lọc
            </button>
          </div>
          <div className="panel-section-body">
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <input
                  className="form-control"
                  placeholder="Tìm theo họ tên / username / SĐT / email"
                  value={filters.keyword}
                  onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
                />
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select"
                  value={filters.role}
                  onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                >
                  <option value="ALL">Tất cả role</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="EMPLOYEE">EMPLOYEE</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select
                  className="form-select"
                  value={filters.active}
                  onChange={(e) => setFilters({ ...filters, active: e.target.value })}
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>
            <div className="small text-muted mt-2">
              Đang hiển thị {filteredRows.length}/{rows.length} nhân viên
            </div>
          </div>
        </div>
      )}

      <div className="row g-3 mb-3">
        <div className="col-12 col-xl-4">
          <div className="form-shell">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="fw-semibold">{editingId ? `Cập nhật nhân viên #${editingId}` : 'Thêm nhân viên'}</div>
              {editingId && <button type="button" className="btn btn-sm btn-light border" onClick={resetForm}>Hủy sửa</button>}
            </div>
            <form className="d-grid gap-2" onSubmit={submitEmployee}>
              <input
                className="form-control"
                placeholder="Họ tên"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
              <input
                className="form-control"
                placeholder="Username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
              <input
                className="form-control"
                type="password"
                placeholder={editingId ? 'Để trống nếu không đổi mật khẩu' : 'Mật khẩu'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editingId}
              />
              <input className="form-control" placeholder="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <input className="form-control" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <div className="row g-2">
                <div className="col-6">
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="EMPLOYEE">EMPLOYEE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <div className="col-6">
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    placeholder="Lương giờ"
                    value={form.hourlyRate}
                    onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                  />
                </div>
              </div>
              <label className="form-check d-flex align-items-center gap-2 mb-0">
                <input
                  className="form-check-input mt-0"
                  type="checkbox"
                  checked={Boolean(form.active)}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                <span className="small">Tài khoản đang hoạt động</span>
              </label>
              <button className="btn btn-gradient">{editingId ? 'Lưu thay đổi' : 'Thêm'}</button>
            </form>
            {message && <div className="alert alert-success mt-2 mb-0">{message}</div>}
          </div>
        </div>

        <div className="col-12 col-xl-8">
          <div className="panel-section h-100">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Thông tin</div>
                <div className="small text-muted">Danh sách nhân viên đang sử dụng hệ thống</div>
              </div>
              <button className="btn btn-sm btn-light border" onClick={load}>Tải lại</button>
            </div>
            <div className="panel-section-body">
              <div className="row g-2">
                <div className="col-md-3"><div className="quick-action"><div className="small text-muted">Tổng user</div><div className="fw-bold fs-5">{rows.length}</div></div></div>
                <div className="col-md-3"><div className="quick-action"><div className="small text-muted">Admin</div><div className="fw-bold fs-5">{adminCount}</div></div></div>
                <div className="col-md-3"><div className="quick-action"><div className="small text-muted">Employee</div><div className="fw-bold fs-5">{employeeCount}</div></div></div>
                <div className="col-md-3"><div className="quick-action"><div className="small text-muted">Đang hoạt động</div><div className="fw-bold fs-5">{activeCount}</div></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-wrap">
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Username</th>
                <th>Role</th>
                <th>Trạng thái</th>
                <th>Lương giờ</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>
                    <div className="fw-semibold">{r.fullName}</div>
                    <div className="small text-muted">{r.email || r.phone || '-'}</div>
                  </td>
                  <td>{r.username}</td>
                  <td>
                    <span className={`badge rounded-pill ${r.role === 'ADMIN' ? 'text-bg-danger' : 'text-bg-secondary'}`}>
                      {r.role}
                    </span>
                  </td>
                  <td>
                    <span className={`badge rounded-pill ${r.active ? 'text-bg-success' : 'text-bg-warning text-dark'}`}>
                      {r.active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td>{r.hourlyRate ?? 0}</td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      <button type="button" className="btn btn-sm btn-light border" onClick={() => startEdit(r)}>Sửa</button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => toggleActive(r)}>
                        {r.active ? 'Tạm khóa' : 'Mở khóa'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={r.id === currentUser?.id}
                        onClick={() => removeEmployee(r)}
                        title={r.id === currentUser?.id ? 'Không thể xóa tài khoản đang đăng nhập' : 'Xóa nhân viên'}
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center text-muted">
                    {rows.length === 0 ? 'Chưa có dữ liệu' : (hasActiveFilters ? 'Không có dữ liệu phù hợp bộ lọc' : 'Chưa có dữ liệu')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
