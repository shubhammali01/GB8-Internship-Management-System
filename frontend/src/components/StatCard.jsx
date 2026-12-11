import React from 'react';
import Icon from './Icons';

export default function StatCard({ label, value, icon, accent = 'blue' }) {
  const accentColors = {
    blue: { bg: 'rgba(37, 99, 235, 0.1)', color: '#2563EB' },
    green: { bg: 'rgba(16, 185, 129, 0.1)', color: '#10B981' },
    amber: { bg: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B' },
    purple: { bg: 'rgba(139, 92, 246, 0.1)', color: '#8B5CF6' },
  };

  const style = accentColors[accent] || accentColors.blue;

  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <Icon name={icon} size={20} />;
    }
    return icon;
  };

  return (
    <div className="kpi-card">
      <div className="kpi-header">
        <span className="kpi-label">{label}</span>
        {icon && (
          <div className="kpi-icon" style={{ backgroundColor: style.bg, color: style.color }}>
            {renderIcon()}
          </div>
        )}
      </div>
      <div className="kpi-val">{value ?? 0}</div>
    </div>
  );
}
