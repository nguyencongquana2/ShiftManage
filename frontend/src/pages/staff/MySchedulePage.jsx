import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { getCurrentUser } from '../../utils/session.js';
import { formatShiftDateTimeRange } from '../../utils/shiftTime.js';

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

export default function MySchedulePage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [employees, setEmployees] = useState([]);
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.role === 'ADMIN';
  const fixedUserId = String(currentUser?.userId || '');
  const [userId, setUserId] = useState(fixedUserId);

  useEffect(() => {
    if (isAdmin) {
      api.employees.list().then(setEmployees).catch((e) => setError(e.message));
      return;
    }
    if (currentUser?.userId) {
      setEmployees([{ id: currentUser.userId, fullName: currentUser.fullName, username: currentUser.username }]);
    } else {
      setEmployees([]);
    }
  }, [isAdmin, currentUser?.userId, currentUser?.fullName, currentUser?.username]);

  useEffect(() => {
    if (!isAdmin && fixedUserId && userId !== fixedUserId) {
      setUserId(fixedUserId);
    }
  }, [isAdmin, fixedUserId, userId]);

  useEffect(() => {
    const targetUserId = Number(isAdmin ? userId : fixedUserId);
    if (!targetUserId) return;
    api.schedules.listByUser(targetUserId).then(setRows).catch((e) => setError(e.message));
  }, [userId, isAdmin, fixedUserId]);

  return (
    <div>
      <PageHeader title="Lịch làm việc cá nhân" subtitle="Lịch đã được admin xếp" />
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-3">
        <div className="col-12 col-lg-4">
          <div className="form-shell">
            <div className="fw-semibold mb-2">Chọn nhân viên</div>
            {isAdmin ? (
              <select className="form-select mb-3" value={userId} onChange={(e) => setUserId(e.target.value)}>
                {employees.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.username})</option>)}
              </select>
            ) : (
              <input className="form-control mb-3" value={employees[0] ? `${employees[0].fullName} (${employees[0].username})` : ''} readOnly />
            )}
            <div className="quick-action">
              <div className="small text-muted">Tổng ca đã được xếp</div>
              <div className="fw-bold fs-4">{rows.length}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-8">
          <div className="table-wrap">
            <div className="table-responsive">
              <table className="table table-striped align-middle">
                <thead><tr><th>Ngày</th><th>Ca</th><th>Cửa hàng</th><th>Thời gian (kèm ngày)</th><th>Trạng thái</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div>{formatDateVN(r.workDate)}</div>
                        <div className="small text-muted">{formatWeekday(r.workDate)}</div>
                      </td>
                      <td>{r.shift?.name}</td>
                      <td>{r.shift?.store?.name || '-'}</td>
                      <td>{formatShiftDateTimeRange(r.workDate, r.shift?.startTime, r.shift?.endTime)}</td>
                      <td>{r.status}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan="5" className="text-center text-muted">Chưa có lịch</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
