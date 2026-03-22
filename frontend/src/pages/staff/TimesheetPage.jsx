import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { getCurrentUser } from '../../utils/session.js';
import { formatShiftDateTimeRange } from '../../utils/shiftTime.js';

function formatDateTimeVN(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}

function formatGps(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return '-';
  return `${lat}, ${lng}`;
}

function formatMarkStatus(status) {
  if (!status) return '-';
  if (status === 'ON_TIME') return 'Đúng giờ';
  if (status === 'LATE') return 'Đi trễ';
  if (status === 'EARLY') return 'Về sớm';
  if (status === 'OVERTIME') return 'Tăng ca';
  return status;
}

function markStatusClass(status) {
  if (status === 'ON_TIME') return 'text-bg-success';
  if (status === 'LATE') return 'text-bg-danger';
  if (status === 'EARLY') return 'text-bg-warning';
  if (status === 'OVERTIME') return 'text-bg-info';
  return 'text-bg-secondary';
}

export default function TimesheetPage() {
  const currentUser = getCurrentUser();
  const fixedUserId = String(currentUser?.userId || '');
  const [scheduleId, setScheduleId] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [message, setMessage] = useState('');
  const [lastAction, setLastAction] = useState('');
  const [gpsText, setGpsText] = useState('');
  const [loadingGps, setLoadingGps] = useState(false);
  const activeUserId = Number(fixedUserId);

  async function loadData(resetMessage = false) {
    if (!activeUserId) {
      setSchedules([]);
      setTimesheets([]);
      setScheduleId('');
      return;
    }
    try {
      const [scheduleList, timesheetList] = await Promise.all([
        api.schedules.listByUser(activeUserId),
        api.timesheets.list()
      ]);

      setSchedules(scheduleList || []);
      setTimesheets(timesheetList || []);
      setScheduleId((prev) => {
        if (prev && (scheduleList || []).some((s) => String(s.id) === String(prev))) return prev;
        return scheduleList && scheduleList[0] ? String(scheduleList[0].id) : '';
      });
      if (resetMessage) setMessage('');
    } catch (e) {
      setMessage(e.message);
    }
  }

  useEffect(() => {
    loadData(true);
  }, [activeUserId]);

  function readCurrentPosition() {
    if (!navigator.geolocation) {
      return Promise.reject(new Error('Trình duyệt không hỗ trợ GPS.'));
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  }

  async function captureGps() {
    setLoadingGps(true);
    try {
      const position = await readCurrentPosition();
      const latitude = Number(position.coords.latitude.toFixed(7));
      const longitude = Number(position.coords.longitude.toFixed(7));
      const accuracyMeters = Number(position.coords.accuracy.toFixed(2));
      if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) {
        throw new Error('Không đọc được độ chính xác GPS.');
      }
      setGpsText(`GPS: ${latitude}, ${longitude} (độ chính xác +/- ${Math.round(accuracyMeters)} m)`);
      return { latitude, longitude, accuracyMeters };
    } catch (e) {
      if (typeof e?.code === 'number') {
        if (e.code === 1) throw new Error('Bạn chưa cấp quyền GPS cho trình duyệt.');
        if (e.code === 2) throw new Error('Không lấy được vị trí GPS hiện tại.');
        if (e.code === 3) throw new Error('Lấy vị trí GPS bị timeout, vui lòng thử lại.');
      }
      throw new Error(e?.message || 'Không lấy được vị trí GPS.');
    } finally {
      setLoadingGps(false);
    }
  }

  const checkIn = async () => {
    try {
      const targetScheduleId = Number(scheduleId);
      if (!targetScheduleId) {
        setMessage('Vui lòng chọn schedule hợp lệ.');
        return;
      }
      const gps = await captureGps();
      const r = await api.timesheets.checkIn({
        scheduleId: targetScheduleId,
        latitude: gps.latitude,
        longitude: gps.longitude,
        accuracyMeters: gps.accuracyMeters
      });
      setMessage(`Check-in thành công: ${r.checkInTime}`);
      setLastAction('in');
      await loadData();
    } catch (e) {
      setMessage(e.message);
    }
  };

  const checkOut = async () => {
    try {
      const targetScheduleId = Number(scheduleId);
      if (!targetScheduleId) {
        setMessage('Vui lòng chọn schedule hợp lệ.');
        return;
      }
      const gps = await captureGps();
      const r = await api.timesheets.checkOut({
        scheduleId: targetScheduleId,
        latitude: gps.latitude,
        longitude: gps.longitude,
        accuracyMeters: gps.accuracyMeters
      });
      setMessage(`Check-out thành công. Tổng giờ: ${r.workedHours ?? 0}`);
      setLastAction('out');
      await loadData();
    } catch (e) {
      setMessage(e.message);
    }
  };

  const timesheetMapByScheduleId = new Map();
  for (const item of timesheets) {
    const sid = Number(item?.schedule?.id || 0);
    if (!sid) continue;
    timesheetMapByScheduleId.set(sid, item);
  }

  const selectedTimesheet = timesheetMapByScheduleId.get(Number(scheduleId));
  const hasCheckedIn = Boolean(selectedTimesheet?.checkInTime);
  const hasCheckedOut = Boolean(selectedTimesheet?.checkOutTime);
  const canCheckIn = Boolean(scheduleId) && !hasCheckedIn;
  const canCheckOut = Boolean(scheduleId) && hasCheckedIn && !hasCheckedOut;
  const historyRows = [...timesheets].sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

  return (
    <div>
      <PageHeader title="Chấm công" subtitle="Check-in / Check-out qua giao diện" />
      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="timesheet-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <div className="fw-semibold">Thao tác chấm công</div>
                <div className="small text-muted">Dùng cho nhân viên check-in khi vào ca và check-out khi kết thúc</div>
              </div>
              <span className="badge-soft">Trực tiếp</span>
            </div>
            <div className="row g-2 align-items-end">
              <div className="col-md-4">
                <label className="form-label">Nhân viên</label>
                <input className="form-control" value={`${currentUser?.fullName || ''} (${currentUser?.username || ''})`} readOnly />
              </div>
              <div className="col-md-4">
                <label className="form-label">Ca đã xếp (Schedule)</label>
                <select className="form-select form-select-lg" value={scheduleId} onChange={(e) => setScheduleId(e.target.value)}>
                  {schedules.length === 0 && <option value="">Không có schedule</option>}
                  {schedules.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} - {s.shift?.name} - {s.shift?.store?.name || 'Chưa gán cửa hàng'} - {formatShiftDateTimeRange(s.workDate, s.shift?.startTime, s.shift?.endTime)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-4">
                {canCheckIn && (
                  <button className="btn btn-success btn-lg w-100" disabled={loadingGps} onClick={checkIn}>
                    {loadingGps ? 'Đang lấy GPS...' : 'Check-in'}
                  </button>
                )}
                {canCheckOut && (
                  <button className="btn btn-warning btn-lg w-100" disabled={loadingGps} onClick={checkOut}>
                    {loadingGps ? 'Đang lấy GPS...' : 'Check-out'}
                  </button>
                )}
                {!canCheckIn && !canCheckOut && (
                  <div className="alert alert-success py-2 mb-0">
                    {scheduleId ? 'Ca này đã check-out.' : 'Chưa có schedule để chấm công.'}
                  </div>
                )}
              </div>
            </div>
            {gpsText && <div className="small text-muted mt-2">{gpsText}</div>}
            {scheduleId && (
              <div className="small text-muted mt-2">
                Trạng thái ca đang chọn: {canCheckIn ? 'Chưa check-in' : canCheckOut ? 'Đã check-in, chờ check-out' : 'Đã hoàn tất check-out'}
              </div>
            )}
            {message && (
              <div className={`alert mt-3 mb-0 ${lastAction === 'out' ? 'alert-warning' : 'alert-info'}`}>
                {message}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="panel-section h-100">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div className="fw-semibold">Hướng dẫn sử dụng</div>
              <button type="button" className="btn btn-sm btn-light border" onClick={() => loadData()}>
                Tải lại
              </button>
            </div>
            <div className="panel-section-body d-grid gap-2">
              <div className="quick-action">
                <div className="fw-semibold">1. Xem lịch đã duyệt</div>
                <div className="small text-muted">Lấy `scheduleId` từ trang "Lịch cá nhân"</div>
              </div>
              <div className="quick-action">
                <div className="fw-semibold">Danh sách schedule tải được</div>
                <div className="small text-muted">{schedules.length} ca cho user #{fixedUserId}</div>
              </div>
              <div className="quick-action">
                <div className="fw-semibold">2. Check-in đầu ca</div>
                <div className="small text-muted">Chỉ được check-in sớm nhất 60 phút trước giờ bắt đầu ca, GPS phải nằm trong bán kính và độ chính xác đạt ngưỡng</div>
              </div>
              <div className="quick-action">
                <div className="fw-semibold">3. Check-out cuối ca</div>
                <div className="small text-muted">Check-out cũng cần GPS hợp lệ, hệ thống đánh dấu về sớm/đúng giờ/tăng ca</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="table-wrap">
            <div className="panel-section-header">
              <div>
                <div className="fw-semibold">Lịch sử check-in / check-out</div>
                <div className="small text-muted">Hiển thị các lần chấm công theo schedule</div>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Schedule</th>
                    <th>Check-in</th>
                    <th>Check-out</th>
                    <th>Tổng giờ</th>
                    <th>Trang thai</th>
                    <th>GPS in</th>
                    <th>GPS out</th>
                  </tr>
                </thead>
                <tbody>
                  {historyRows.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>
                        #{item.schedule?.id} - {item.schedule?.shift?.name}
                        <div className="small text-muted">{item.schedule?.shift?.store?.name || 'Chưa gán cửa hàng'}</div>
                        <div className="small text-muted">
                          {formatShiftDateTimeRange(item.schedule?.workDate, item.schedule?.shift?.startTime, item.schedule?.shift?.endTime)}
                        </div>
                      </td>
                      <td>{formatDateTimeVN(item.checkInTime)}</td>
                      <td>{formatDateTimeVN(item.checkOutTime)}</td>
                      <td>{item.workedHours ?? '-'}</td>
                      <td>
                        <div className={`badge rounded-pill ${markStatusClass(item.checkInStatus)}`}>IN: {formatMarkStatus(item.checkInStatus)}</div>
                        <div className={`badge rounded-pill mt-1 ${markStatusClass(item.checkOutStatus)}`}>OUT: {formatMarkStatus(item.checkOutStatus)}</div>
                      </td>
                      <td>
                        <div>{formatGps(item.checkInLatitude, item.checkInLongitude)}</div>
                        <div className="small text-muted">Sai số: {item.checkInAccuracyMeters ?? '-'} m</div>
                      </td>
                      <td>
                        <div>{formatGps(item.checkOutLatitude, item.checkOutLongitude)}</div>
                        <div className="small text-muted">Sai số: {item.checkOutAccuracyMeters ?? '-'} m</div>
                      </td>
                    </tr>
                  ))}
                  {historyRows.length === 0 && (
                    <tr>
                      <td colSpan="8" className="text-center text-muted">Chưa có lịch sử chấm công</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
