import React from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icons';

export default function EmptyState({
  icon = 'search',
  title = 'No items found',
  description = 'There are no records to display at this time.',
  actionText,
  actionLink,
  onAction,
  className = ''
}) {
  return (
    <div className={`empty-state-card ${className}`}>
      <div className="empty-state-icon-circle">
        <Icon name={icon} size={28} />
      </div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{description}</p>
      {actionText && (
        actionLink ? (
          <Link to={actionLink} className="btn btn-primary btn-sm empty-state-btn">
            {actionText}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className="btn btn-primary btn-sm empty-state-btn">
            {actionText}
          </button>
        )
      )}
    </div>
  );
}
