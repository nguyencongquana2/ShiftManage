import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { getCurrentUser } from '../../utils/session.js';
import { formatShiftRange } from '../../utils/shiftTime.js';

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diffToMonday = (day + 6) % 7;
  d.setDate(d.getDate() - diffToMonday);
  return d;
}

function formatDateVN(value) {
  if (!value) return '-';
  const [y, m, d] = String(value).split('-');
  if (!y || !m || !d) return value;
  return `${d}/${m}/${y}`;
}

function formatShortDate(date) {
  return formatDateVN(toDateKey(date)).slice(0, 5);
}

function weekdayLabel(date) {
  const labels = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return labels[date.getDay()];
}

export default function AvailabilityPage() {
  const [rows, setRows] = useState([]);
  const [scheduleRows, setScheduleRows] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loadingSlotKey, setLoadingSlotKey] = useState('');
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.role === 'ADMIN';
  const fixedUserId = String(currentUser?.userId || '');
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const todayKey = toDateKey(new Date());
  const [form, setForm] = useState({
    userId: fixedUserId,
    shiftId: '1',
    workDate: toDateKey(new Date()),
    note: ''
  });

  useEffect(() => {
    if (!isAdmin && fixedUserId && form.userId !== fixedUserId) {
      setForm((prev) => ({ ...prev, userId: fixedUserId }));
    }
  }, [isAdmin, fixedUserId, form.userId]);

  async function load() {
    try {
      const targetUserId = Number(isAdmin ? (form.userId || fixedUserId) : fixedUserId);
      if (!targetUserId) {
        setRows([]);
        setEmployees([]);
        setError('Không tìm thấy thông tin người dùng đăng nhập.');
        return;
      }

      const requests = [
        api.availability.listByUser(targetUserId),
        api.schedules.listByUser(targetUserId),
        api.shifts.list()
      ];
      if (isAdmin) requests.push(api.employees.list());

      const [list, scheduleList, shiftList, employeeList] = await Promise.all(requests);
      setRows(list);
      setScheduleRows(scheduleList);
      setShifts(shiftList);

      if (isAdmin) {
        const allUsers = employeeList || [];
        setEmployees(allUsers);
        if (!form.userId && allUsers[0]) {
          setForm((prev) => ({ ...prev, userId: String(allUsers[0].id) }));
        }
      } else {
        setEmployees(currentUser ? [{
          id: currentUser.userId,
          fullName: currentUser.fullName,
          username: currentUser.username
        }] : []);
      }

      if (!form.shiftId && shiftList[0]) {
        setForm((prev) => ({ ...prev, shiftId: String(shiftList[0].id) }));
      }
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [form.userId, isAdmin, fixedUserId]);

  function isPastDate(dateKey) {
    return Boolean(dateKey) && dateKey < todayKey;
  }

  async function submit(e) {
    e.preventDefault();
    try {
      const userId = Number(isAdmin ? form.userId : fixedUserId);
      if (!userId) {
        setError('Không tìm thấy thông tin người dùng đăng nhập.');
        return;
      }
      if (isPastDate(form.workDate)) {
        setError('Chỉ được đăng ký lịch từ hôm nay trở đi.');
        return;
      }
      await api.availability.create({ ...form, userId, shiftId: Number(form.shiftId) });
      setMessage('Gửi đăng ký thành công');
      setError('');
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function quickRegister(dateKey, shift) {
    const userId = Number(isAdmin ? form.userId : fixedUserId);
    if (!userId) {
      setError('Không tìm thấy thông tin người dùng đăng nhập.');
      return;
    }
    if (isPastDate(dateKey)) {
      setError('Ngày đã qua, không thể đăng ký.');
      return;
    }
    const slotKey = `${dateKey}_${shift.id}`;
    setLoadingSlotKey(slotKey);
    try {
      await api.availability.create({
        userId,
        shiftId: Number(shift.id),
        workDate: dateKey,
        note: ''
      });
      setForm((prev) => ({ ...prev, shiftId: String(shift.id), workDate: dateKey }));
      setMessage(`Đã gửi đăng ký ${shift.name} (${formatShiftRange(shift.startTime, shift.endTime)}) ngày ${formatDateVN(dateKey)}`);
      setError('');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingSlotKey('');
    }
  }

  const availabilityMap = new Map();
  for (const item of rows) {
    const shiftId = item?.shift?.id;
    if (!shiftId || !item.workDate) continue;
    const key = `${item.workDate}_${shiftId}`;
    const existed = availabilityMap.get(key);
    if (!existed || Number(item.id || 0) > Number(existed.id || 0)) {
      availabilityMap.set(key, item);
    }
  }

  const scheduleMap = new Map();
  for (const item of scheduleRows) {
    const shiftId = item?.shift?.id;
    if (!shiftId || !item.workDate) continue;
    const key = `${item.workDate}_${shiftId}`;
    const existed = scheduleMap.get(key);
    if (!existed || Number(item.id || 0) > Number(existed.id || 0)) {
      scheduleMap.set(key, item);
    }
  }

  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + idx);
    return {
      key: toDateKey(date),
      label: weekdayLabel(date),
      shortDate: formatShortDate(date)
    };
  });

  function getSlotStatus(dateKey, shiftId) {
    if (isPastDate(dateKey)) {
      return { text: 'Đã quá hạn đăng ký', variant: 'warn', clickable: false };
    }
    const key = `${dateKey}_${shiftId}`;
    if (scheduleMap.has(key)) {
      return { text: 'Đã xếp lịch', variant: 'warn', clickable: false };
    }
    const availability = availabilityMap.get(key);
    if (!availability) {
      return { text: 'Trống - bấm để đăng ký', variant: 'empty', clickable: true };
    }
    if (availability.status === 'PENDING') {
      return { text: 'Đang chờ duyệt', variant: 'alt', clickable: false };
    }
    if (availability.status === 'APPROVED') {
      return { text: 'Đã duyệt', variant: 'alt', clickable: false };
    }
    return { text: 'Đã từ chối', variant: 'warn', clickable: false };
  }

  function toPrevWeek() {
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() - 7);
      return next;
    });
  }

  function toNextWeek() {
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + 7);
      return next;
    });
  }

  function backToCurrentWeek() {
    setWeekStart(getWeekStart(new Date()));
  }

  return (
    <div>
      <PageHeader title="Đăng ký lịch rảnh" subtitle="Nhân viên gửi ca có thể làm" />
      <div className="row g-3">
        <div className="col-12 col-xl-4">
          <div className="form-shell">
            <div className="fw-semibold mb-3">Tạo đăng ký lịch rảnh</div>
            <form className="d-grid gap-2" onSubmit={submit}>
              <div>
                <label className="form-label">Nhân viên</label>
                {isAdmin ? (
                  <select className="form-select" value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
                    {employees.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.username})</option>)}
                  </select>
                ) : (
                  <input
                    className="form-control"
                    value={employees[0] ? `${employees[0].fullName} (${employees[0].username})` : currentUser?.username || ''}
                    readOnly
                  />
                )}
              </div>
              <div>
                <label className="form-label">Ca có thể làm</label>
                <select className="form-select" value={form.shiftId} onChange={(e) => setForm({ ...form, shiftId: e.target.value })}>
                  {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} - {s.store?.name || 'Chưa gán cửa hàng'} ({formatShiftRange(s.startTime, s.endTime)})</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Ngày</label>
                <input className="form-control" type="date" min={todayKey} value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Ghi chú</label>
                <textarea className="form-control" rows="3" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ví dụ: chỉ làm được đến 21:30" />
              </div>
              <button className="btn btn-gradient">Gửi đăng ký</button>
            </form>
            {message && <div className="alert alert-success mt-2 mb-0">{message}</div>}
          </div>
        </div>
        <div className="col-12 col-xl-8">
          {error && <div className="alert alert-danger">{error}</div>}
          <div className="panel-section mb-3">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Lịch ca trong tuần</div>
                <div className="small text-muted">Ô trống có thể bấm để đăng ký nhanh</div>
              </div>
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-sm btn-light border" onClick={toPrevWeek}>Tuần trước</button>
                <button type="button" className="btn btn-sm btn-light border" onClick={backToCurrentWeek}>Tuần này</button>
                <button type="button" className="btn btn-sm btn-light border" onClick={toNextWeek}>Tuần sau</button>
              </div>
            </div>
            <div className="panel-section-body">
              <div className="calendar-grid">
                {weekDays.map((day) => (
                  <div key={day.key} className="calendar-cell">
                    <div className="day">{day.label}</div>
                    <div className="small text-muted mb-2">{day.shortDate}</div>
                    {shifts.map((shift) => {
                      const slotStatus = getSlotStatus(day.key, shift.id);
                      const slotKey = `${day.key}_${shift.id}`;
                      const isLoading = loadingSlotKey === slotKey;
                      return (
                        <button
                          key={slotKey}
                          type="button"
                          className={`shift-chip ${slotStatus.variant}`}
                          disabled={!slotStatus.clickable || isLoading}
                          onClick={() => quickRegister(day.key, shift)}
                        >
                          <div className="fw-semibold">{shift.name}</div>
                          <div>{formatShiftRange(shift.startTime, shift.endTime)}</div>
                          <div className="small text-muted">{isLoading ? 'Đang gửi...' : slotStatus.text}</div>
                        </button>
                      );
                    })}
                    {shifts.length === 0 && <div className="small text-muted">Chưa có ca làm</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="table-wrap">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Lịch rảnh đã gửi</div>
                <div className="small text-muted">Trạng thái: PENDING / APPROVED / REJECTED</div>
              </div>
              <button className="btn btn-sm btn-light border" onClick={load}>Tải lại</button>
            </div>
            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead><tr><th>ID</th><th>Ngày</th><th>Ca</th><th>Trạng thái</th><th>Ghi chú</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td>{formatDateVN(r.workDate)}</td>
                      <td>{r.shift?.name} ({formatShiftRange(r.shift?.startTime, r.shift?.endTime)})</td>
                      <td>
                        <span className={`badge rounded-pill ${r.status === 'APPROVED' ? 'text-bg-success' : r.status === 'REJECTED' ? 'text-bg-danger' : 'text-bg-secondary'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>{r.note || '-'}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan="5" className="text-center text-muted">Chưa có đăng ký</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
