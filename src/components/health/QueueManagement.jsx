// src/components/health/QueueManagement.jsx
// Patient Queue Management — clean, design-system aligned
import React, { useState, useEffect, useRef } from 'react';
import {
  Users, UserCheck, UserX, ChevronRight,
  RotateCcw, Clock, CheckCircle, SkipForward,
  AlertCircle, Bell, Hash, RefreshCw,
} from 'lucide-react';

// ── Queue status config ──────────────────────────────────────
const QUEUE_STATUSES = [
  {
    key:       'waiting',
    label:     'Waiting',
    icon:      Clock,
    badgeClass: 'badge-warning',
    borderColor:'var(--warning)',
    iconBg:    'icon-bg-warning',
  },
  {
    key:       'serving',
    label:     'Now Serving',
    icon:      UserCheck,
    badgeClass: 'badge-success',
    borderColor:'var(--success)',
    iconBg:    'icon-bg-success',
  },
  {
    key:       'served',
    label:     'Served',
    icon:      CheckCircle,
    badgeClass: 'badge-primary',
    borderColor:'var(--primary)',
    iconBg:    'icon-bg-primary',
  },
  {
    key:       'skipped',
    label:     'Skipped',
    icon:      SkipForward,
    badgeClass: 'badge-danger',
    borderColor:'var(--danger)',
    iconBg:    'icon-bg-danger',
  },
];

// ── Confirm modal ────────────────────────────────────────────
const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmLabel = 'Confirm', variant = 'danger' }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-shell"
        style={{ maxWidth: 420 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header-plain">
          <div className="modal-header-plain-left">
            <div
              className="modal-header-icon-plain"
              style={{
                background: variant === 'danger' ? 'var(--danger-light)' : 'var(--warning-light)',
                color: variant === 'danger' ? 'var(--danger)' : 'var(--warning)',
              }}
            >
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="modal-title-text">{title}</p>
            </div>
          </div>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            {message}
          </p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary btn-md" onClick={onClose}>Cancel</button>
          <button
            className={`btn btn-md ${variant === 'danger' ? 'btn-error' : 'btn-warning'}`}
            onClick={() => { onConfirm(); onClose(); }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Patient row in queue list ────────────────────────────────
const PatientRow = ({ patient, onCallNext, onSkip, isServing }) => {
  const waitMins = patient.calledAt
    ? Math.floor((Date.now() - patient.calledAt) / 60000)
    : null;

  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        padding: '12px 16px',
        background: isServing ? 'var(--primary-light)' : 'var(--surface)',
        border: `1px solid ${isServing ? 'var(--primary-mid)' : 'var(--border-light)'}`,
        borderRadius: 'var(--radius-lg)',
        borderLeft: `4px solid ${isServing ? 'var(--primary)' : 'var(--border)'}`,
        transition: 'var(--transition)',
      }}
    >
      {/* Queue number */}
      <div style={{
        width: 40, height: 40, borderRadius: 'var(--radius-md)',
        background: isServing ? 'var(--primary)' : 'var(--neutral)',
        color: isServing ? '#fff' : 'var(--text-secondary)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 800, fontSize: 15, flexShrink: 0,
        border: `1.5px solid ${isServing ? 'var(--primary)' : 'var(--border)'}`,
      }}>
        {patient.queueNumber}
      </div>

      {/* Patient info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', margin: 0 }}>
          {patient.name}
        </p>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
          {patient.purpose || 'General Consultation'}
          {waitMins !== null && ` · Waiting ${waitMins}m`}
        </p>
      </div>

      {/* Status badge */}
      {isServing && (
        <span className="badge badge-success">Now Serving</span>
      )}

      {/* Actions */}
      {isServing && (
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onSkip(patient)}
          title="Skip patient"
        >
          <SkipForward size={13} />
          Skip
        </button>
      )}
    </div>
  );
};

