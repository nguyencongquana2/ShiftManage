const HH_MM_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function addDays(dateKey, days) {
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateVN(dateKey) {
  const [y, m, d] = String(dateKey || '').split('-');
  if (!y || !m || !d) return dateKey || '';
  return `${d}/${m}/${y}`;
}

export function normalizeHHmm(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^\d{2}:\d{2}/.test(raw)) return raw.slice(0, 5);
  return raw;
}

export function isValidHHmm(value) {
  return HH_MM_REGEX.test(normalizeHHmm(value));
}

export function isOvernightTimeRange(startTime, endTime) {
  const start = normalizeHHmm(startTime);
  const end = normalizeHHmm(endTime);
  if (!isValidHHmm(start) || !isValidHHmm(end)) return false;
  return toMinutes(end) < toMinutes(start);
}

export function formatShiftRange(startTime, endTime) {
  const start = normalizeHHmm(startTime) || '--:--';
  const end = normalizeHHmm(endTime) || '--:--';
  const nextDaySuffix = isOvernightTimeRange(start, end) ? ' (+1 ngày)' : '';
  return `${start} - ${end}${nextDaySuffix}`;
}

export function formatShiftDateTimeRange(workDate, startTime, endTime) {
  const start = normalizeHHmm(startTime) || '--:--';
  const end = normalizeHHmm(endTime) || '--:--';
  if (!workDate) return `${start} -> ${end}`;
  const endDate = isOvernightTimeRange(start, end) ? addDays(workDate, 1) : workDate;
  return `${start} ${formatDateVN(workDate)} -> ${end} ${formatDateVN(endDate)}`;
}
