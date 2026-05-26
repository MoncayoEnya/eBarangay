// src/components/layout/common/PageTabs.jsx
import React from 'react';

/**
 * Unified horizontal tab bar used across all pages.
 * Props:
 *   tabs   – [{ id, label, icon?: LucideComponent, badge?: number|string }]
 *   active – currently active tab id
 *   onChange – (id) => void
 *   style  – extra inline styles on the wrapper
 */
export default function PageTabs({ tabs = [], active, onChange, style = {} }) {
  return (
    <div className="page-tabs-bar" style={style}>
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            className={`page-tab-btn${isActive ? ' active' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            {Icon && <Icon size={14} strokeWidth={isActive ? 2.2 : 1.8} />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span className={`page-tab-badge${isActive ? ' active' : ''}`}>
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