// ── Main Component ───────────────────────────────────────────
export default function QueueManagement({ useQueue, barangayId }) {
  // If hook is provided use it, otherwise use local mock state
  const hookData = useQueue?.();

  const [queue,          setQueue]          = useState(hookData?.queue || []);
  const [permError,      setPermError]      = useState(!barangayId);
  const [showResetModal, setShowResetModal] = useState(false);
  const [calling,        setCalling]        = useState(false);

  // Sync from hook if provided
  useEffect(() => {
    if (hookData?.queue) setQueue(hookData.queue);
  }, [hookData?.queue]);

  const waiting  = queue.filter(p => p.status === 'waiting');
  const serving  = queue.filter(p => p.status === 'serving');
  const served   = queue.filter(p => p.status === 'served');
  const skipped  = queue.filter(p => p.status === 'skipped');

  const counts = { waiting: waiting.length, serving: serving.length, served: served.length, skipped: skipped.length };

  const handleCallNext = async () => {
    if (!waiting.length) return;
    setCalling(true);
    try {
      if (hookData?.callNext) {
        await hookData.callNext();
      } else {
        // Local demo
        const next = waiting[0];
        setQueue(q =>
          q.map(p => p.id === next.id
            ? { ...p, status: 'serving', calledAt: Date.now() }
            : p.status === 'serving'
            ? { ...p, status: 'served' }
            : p
          )
        );
      }
    } finally {
      setCalling(false);
    }
  };

  const handleSkip = async (patient) => {
    if (hookData?.skipPatient) {
      await hookData.skipPatient(patient.id);
    } else {
      setQueue(q => q.map(p => p.id === patient.id ? { ...p, status: 'skipped' } : p));
    }
  };

  const handleReset = async () => {
    if (hookData?.resetQueue) {
      await hookData.resetQueue();
    } else {
      setQueue([]);
    }
  };

  // ── Permissions error banner ─────────────────────────────
  if (permError) {
    return (
      <div
        className="notice notice-warning"
        style={{ marginBottom: 0 }}
      >
        <AlertCircle size={16} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <strong style={{ display: 'block', marginBottom: 2 }}>
            Insufficient Permissions
          </strong>
          <span style={{ fontWeight: 400, fontSize: 13 }}>
            You do not have access to manage the patient queue. Contact your administrator to request queue management permissions.
          </span>
        </div>
        <button
          className="btn-icon"
          onClick={() => setPermError(false)}
          aria-label="Dismiss"
          style={{ flexShrink: 0 }}
        >
          <RefreshCw size={14} />
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Stat Cards ────────────────────────────────────── */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {QUEUE_STATUSES.map(s => {
          const Icon = s.icon;
          return (
            <div
              key={s.key}
              className="stat-card"
              style={{ borderTop: `3px solid ${s.borderColor}` }}
            >
              <div className="stat-card-content">
                <div className="stat-card-info">
                  <p className="stat-card-label">{s.label}</p>
                  <h3 className="stat-card-value">{counts[s.key]}</h3>
                </div>
                <div className={`stat-icon-wrapper ${s.iconBg}`}>
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Action Bar ────────────────────────────────────── */}
      <div style={{
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="btn btn-primary btn-md"
            onClick={handleCallNext}
            disabled={calling || !waiting.length}
          >
            <Bell size={15} />
            {calling ? 'Calling...' : 'Call Next Patient'}
          </button>
          <button
            className="btn btn-secondary btn-md"
            onClick={() => setShowResetModal(true)}
            disabled={!queue.length}
          >
            <RotateCcw size={14} />
            Reset Queue
          </button>
        </div>

        <p style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
          <span style={{ fontWeight: 700, color: 'var(--text)' }}>{waiting.length}</span>
          {' '}patient{waiting.length !== 1 ? 's' : ''} waiting
        </p>
      </div>

      {/* ── Now Serving ───────────────────────────────────── */}
      {serving.length > 0 && (
        <div>
          <p style={{
            fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)',
            textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10,
          }}>
            Now Serving
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {serving.map(p => (
              <PatientRow
                key={p.id}
                patient={p}
                onCallNext={handleCallNext}
                onSkip={handleSkip}
                isServing
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Waiting Queue ─────────────────────────────────── */}
      <div>
        <p style={{
          fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)',
          textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          Queue
          {waiting.length > 0 && (
            <span className="badge badge-warning">{waiting.length}</span>
          )}
        </p>

        {waiting.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {waiting.map(p => (
              <PatientRow
                key={p.id}
                patient={p}
                onCallNext={handleCallNext}
                onSkip={handleSkip}
                isServing={false}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Users size={22} />
            </div>
            <p className="empty-state-title">No patients in queue</p>
            <p className="empty-state-sub">
              Patients will appear here when they register for their turn.
            </p>
          </div>
        )}
      </div>

      {/* ── Served / Skipped summary ──────────────────────── */}
      {(served.length > 0 || skipped.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {served.length > 0 && (
            <div className="info-section">
              <div className="info-section-header">
                <CheckCircle size={14} />
                Served Today ({served.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {served.slice(0, 5).map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: 'var(--radius-sm)',
                      background: 'var(--success-light)', color: 'var(--success)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, flexShrink: 0,
                    }}>
                      {p.queueNumber}
                    </span>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{p.name}</span>
                  </div>
                ))}
                {served.length > 5 && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                    +{served.length - 5} more
                  </p>
                )}
              </div>
            </div>
          )}

          {skipped.length > 0 && (
            <div className="info-section">
              <div className="info-section-header">
                <SkipForward size={14} />
                Skipped ({skipped.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {skipped.slice(0, 5).map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: 'var(--radius-sm)',
                      background: 'var(--danger-light)', color: 'var(--danger)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, flexShrink: 0,
                    }}>
                      {p.queueNumber}
                    </span>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{p.name}</span>
                  </div>
                ))}
                {skipped.length > 5 && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                    +{skipped.length - 5} more
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Reset confirm modal ───────────────────────────── */}
      <ConfirmModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={handleReset}
        title="Reset Queue"
        message="This will clear all patients from the queue, including those waiting and currently being served. This action cannot be undone."
        confirmLabel="Reset Queue"
        variant="danger"
      />
    </div>
  );
}
