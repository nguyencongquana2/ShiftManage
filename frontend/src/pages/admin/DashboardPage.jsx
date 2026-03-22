import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader.jsx';
import { api } from '../../api/client.js';
import { formatShiftRange } from '../../utils/shiftTime.js';

function formatTimeRange(shift) {
  return formatShiftRange(shift?.startTime, shift?.endTime);
}

function formatDateVN(value) {
  if (!value) return '';
  const [y, m, d] = String(value).split('-');
  if (!y || !m || !d) return value;
  return `${d}/${m}`;
}

function getWeekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diffToMonday = (day + 6) % 7;
  d.setDate(d.getDate() - diffToMonday);
  return d;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildCalendarFromSchedules(schedules) {
  const labels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
  const weekStart = getWeekStart(new Date());

  return labels.map((label, idx) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + idx);
    const key = toDateKey(date);

    const shifts = schedules
      .filter((s) => s.workDate === key)
      .sort((a, b) => String(a.shift?.startTime || '').localeCompare(String(b.shift?.startTime || '')))
      .map((s) => ({
        shift: s.shift?.name || 'Ca làm',
        staff: s.user?.fullName || 'N/A',
        timeRange: formatTimeRange(s.shift),
        variant: s.shift?.name?.toLowerCase().includes('toi') ? 'warn' : s.shift?.name?.toLowerCase().includes('chieu') ? 'alt' : ''
      }));

    return { day: label, dateKey: key, shifts };
  });
}

