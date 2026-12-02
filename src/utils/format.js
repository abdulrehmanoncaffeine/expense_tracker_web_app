const pad = (n) => String(n).padStart(2, '0');

export function formatMoney(amount, currency = '$', decimals = 2) {
  const n = Number(amount) || 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const parts = abs.toFixed(decimals).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatted = decimals > 0 ? parts.join('.') : parts[0];
  return `${sign}${currency}${formatted}`;
}

// Local-time YYYY-MM-DD (toISOString() is UTC and gives the wrong day/month
// for people ahead of UTC, e.g. Pakistan between midnight and 5am).
export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function currentMonth() {
  return todayISO().slice(0, 7); // YYYY-MM
}

export function addMonths(yyyyMM, delta) {
  const [y, m] = yyyyMM.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(yyyyMM) {
  const [y, m] = yyyyMM.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function formatDateDisplay(isoDate) {
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function monthLabel(yyyyMM) {
  const [y, m] = yyyyMM.split('-');
  const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
}