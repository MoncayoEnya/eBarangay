// src/components/layout/common/StyledModal.jsx
// Shared modal shell — uses DesignSystem.css classes
import React from 'react';
import { X, AlertCircle } from 'lucide-react';

/**
 * StyledModal
 * @param {boolean}        isOpen
 * @param {function}       onClose
 * @param {string}         title
 * @param {string}         subtitle
 * @param {ReactComponent} icon         — lucide icon component
 * @param {string}         gradient     — CSS gradient (overrides default)
 * @param {number}         maxWidth     — default 560
 * @param {string}         errorMsg     — shows error banner if set
 * @param {ReactNode}      footer       — replaces default footer
 * @param {boolean}        saving
 * @param {string}         saveLabel
 * @param {function}       onSave
 * @param {ReactNode}      children
 */
export default function StyledModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  gradient,
  maxWidth = 560,
  errorMsg,
  footer,
  saving,
  saveLabel = 'Save',
  onSave,
  children,
}) {
  if (!isOpen) return null;

  const headerStyle = gradient
    ? { background: gradient }
    : undefined;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-shell"
        style={{ maxWidth }}
        onClick={e => e.stopPropagation()}
      >
        {/* Gradient Header */}
        <div className="modal-header-gradient" style={headerStyle}>
          <div className="modal-header-inner">
            <div className="modal-header-left">
              {Icon && (
                <div className="modal-header-icon">
                  <Icon size={20} color="#fff" strokeWidth={2} />
                </div>
              )}
              <div>
                <h2 className="modal-header-title">{title}</h2>
                {subtitle && (
                  <p className="modal-header-sub">{subtitle}</p>
                )}
              </div>
            </div>
            <button
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="modal-body">
          {errorMsg && (
            <div className="error-banner">
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              {errorMsg}
            </div>
          )}
          {children}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          {footer || (
            <>
              <button
                className="btn btn-secondary btn-md"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              {onSave && (
                <button
                  className="btn btn-primary btn-md"
                  onClick={onSave}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : saveLabel}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Inline form-group helper */
export function FG({ label, required, hint, error, children, half }) {
  return (
    <div
      className="form-group"
      style={half ? { flex: 1, minWidth: 0 } : undefined}
    >
      <label className="form-label">
        {label}
        {required && (
          <span style={{ color: 'var(--danger)', marginLeft: 2 }}>*</span>
        )}
      </label>
      {children}
      {hint && !error && <span className="form-hint">{hint}</span>}
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

/** Two-column grid row */
export function Row({ children, gap = 14 }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap,
        alignItems: 'start',
      }}
    >
      {children}
    </div>
  );
}
