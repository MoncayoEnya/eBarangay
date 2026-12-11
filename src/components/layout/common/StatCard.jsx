// src/components/layout/common/StatCard.jsx
import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * StatCard — unified stat display
 * Uses DesignSystem.css classes only
 */
const StatCard = ({
  title,
  value,
  icon: Icon,
  iconBg = 'icon-bg-primary',
  badge,
  badgeColor = 'badge-primary',
  trend,
  trendLabel,
  subtitle,
  onClick,
}) => {
  const hasTrend  = trend !== undefined && trend !== null;
  const trendUp   = hasTrend && trend > 0;
  const trendDown = hasTrend && trend < 0;
  const trendFlat = hasTrend && trend === 0;

  const trendClass = trendUp
    ? 'badge-success'
    : trendDown
    ? 'badge-danger'
    : 'badge-neutral';

  return (
    <div
      className="stat-card"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      <div className="stat-card-content">
        <div className="stat-card-info">
          <p className="stat-card-label">{title}</p>
          <h3 className="stat-card-value">{value ?? '—'}</h3>

          {hasTrend && (
            <div
              className={`badge ${trendClass}`}
              style={{ marginTop: 8, display: 'inline-flex' }}
            >
              {trendUp   && <TrendingUp  size={11} strokeWidth={2.5} />}
              {trendDown && <TrendingDown size={11} strokeWidth={2.5} />}
              {trendFlat && <Minus        size={11} strokeWidth={2.5} />}
              <span>
                {trendUp ? '+' : ''}{trend}%
                {trendLabel && (
                  <span style={{ fontWeight: 500, opacity: 0.75, marginLeft: 4 }}>
                    {trendLabel}
                  </span>
                )}
              </span>
            </div>
          )}

          {badge && !hasTrend && (
            <div className={`badge ${badgeColor}`} style={{ marginTop: 8, display: 'inline-flex' }}>
              {badge}
            </div>
          )}

          {subtitle && (
            <p style={{
              fontSize: 12,
              color: 'var(--text-muted)',
              fontWeight: 500,
              marginTop: 5,
              lineHeight: 1.4,
            }}>
              {subtitle}
            </p>
          )}
        </div>

        {Icon && (
          <div className={`stat-icon-wrapper ${iconBg}`}>
            <Icon size={22} strokeWidth={2} />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
