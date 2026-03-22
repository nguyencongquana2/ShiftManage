import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { formatShiftRange } from '../../utils/shiftTime.js';

function formatDateVN(value) {
  if (!value) return '-';
  const [y, m, d] = String(value).split('-');
  if (!y || !m || !d) return value;
  return `${d}/${m}/${y}`;
}

function formatWeekday(value) {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  const labels = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return labels[date.getDay()];
}

export default function SchedulingPage() {
  const [rows, setRows] = useState([]);
  const [pendingAvailability, setPendingAvailability] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    userId: '2',
    shiftId: '1',
    workDate: new Date().toISOString().slice(0, 10),
    note: ''
  });

  const assignedCountMap = new Map();
  for (const schedule of rows) {
    const shiftId = schedule?.shift?.id;
    if (!shiftId || !schedule.workDate) continue;
    const key = `${schedule.workDate}_${shiftId}`;
    assignedCountMap.set(key, (assignedCountMap.get(key) || 0) + 1);
  }

  const load = async () => {
    try {
      const [scheduleList, pendingList, employeeList, shiftList] = await Promise.all([
        api.schedules.list(),
        api.availability.listPending(),
        api.employees.list(),
        api.shifts.list()
      ]);
      setRows(scheduleList);
      setPendingAvailability(pendingList);
      setEmployees(employeeList);
      setShifts(shiftList);
      setError('');
      if (employeeList[0] && !form.userId) setForm((prev) => ({ ...prev, userId: String(employeeList[0].id) }));
      if (shiftList[0] && !form.shiftId) setForm((prev) => ({ ...prev, shiftId: String(shiftList[0].id) }));
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); }, []);

  async function assign(e) {
    e.preventDefault();
    try {
      setError('');
      setMessage('');
      await api.schedules.assign({ ...form, userId: Number(form.userId), shiftId: Number(form.shiftId) });
      setMessage('Xếp lịch thành công');
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function approveAvailability(item) {
    try {
      setError('');
      setMessage('');
      await api.availability.updateStatus(item.id, 'APPROVED');
      try {
        await api.schedules.assign({
          userId: Number(item.user?.id),
          shiftId: Number(item.shift?.id),
          workDate: item.workDate,
          note: item.note || ''
        });
      } catch (assignError) {
        const msg = String(assignError?.message || '');
        if (!msg.includes('Lịch này đã tồn tại')) {
          throw assignError;
        }
      }
      setMessage(`Đã duyệt và tự động xếp lịch cho đăng ký #${item.id}`);
      setForm({
        userId: String(item.user?.id || form.userId),
        shiftId: String(item.shift?.id || form.shiftId),
        workDate: item.workDate || form.workDate,
        note: item.note || ''
      });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function rejectAvailability(id) {
    try {
      setError('');
      setMessage('');
      await api.availability.updateStatus(id, 'REJECTED');
      setMessage(`Đã từ chối đăng ký #${id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeSchedule(item) {
    if (!window.confirm(`Xóa lịch #${item.id} - ${item.user?.fullName || 'N/A'}?`)) return;
    try {
      setError('');
      setMessage('');
      await api.schedules.remove(item.id);
      setMessage(`Đã xóa lịch #${item.id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <PageHeader title="Xếp lịch và Phân công" subtitle="Kiểm tra trùng lịch đã được xử lý ở backend" />
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-3">
        <div className="col-12 col-xl-4">
          <div className="form-shell">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <div className="fw-semibold">Phân công ca</div>
                <div className="small text-muted">Nhập thông tin để xếp lịch</div>
              </div>
              <span className="badge-soft">Không trùng lịch</span>
            </div>
            <form className="d-grid gap-3" onSubmit={assign}>
              <div>
                <label className="form-label">Nhân viên</label>
                <select className="form-select" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                  {employees.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.username})</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Ca làm</label>
                <select className="form-select" value={form.shiftId} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
                  {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} - {s.store?.name || 'Chưa gán cửa hàng'} ({formatShiftRange(s.startTime, s.endTime)}) - tối đa {s.requiredStaff || 1} người</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Ngày làm</label>
                <input className="form-control" type="date" value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Ghi chú</label>
                <textarea className="form-control" rows="3" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ví dụ: hỗ trợ giờ cao điểm" />
              </div>
              <button className="btn btn-gradient">Phân công ca</button>
            </form>
            {message && <div className="alert alert-info mt-3 mb-0">{message}</div>}
          </div>

          <div className="panel-section mt-3">
            <div className="panel-section-header">
              <div className="fw-semibold">Đăng ký lịch chờ duyệt</div>
              <div className="small text-muted">Admin duyệt/từ chối trước khi xếp lịch</div>
            </div>
            <div className="panel-section-body d-grid gap-2">
              {pendingAvailability.slice(0, 6).map((a) => {
                const shiftId = a.shift?.id;
                const capacity = a.shift?.requiredStaff || 1;
                const assigned = shiftId ? (assignedCountMap.get(`${a.workDate}_${shiftId}`) || 0) : 0;
                const isFull = assigned >= capacity;
                return (
                  <div key={a.id} className="quick-action">
                    <div className="fw-semibold">{a.user?.fullName} - {a.shift?.name} ({formatShiftRange(a.shift?.startTime, a.shift?.endTime)})</div>
                    <div className="small text-muted">{a.shift?.store?.name || 'Chưa gán cửa hàng'}</div>
                    <div className="small text-muted mb-2">
                      {formatWeekday(a.workDate)} - {formatDateVN(a.workDate)} {a.note ? `| ${a.note}` : ''}
                    </div>
                    <div className={`small mb-2 ${isFull ? 'text-danger' : 'text-muted'}`}>
                      Đã duyệt: {assigned}/{capacity} người
                    </div>
                    <div className="d-flex gap-2">
                      <button type="button" className="btn btn-sm btn-success" disabled={isFull} onClick={() => approveAvailability(a)}>
                        {isFull ? 'Đã đủ người' : 'Duyệt'}
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => rejectAvailability(a.id)}>Từ chối</button>
                    </div>
                  </div>
                );
              })}
              {pendingAvailability.length === 0 && <div className="text-muted small">Không có đăng ký chờ duyệt.</div>}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-8">
          <div className="panel-section mb-3">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Gợi ý quy trình xếp lịch</div>
                <div className="small text-muted">Chuẩn cho bài tập lớn / demo báo cáo</div>
              </div>
            </div>
            <div className="panel-section-body">
              <div className="row g-2">
                <div className="col-md-4"><div className="quick-action"><div className="fw-semibold">1. Xem đăng ký</div><div className="small text-muted">Lấy dữ liệu từ Availability</div></div></div>
                <div className="col-md-4"><div className="quick-action"><div className="fw-semibold">2. Phân công ca</div><div className="small text-muted">Hệ thống kiểm tra trùng lịch</div></div></div>
                <div className="col-md-4"><div className="quick-action"><div className="fw-semibold">3. Chốt lịch</div><div className="small text-muted">Nhân viên xem trong lịch cá nhân</div></div></div>
              </div>
            </div>
          </div>

          <div className="table-wrap">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Danh sách lịch đã xếp</div>
                <div className="small text-muted">Cập nhật theo API `/api/schedules`</div>
              </div>
              <button className="btn btn-sm btn-light border" onClick={load}>Tải lại</button>
            </div>
            <div className="table-responsive">
              <table className="table table-sm align-middle">
                <thead><tr><th>ID</th><th>Nhân viên</th><th>Ca</th><th>Cửa hàng</th><th>Ngày</th><th>Trạng thái</th><th>Hành động</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{r.user?.fullName}</td>
                      <td>{r.shift?.name} ({formatShiftRange(r.shift?.startTime, r.shift?.endTime)})</td>
                      <td>{r.shift?.store?.name || '-'}</td>
                      <td>
                        <div>{formatDateVN(r.workDate)}</div>
                        <div className="small text-muted">{formatWeekday(r.workDate)}</div>
                      </td>
                      <td>
                        <span className="badge rounded-pill text-bg-info text-dark">{r.status}</span>
                      </td>
                      <td>
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeSchedule(r)}>
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">Chưa có lịch</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