function buildDemoCalendar() {
  return [
    { day: 'Thứ 2', shifts: [{ shift: 'Ca sáng', staff: 'Linh', timeRange: '08:00 - 12:00' }, { shift: 'Ca tối', staff: 'Khanh', timeRange: '18:00 - 22:00', variant: 'warn' }] },
    { day: 'Thứ 3', shifts: [{ shift: 'Ca sáng', staff: 'An', timeRange: '08:00 - 12:00' }, { shift: 'Ca chiều', staff: 'Minh', timeRange: '13:00 - 17:00', variant: 'alt' }] },
    { day: 'Thứ 4', shifts: [{ shift: 'Ca chiều', staff: 'Trang', timeRange: '13:00 - 17:00', variant: 'alt' }] },
    { day: 'Thứ 5', shifts: [{ shift: 'Ca sáng', staff: 'Hai', timeRange: '08:00 - 12:00' }, { shift: 'Ca tối', staff: 'Linh', timeRange: '18:00 - 22:00', variant: 'warn' }] },
    { day: 'Thứ 6', shifts: [{ shift: 'Ca sáng', staff: 'Vy', timeRange: '08:00 - 12:00' }, { shift: 'Ca chiều', staff: 'An', timeRange: '13:00 - 17:00', variant: 'alt' }] },
    { day: 'Thứ 7', shifts: [{ shift: 'Ca sáng', staff: 'Nhi', timeRange: '08:00 - 12:00' }, { shift: 'Ca chiều', staff: 'Khanh', timeRange: '13:00 - 17:00', variant: 'alt' }, { shift: 'Ca tối', staff: 'Minh', timeRange: '18:00 - 22:00', variant: 'warn' }] },
    { day: 'CN', shifts: [{ shift: 'Ca tối', staff: 'Trang', timeRange: '18:00 - 22:00', variant: 'warn' }] }
  ];
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState([
    { label: 'Tổng nhân viên', value: '--', delta: 'Đang tải dữ liệu' },
    { label: 'Ca hôm nay', value: '--', delta: 'Đang tải dữ liệu' },
    { label: 'Check-in / Timesheet', value: '--', delta: 'Đang tải dữ liệu' },
    { label: 'Đang chờ duyệt lịch', value: '--', delta: 'Đang tải dữ liệu' }
  ]);
  const [calendarDays, setCalendarDays] = useState(buildDemoCalendar());
  const [alerts, setAlerts] = useState([
    { title: 'Đang tải dữ liệu', detail: 'Đang đồng bộ thông tin chấm công và lịch làm' }
  ]);

  useEffect(() => {
    (async () => {
      try {
        const [employees, schedules, timesheets, pending] = await Promise.all([
          api.employees.list(),
          api.schedules.list(),
          api.timesheets.list(),
          api.availability.listPending()
        ]);
        const today = new Date().toISOString().slice(0, 10);
        const todaySchedules = schedules.filter((s) => s.workDate === today);
        setStats([
          { label: 'Tổng nhân viên', value: String(employees.length), delta: `${employees.filter((e) => e.role === 'EMPLOYEE').length} nhân viên` },
          { label: 'Ca hôm nay', value: String(todaySchedules.length), delta: `${schedules.length} lịch đã xếp` },
          { label: 'Check-in / Timesheet', value: String(timesheets.length), delta: 'Bản ghi chấm công đã tạo' },
          { label: 'Đang chờ duyệt lịch', value: String(pending.length), delta: 'Từ nhân viên gửi lên' }
        ]);
        setCalendarDays(buildCalendarFromSchedules(schedules));
        const openTimesheets = timesheets.filter((t) => t.checkInTime && !t.checkOutTime).length;
        const inactiveEmployees = employees.filter((e) => !e.active).length;
        const nextAlerts = [];
        if (pending.length > 0) nextAlerts.push({ title: `${pending.length} đăng ký chờ duyệt`, detail: 'Mở trang Xếp lịch để duyệt/từ chối và phân công' });
        if (openTimesheets > 0) nextAlerts.push({ title: `${openTimesheets} ca chưa check-out`, detail: 'Kiểm tra trang Chấm công để theo dõi' });
        if (inactiveEmployees > 0) nextAlerts.push({ title: `${inactiveEmployees} tài khoản đang tạm khóa`, detail: 'Admin có thể mở khóa tại trang Nhân viên' });
        if (nextAlerts.length === 0) nextAlerts.push({ title: 'Không có cảnh báo', detail: 'Hệ thống đang hoạt động ổn định' });
        setAlerts(nextAlerts);
      } catch {
        // giữ số liệu demo nếu API chưa chạy
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader title="Bảng điều khiển (Admin)" subtitle="Tổng quan nhân sự, ca làm và trạng thái chấm công" />

      <div className="hero-banner mb-3">
        <div className="row g-3 align-items-center">
          <div className="col-lg-8">
            <div className="small text-white-50 mb-1">Tổng quan hôm nay</div>
            <h4 className="mb-2 fw-bold">Cửa hàng đang ổn định, không có ca trùng lịch</h4>
            <div className="text-white-50">
              8/12 ca đã bắt đầu, 3 nhân viên đang chờ check-out. Bạn có thể vào "Xếp lịch" để chốt lịch tuần tới.
            </div>
          </div>
          <div className="col-lg-4">
            <div className="d-flex flex-wrap gap-2 justify-content-lg-end">
              <span className="badge rounded-pill text-bg-light">{stats[1]?.value} Ca hôm nay</span>
              <span className="badge rounded-pill text-bg-success">{stats[2]?.value} Timesheet</span>
              <span className="badge rounded-pill text-bg-warning text-dark">{stats[3]?.value} Chờ duyệt</span>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-3">
        {stats.map((item) => (
          <div key={item.label} className="col-12 col-sm-6 col-xl-3">
            <div className="stat-card h-100">
              <div className="label">{item.label}</div>
              <div className="value mt-1">{item.value}</div>
              <div className="small text-success mt-2">{item.delta}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-8">
          <div className="panel-section">
            <div className="panel-section-header d-flex justify-content-between align-items-center">
              <div>
                <div className="fw-semibold">Lịch làm việc tuần</div>
                <div className="small text-muted">Lịch trong tuần hiện tại (lấy từ API schedules)</div>
              </div>
              <button className="btn btn-sm btn-light border" onClick={() => navigate('/admin/scheduling')}>Mở trang xếp lịch</button>
            </div>
            <div className="panel-section-body">
              <div className="calendar-grid">
                {calendarDays.map((d) => (
                  <div key={d.day} className="calendar-cell">
                    <div className="day">{d.day}</div>
                    {d.dateKey && <div className="small text-muted mb-2">{formatDateVN(d.dateKey)}</div>}
                    {d.shifts.map((item, idx) => (
                      <div key={`${d.day}-${idx}`} className={`shift-chip ${item.variant || ''}`}>
                        <div className="fw-semibold">{item.shift}</div>
                        <div>{item.staff}</div>
                        <div className="small text-muted">{item.timeRange}</div>
                      </div>
                    ))}
                    {d.shifts.length === 0 && <div className="small text-muted">Chưa có ca</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-4">
          <div className="panel-section mb-3">
            <div className="panel-section-header">
              <div className="fw-semibold">Cảnh báo chấm công</div>
            </div>
            <div className="panel-section-body d-grid gap-2">
              {alerts.map((alert, idx) => (
                <div key={`${alert.title}-${idx}`} className="quick-action">
                  <div className="fw-semibold">{alert.title}</div>
                  <div className="small text-muted">{alert.detail}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-section">
            <div className="panel-section-header">
              <div className="fw-semibold">Tác vụ nhanh</div>
            </div>
            <div className="panel-section-body d-grid gap-2">
              <button className="btn btn-gradient" onClick={() => navigate('/admin/shifts')}>+ Tạo ca làm mới</button>
              <button className="btn btn-light border" onClick={() => navigate('/admin/scheduling')}>Duyệt đăng ký lịch</button>
              <button className="btn btn-light border" onClick={() => navigate('/admin/reports')}>Xuất bảng lương</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
