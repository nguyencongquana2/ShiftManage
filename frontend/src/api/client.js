import { getCurrentUser } from '../utils/session.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api').replace(/\/$/, '');

function getErrorMessage(payload) {
  if (!payload) return 'Yêu cầu thất bại';
  if (typeof payload === 'string') return payload;
  if (Array.isArray(payload)) return payload.join(', ');
  if (typeof payload === 'object') {
    const values = Object.values(payload).filter(Boolean);
    if (values.length) return values.join(' | ');
  }
  return 'Yêu cầu thất bại';
}

async function request(path, options = {}) {
  let response;
  try {
    const hasBody = options.body !== undefined && options.body !== null;
    const currentUser = getCurrentUser();
    const authHeaders = currentUser?.token ? { Authorization: `Bearer ${currentUser.token}` } : {};
    response = await fetch(`${API_BASE}${path}`, {
      headers: { ...(hasBody ? { 'Content-Type': 'application/json' } : {}), ...authHeaders, ...(options.headers || {}) },
      ...options
    });
  } catch {
    throw new Error('Không kết nối được backend (kiểm tra server port 8080 / CORS).');
  }
  const contentType = response.headers.get('content-type') || '';
  const raw = response.status === 204 ? '' : await response.text();
  let payload = raw;
  if (contentType.includes('application/json') && raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = raw;
    }
  }
  if (!response.ok) throw new Error(getErrorMessage(payload));
  return payload;
}

export const api = {
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  auth: {
    me: () => request('/auth/me')
  },
  stores: {
    list: () => request('/stores')
  },
  employees: {
    list: () => request('/admin/employees'),
    create: (data) => request('/admin/employees', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/admin/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/admin/employees/${id}`, { method: 'DELETE' })
  },
  shifts: {
    list: () => request('/shifts'),
    create: (data) => request('/shifts', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/shifts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/shifts/${id}`, { method: 'DELETE' })
  },
  availability: {
    list: () => request('/availability'),
    listByUser: (userId) => request(`/availability/user/${userId}`),
    listPending: () => request('/availability/pending'),
    create: (data) => request('/availability', { method: 'POST', body: JSON.stringify(data) }),
    updateStatus: (id, status) => request(`/availability/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) })
  },
  schedules: {
    list: () => request('/schedules'),
    listByUser: (userId) => request(`/schedules/user/${userId}`),
    assign: (data) => request('/schedules', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => request(`/schedules/${id}`, { method: 'DELETE' })
  },
  timesheets: {
    list: () => request('/timesheets'),
    checkIn: (data) => request('/timesheets/check-in', { method: 'POST', body: JSON.stringify(data) }),
    checkOut: (data) => request('/timesheets/check-out', { method: 'POST', body: JSON.stringify(data) })
  },
  reports: { payroll: () => request('/reports/payroll') }
};
