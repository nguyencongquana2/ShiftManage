import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/PageHeader.jsx';
import { api } from '../../api/client.js';
import { getCurrentUser } from '../../utils/session.js';
import { formatShiftDateTimeRange } from '../../utils/shiftTime.js';

function formatDateTimeVN(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(date);
}

function formatMoney(value) {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount)) return '0';
  return amount.toLocaleString('vi-VN');
}

function formatHours(value) {
  const hours = Number(value || 0);
  if (!Number.isFinite(hours)) return '0.00';
  return hours.toFixed(2);
}

export default function ProfilePage() {
  const currentUser = getCurrentUser();
  const userId = Number(currentUser?.userId || 0);

  const [profile, setProfile] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    if (!userId) {
      setError('Không tìm thấy thông tin người dùng đăng nhập.');
      setProfile(null);
      setSchedules([]);
      setTimesheets([]);
      return;
    }

    setLoading(true);
    try {
      const [me, scheduleList, allTimesheets] = await Promise.all([
        api.auth.me(),
        api.schedules.listByUser(userId),
        api.timesheets.list()
      ]);

      const myTimesheets = (allTimesheets || []).filter((item) => {
        const ownerId = Number(item?.schedule?.user?.id || 0);
        return ownerId === 0 || ownerId === userId;
      });

      setProfile(me);
      setSchedules(scheduleList || []);
      setTimesheets(myTimesheets);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [userId]);

  const timesheetByScheduleId = useMemo(() => {
    const map = new Map();
    for (const item of timesheets) {
      const scheduleId = Number(item?.schedule?.id || 0);
      if (scheduleId > 0) map.set(scheduleId, item);
    }
    return map;
  }, [timesheets]);

  const historyRows = useMemo(() => {
    return schedules
      .map((schedule) => {
        const timesheet = timesheetByScheduleId.get(Number(schedule.id));
        const workedHours = Number(timesheet?.workedHours || 0);
        const salaryMultiplier = Number(schedule?.shift?.salaryMultiplier || 1);
        const hourlyRate = Number(profile?.hourlyRate || 0);
        const estimatedMoney = workedHours * hourlyRate * salaryMultiplier;

        return {
          id: schedule.id,
          workDate: schedule.workDate,
          shiftName: `${schedule?.shift?.name || '-'}${schedule?.shift?.store?.name ? ` - ${schedule.shift.store.name}` : ''}`,
          dateTimeRange: formatShiftDateTimeRange(schedule.workDate, schedule?.shift?.startTime, schedule?.shift?.endTime),
          checkInTime: timesheet?.checkInTime || '',
          checkOutTime: timesheet?.checkOutTime || '',
          workedHours,
          estimatedMoney,
          note: timesheet?.note || schedule?.note || '',
          status: timesheet?.checkOutTime ? 'DONE' : timesheet?.checkInTime ? 'IN_PROGRESS' : 'ASSIGNED'
        };
      })
      .sort((a, b) => `${b.workDate}-${b.id}`.localeCompare(`${a.workDate}-${a.id}`));
  }, [schedules, timesheetByScheduleId, profile?.hourlyRate]);

  const summary = useMemo(() => {
    const assignedCount = schedules.length;
    const checkedInCount = timesheets.filter((item) => item?.checkInTime).length;
    const checkedOutCount = timesheets.filter((item) => item?.checkOutTime).length;
    const totalHours = timesheets.reduce((sum, item) => sum + Number(item?.workedHours || 0), 0);
    const totalMoney = historyRows.reduce((sum, item) => sum + Number(item.estimatedMoney || 0), 0);
    return { assignedCount, checkedInCount, checkedOutCount, totalHours, totalMoney };
  }, [schedules.length, timesheets, historyRows]);

  return (
    <div>
      <PageHeader title="Trang cá nhân" subtitle="Thông tin tài khoản và lịch sử làm việc" />
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="row g-3 mb-3">
        <div className="col-12 col-lg-5">
          <div className="form-shell h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="fw-semibold">Thông tin tài khoản</div>
              <button type="button" className="btn btn-sm btn-light border" onClick={load} disabled={loading}>
                {loading ? 'Đang tải...' : 'Tải lại'}
              </button>
            </div>
            <div className="d-grid gap-2">
              <div><span className="text-muted">Họ tên:</span> <span className="fw-semibold">{profile?.fullName || currentUser?.fullName || '-'}</span></div>
              <div><span className="text-muted">Username:</span> <span className="fw-semibold">{profile?.username || currentUser?.username || '-'}</span></div>
              <div><span className="text-muted">Vai trò:</span> <span className="badge rounded-pill text-bg-secondary">{profile?.role || currentUser?.role || '-'}</span></div>
              <div><span className="text-muted">Lương giờ:</span> <span className="fw-semibold">{formatMoney(profile?.hourlyRate || 0)}</span></div>
              <div><span className="text-muted">Số điện thoại:</span> {profile?.phone || '-'}</div>
              <div><span className="text-muted">Email:</span> {profile?.email || '-'}</div>
              <div>
                <span className="text-muted">Trạng thái tài khoản:</span>{' '}
                <span className={`badge rounded-pill ${profile?.active === false ? 'text-bg-warning text-dark' : 'text-bg-success'}`}>
                  {profile?.active === false ? 'INACTIVE' : 'ACTIVE'}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-7">
          <div className="panel-section h-100">
            <div className="panel-section-header">
              <div className="fw-semibold">Tổng quan công việc</div>
            </div>
            <div className="panel-section-body">
              <div className="row g-2">
                <div className="col-6 col-md-4"><div className="quick-action"><div className="small text-muted">Ca được xếp</div><div className="fw-bold fs-5">{summary.assignedCount}</div></div></div>
                <div className="col-6 col-md-4"><div className="quick-action"><div className="small text-muted">Đã check-in</div><div className="fw-bold fs-5">{summary.checkedInCount}</div></div></div>
                <div className="col-6 col-md-4"><div className="quick-action"><div className="small text-muted">Đã check-out</div><div className="fw-bold fs-5">{summary.checkedOutCount}</div></div></div>
                <div className="col-6 col-md-6"><div className="quick-action"><div className="small text-muted">Tổng giờ làm</div><div className="fw-bold fs-5">{formatHours(summary.totalHours)}</div></div></div>
                <div className="col-6 col-md-6"><div className="quick-action"><div className="small text-muted">Lương dự kiến</div><div className="fw-bold fs-5">{formatMoney(summary.totalMoney)}</div></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <div className="panel-section-header d-flex justify-content-between align-items-center">
          <div>
            <div className="fw-semibold">Lịch sử làm việc</div>
            <div className="small text-muted">Tổng hợp từ lịch đã xếp và dữ liệu chấm công</div>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Ca</th>
                <th>Thời gian (kèm ngày)</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Giờ công</th>
                <th>Lương dự kiến</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {historyRows.map((item) => (
                <tr key={item.id}>
                  <td>{item.workDate}</td>
                  <td>{item.shiftName}</td>
                  <td>{item.dateTimeRange}</td>
                  <td>{formatDateTimeVN(item.checkInTime)}</td>
                  <td>{formatDateTimeVN(item.checkOutTime)}</td>
                  <td>{formatHours(item.workedHours)}</td>
                  <td>{formatMoney(item.estimatedMoney)}</td>
                  <td>
                    <span className={`badge rounded-pill ${item.status === 'DONE' ? 'text-bg-success' : item.status === 'IN_PROGRESS' ? 'text-bg-warning text-dark' : 'text-bg-secondary'}`}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
              {historyRows.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center text-muted">Chưa có dữ liệu lịch sử</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
