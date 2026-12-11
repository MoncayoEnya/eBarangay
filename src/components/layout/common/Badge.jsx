// src/components/layout/common/Badge.jsx
import React from 'react';

/**
 * Badge — status / label pill
 * Maps semantic color names to DesignSystem.css badge classes
 */
function Badge({ children, color = 'primary', size = 'md' }) {
  const colorClass = {
    blue:    'badge-primary',
    primary: 'badge-primary',
    green:   'badge-success',
    success: 'badge-success',
    red:     'badge-danger',
    danger:  'badge-danger',
    orange:  'badge-warning',
    warning: 'badge-warning',
    purple:  'badge-info',
    info:    'badge-info',
    gray:    'badge-neutral',
    neutral: 'badge-neutral',
  }[color] || 'badge-neutral';

  const sizeStyle = {
    sm: { fontSize: 10.5, padding: '2px 8px' },
    md: { fontSize: 11.5, padding: '3px 10px' },
    lg: { fontSize: 12.5, padding: '4px 13px' },
  }[size] || {};

  return (
    <span className={`badge ${colorClass}`} style={sizeStyle}>
      {children}
    </span>
  );
}

export default Badge;
