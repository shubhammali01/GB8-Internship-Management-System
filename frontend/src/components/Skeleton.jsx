import React from 'react';

export function Skeleton({ width = '100%', height = '20px', borderRadius = 'var(--radius-sm)', style = {}, className = '' }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{
        width,
        height,
        borderRadius,
        display: 'inline-block',
        ...style
      }}
    />
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="table-skeleton">
      <div style={{ display: 'flex', gap: '16px', padding: '16px 20px', borderBottom: '1px solid var(--color-border-subtle)' }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} width={`${100 / cols}%`} height="18px" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: 'flex', gap: '16px', padding: '16px 20px', borderBottom: '1px solid var(--color-border-subtle)', alignItems: 'center' }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} width={`${100 / cols}%`} height="22px" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 3 }) {
  return (
    <div className="internships-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="internship-card" style={{ gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <Skeleton width="44px" height="44px" borderRadius="10px" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <Skeleton width="60%" height="16px" />
              <Skeleton width="40%" height="12px" />
            </div>
          </div>
          <Skeleton width="80%" height="20px" />
          <Skeleton width="100%" height="40px" />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Skeleton width="60px" height="24px" borderRadius="999px" />
            <Skeleton width="70px" height="24px" borderRadius="999px" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '16px' }}>
            <Skeleton width="30%" height="24px" />
            <Skeleton width="25%" height="32px" borderRadius="8px" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
