import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function ReportsPage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    try {
      const data = await api.reports.payroll();
      setRows(data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  function exportPayrollCsv() {
    const header = ['User ID', 'Nhân viên', 'Tổng giờ', 'Lương dự kiến'];
    const csvLines = [
      header.map(csvCell).join(','),
      ...rows.map((r) => [r.userId, r.employeeName, r.totalHours, r.estimatedSalary].map(csvCell).join(','))
    ];
    const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMessage(`Đã xuất ${rows.length} dòng báo cáo`);
    setError('');
  }

  const totalHours = rows.reduce((sum, r) => sum + Number(r.totalHours || 0), 0);
  const totalPayroll = rows.reduce((sum, r) => sum + Number(r.estimatedSalary || 0), 0);

  return (
    <div>
      <PageHeader
        title="Thống kê và Tính lương"
        subtitle="Báo cáo lương cơ bản theo dữ liệu chấm công"
        onFilterClick={load}
        onExportClick={exportPayrollCsv}
        filterLabel="Tải lại"
        exportLabel="Xuất CSV"
        disableExport={rows.length === 0}
      />
      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <div className="row g-3 mb-3">
        <div className="col-12 col-md-4"><div className="quick-action"><div className="small text-muted">Nhân viên có dữ liệu lương</div><div className="fw-semibold fs-4">{rows.length}</div></div></div>
        <div className="col-12 col-md-4"><div className="quick-action"><div className="small text-muted">Tổng giờ công</div><div className="fw-semibold fs-4">{totalHours.toFixed(2)}</div></div></div>
        <div className="col-12 col-md-4"><div className="quick-action"><div className="small text-muted">Tổng lương dự kiến</div><div className="fw-semibold fs-4">{totalPayroll.toFixed(2)}</div></div></div>
      </div>
      <div className="table-wrap">
        <table className="table table-hover align-middle mb-0">
          <thead><tr><th>User ID</th><th>Nhân viên</th><th className="text-end">Tổng giờ</th><th className="text-end">Lương dự kiến</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.userId}>
                <td>{r.userId}</td>
                <td>{r.employeeName}</td>
                <td className="text-end">{r.totalHours}</td>
                <td className="text-end">{r.estimatedSalary}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="4" className="text-center text-muted">Chưa có dữ liệu</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
