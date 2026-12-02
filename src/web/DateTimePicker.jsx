import React from 'react';

const pad = (n) => String(n).padStart(2, '0');

// Local-time formatting. The old version used toISOString() (UTC), which
// showed the previous day for anyone ahead of UTC.
function toInputDate(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function DateTimePicker({
  value, onChange, minimumDate, maximumDate, style, mode, display, ...props
}) {
  return (
    <input
      type="date"
      value={toInputDate(value)}
      min={toInputDate(minimumDate)}
      max={toInputDate(maximumDate)}
      onChange={(e) => {
        const v = e.target.value;
        // Local NOON (not midnight) so screens that still call
        // toISOString().slice(0, 10) get the correct calendar day in any timezone.
        onChange?.(e, v ? new Date(`${v}T12:00:00`) : undefined);
      }}
      style={{ width: '100%', minHeight: 42, borderRadius: 12, border: '1px solid #777', padding: '0 12px', fontSize: 15, ...(style || {}) }}
      {...props}
    />
  );
}