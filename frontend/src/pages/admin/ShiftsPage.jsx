import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import PageHeader from '../../components/PageHeader.jsx';
import { formatShiftRange, isValidHHmm, normalizeHHmm } from '../../utils/shiftTime.js';

const initialForm = () => ({
  name: 'Ca mới',
  storeId: '',
  startTime: '08:00',
  endTime: '12:00',
  salaryMultiplier: '1',
  requiredStaff: '1'
});

export default function ShiftsPage() {
  const [rows, setRows] = useState([]);
  const [stores, setStores] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm());

  async function load() {
    try {
      const [shiftRows, storeRows] = await Promise.all([
        api.shifts.list(),
        api.stores.list()
      ]);
      setRows(shiftRows);
      setStores(storeRows || []);
      setForm((prev) => ({
        ...prev,
        storeId: prev.storeId || String(storeRows?.[0]?.id || '')
      }));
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
      name: row.name || '',
      storeId: String(row.store?.id || ''),
      startTime: normalizeHHmm(row.startTime),
      endTime: normalizeHHmm(row.endTime),
      salaryMultiplier: String(row.salaryMultiplier ?? 1),
      requiredStaff: String(row.requiredStaff ?? 1)
    });
  }

  function updateTimeField(field, value) {
    const normalized = value.replace(/[^\d:]/g, '').slice(0, 5);
    setForm((prev) => ({ ...prev, [field]: normalized }));
  }

  async function submitShift(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    const startTime = normalizeHHmm(form.startTime);
    const endTime = normalizeHHmm(form.endTime);
    if (!isValidHHmm(startTime) || !isValidHHmm(endTime)) {
      setError('Giờ phải theo định dạng HH:mm, trong khoảng 00:00 đến 23:59.');
      return;
    }
    if (startTime === endTime) {
      setError('Giờ kết thúc không được trùng giờ bắt đầu.');
      return;
    }
    const requiredStaff = Number(form.requiredStaff);
    if (!Number.isInteger(requiredStaff) || requiredStaff <= 0) {
      setError('Số nhân viên tối đa mỗi ca phải là số nguyên lớn hơn 0.');
      return;
    }
    const storeId = Number(form.storeId);
    if (!storeId) {
      setError('Vui lòng chọn cửa hàng.');
      return;
    }

    const payload = {
      name: form.name,
      store: { id: storeId },
      startTime,
      endTime,
      salaryMultiplier: Number(form.salaryMultiplier),
      requiredStaff
    };

    try {
      if (editingId) {
        await api.shifts.update(editingId, payload);
        setMessage(`Đã cập nhật ca làm #${editingId}`);
      } else {
        await api.shifts.create(payload);
        setMessage('Đã tạo ca làm');
      }
      resetForm();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function removeShift(row) {
    if (!window.confirm(`Xóa ca "${row.name}"?`)) return;
    setError('');
    setMessage('');
    try {
      await api.shifts.remove(row.id);
      setMessage(`Đã xóa ca làm #${row.id}`);
      if (editingId === row.id) resetForm();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <PageHeader title="Quản lý Ca làm" subtitle="CRUD ca làm và hệ số lương" />
      <div className="row g-3 mb-3">
        <div className="col-12 col-xl-5">
          <div className="form-shell">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="fw-semibold">{editingId ? `Cập nhật ca #${editingId}` : 'Tạo ca làm mới'}</div>
              {editingId && <button type="button" className="btn btn-sm btn-light border" onClick={resetForm}>Hủy sửa</button>}
            </div>
            <form className="d-grid gap-2" onSubmit={submitShift}>
              <input
                className="form-control"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Tên ca"
                required
              />
              <div>
                <label className="form-label small">Cửa hàng</label>
                <select
                  className="form-select"
                  value={form.storeId}
                  onChange={(e) => setForm({ ...form, storeId: e.target.value })}
                  required
                >
                  <option value="">Chọn cửa hàng</option>
                  {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small">Bắt đầu</label>
                  <input
                    className="form-control"
                    type="text"
                    inputMode="numeric"
                    placeholder="HH:mm"
                    maxLength={5}
                    value={form.startTime}
                    onChange={(e) => updateTimeField('startTime', e.target.value)}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small">Kết thúc</label>
                  <input
                    className="form-control"
                    type="text"
                    inputMode="numeric"
                    placeholder="HH:mm"
                    maxLength={5}
                    value={form.endTime}
                    onChange={(e) => updateTimeField('endTime', e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-text">
                Định dạng 24h: 00:00 đến 23:59. Hỗ trợ ca qua đêm (ví dụ 23:00 - 05:00).
              </div>
              <div>
                <label className="form-label small">Hệ số lương</label>
                <input
                  className="form-control"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={form.salaryMultiplier}
                  onChange={(e) => setForm({ ...form, salaryMultiplier: e.target.value })}
                  placeholder="Hệ số lương"
                  required
                />
              </div>
              <div>
                <label className="form-label small">Số lượng nhân viên tối đa</label>
                <input
                  className="form-control"
                  type="number"
                  step="1"
                  min="1"
                  value={form.requiredStaff}
                  onChange={(e) => setForm({ ...form, requiredStaff: e.target.value })}
                  placeholder="Số người tối đa trong ca"
                  required
                />
              </div>
              <button className="btn btn-gradient">{editingId ? 'Lưu thay đổi' : 'Tạo ca'}</button>
            </form>
            {message && <div className="alert alert-success mt-2 mb-0">{message}</div>}
          </div>
        </div>
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="table-wrap">
        <div className="panel-section-header d-flex justify-content-between align-items-center">
          <div>
            <div className="fw-semibold">Danh sách ca làm</div>
            <div className="small text-muted">Theo cửa hàng, khung giờ và hệ số lương</div>
          </div>
          <button className="btn btn-sm btn-light border" onClick={load}>Tải lại</button>
        </div>
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên ca</th>
                <th>Cửa hàng</th>
                <th>Khung giờ</th>
                <th>Hệ số</th>
                <th>Số người tối đa</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.name}</td>
                  <td>{r.store?.name || '-'}</td>
                  <td>{formatShiftRange(r.startTime, r.endTime)}</td>
                  <td>{r.salaryMultiplier}</td>
                  <td>{r.requiredStaff}</td>
                  <td>
                    <div className="d-flex gap-1">
                      <button type="button" className="btn btn-sm btn-light border" onClick={() => startEdit(r)}>Sửa</button>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeShift(r)}>Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan="7" className="text-center text-muted">Chưa có dữ liệu</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
