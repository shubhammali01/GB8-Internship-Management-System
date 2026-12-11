import React from 'react';

export default function Badge({ status, text }) {
  const s = (status || '').toLowerCase();

  let className = 'badge-neutral';
  let label = text || status;

  if (['active', 'approved', 'completed'].includes(s)) {
    className = 'badge-success';
  } else if (['pending', 'ongoing'].includes(s)) {
    className = 'badge-warning';
  } else if (['rejected', 'inactive'].includes(s)) {
    className = 'badge-danger';
  }

  // Capitalize display label
  if (!text && status) {
    label = status.charAt(0).toUpperCase() + status.slice(1);
  }

  return (
    <span className={`badge ${className}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
      {label}
    </span>
  );
}
