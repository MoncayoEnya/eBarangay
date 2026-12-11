// src/components/documents/DocumentViewModal.jsx
import { ThreadChat, PickupInfo } from '../common/ThreadChat';
import React, { useEffect, useRef, useState } from 'react';
import {
  X, Printer, Check, FileText, User,
  Calendar, AlertCircle, Download, QrCode,
  CreditCard, Clock, History,
} from 'lucide-react';

// ── QR visual (placeholder) ──────────────────────────────────
const QRDisplay = ({ value }) => {
  const canvasRef = useRef();

  useEffect(() => {
    if (!canvasRef.current || !value) return;
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext('2d');
    const size   = 120;
    canvas.width = size; canvas.height = size;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);

    const hash = value.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const cell = 8;
    const cols = Math.floor(size / cell);
    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * cols + c + hash) % 3 === 0 || (r + c) % 2 === 0) {
          ctx.fillRect(c * cell, r * cell, cell - 1, cell - 1);
        }
      }
    }
    [[0, 0], [size - 24, 0], [0, size - 24]].forEach(([x, y]) => {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(x, y, 24, 24);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 3, y + 3, 18, 18);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(x + 6, y + 6, 12, 12);
    });
  }, [value]);

  return (
    <div style={{ textAlign: 'center' }}>
      <canvas
        ref={canvasRef}
        style={{
          border: '3px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          display: 'block', margin: '0 auto',
        }}
      />
      <p style={{
        fontSize: 10, color: 'var(--text-muted)',
        marginTop: 6, fontFamily: 'var(--font-mono)',
        wordBreak: 'break-all', maxWidth: 120,
      }}>
        {value?.slice(0, 22)}...
      </p>
      <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
        Scan to verify authenticity
      </p>
    </div>
  );
};

// ── Field ────────────────────────────────────────────────────
const Field = ({ label, value }) => (
  <div>
    <p className="info-field-label">{label}</p>
    <p className={`info-field-value ${!value ? 'info-field-empty' : ''}`}>
      {value || '—'}
    </p>
  </div>
);

const TABS = [
  { id: 'details',  label: 'Document',  icon: FileText  },
  { id: 'requester',label: 'Requester', icon: User      },
  { id: 'payment',  label: 'Payment',   icon: CreditCard},
  { id: 'timeline', label: 'Timeline',  icon: History   },
];

// ── Main ─────────────────────────────────────────────────────
const DocumentViewModal = ({ isOpen, onClose, document: doc, onPrint, onApprove, onDeny }) => {
  const [activeTab, setActiveTab] = useState('details');

  if (!isOpen || !doc) return null;

  const STATUS = {
    Approved:   { badgeClass: 'badge-success', icon: Check        },
    Denied:     { badgeClass: 'badge-danger',  icon: AlertCircle  },
    Processing: { badgeClass: 'badge-info',    icon: Clock        },
    Released:   { badgeClass: 'badge-primary', icon: Check        },
    Pending:    { badgeClass: 'badge-warning', icon: Clock        },
  };

  const st       = STATUS[doc.status] || STATUS.Pending;
  const StatusIcon = st.icon;

  const formatDate = (ts) => {
    if (!ts) return null;
    try {
      return ts.toDate
        ? ts.toDate().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
        : null;
    } catch { return null; }
  };

  const qrValue = doc.document?.controlNumber
    ? `BRGYDOC:${doc.requestId}:${doc.document.controlNumber}:${doc.documentType}`
    : null;

  const timelineCount = doc.timeline?.length || 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-shell"
        style={{ maxWidth: 680 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Status Banner */}
        <div
          className={`notice notice-${
            doc.status === 'Approved' || doc.status === 'Released' ? 'success' :
            doc.status === 'Denied'   ? 'danger' :
            doc.status === 'Processing' ? 'info' : 'warning'
          }`}
          style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none', borderTop: 'none' }}
        >
          <StatusIcon size={14} />
          <span style={{ fontWeight: 700 }}>{doc.status || 'Pending'}</span>
          <span style={{ opacity: 0.7 }}>&bull; {doc.requestId || '—'}</span>
          {doc.document?.controlNumber && (
            <span style={{ marginLeft: 'auto', fontWeight: 600, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              CTRL: {doc.document.controlNumber}
            </span>
          )}
        </div>

        {/* Header */}
        <div className="modal-header-plain">
          <div className="modal-header-plain-left">
            <div className="modal-header-icon-plain">
              <FileText size={20} />
            </div>
            <div>
              <p className="modal-title-text">{doc.documentType}</p>
              <p className="modal-title-sub">{doc.requester?.name || 'Unknown requester'}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {qrValue && (
              <div style={{
                width: 34, height: 34, borderRadius: 'var(--radius-md)',
                background: 'var(--neutral)', border: '1.5px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-secondary)',
              }}>
                <QrCode size={16} />
              </div>
            )}
            <button className="btn-icon" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          padding: '10px 24px 0', flexShrink: 0,
          borderBottom: '1px solid var(--border-light)',
          background: 'var(--surface)',
        }}>
          <div
            className="tabs-bar"
            style={{ marginBottom: 0, border: 'none', background: 'transparent', padding: 0, gap: 0 }}
          >
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={13} />
                  {tab.label}
                  {tab.id === 'timeline' && timelineCount > 0 && (
                    <span className="tab-count">{timelineCount}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="modal-body">

          {/* Details */}
          {activeTab === 'details' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="info-section">
                <div className="info-section-header">
                  <FileText size={14} /> Document Details
                </div>
                <div className="info-grid">
                  <Field label="Document Type"   value={doc.documentType} />
                  <Field label="Purpose"          value={doc.purpose} />
                  <Field label="Date Requested"   value={formatDate(doc.systemInfo?.requestDate)} />
                  <Field label="Control Number"   value={doc.document?.controlNumber} />
                  {doc.document?.validUntil && (
                    <Field label="Valid Until"    value={formatDate(doc.document.validUntil)} />
                  )}
                  {doc.additionalDetails && (
                    <Field label="Notes"          value={doc.additionalDetails} />
                  )}
                </div>
              </div>

              {qrValue && (
                <div className="info-section">
                  <div className="info-section-header">
                    <QrCode size={14} /> Verification QR Code
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
                    <QRDisplay value={qrValue} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Requester */}
          {activeTab === 'requester' && (
            <div className="info-section">
              <div className="info-section-header">
                <User size={14} /> Requester Information
              </div>
              <div className="info-grid">
                <Field label="Full Name"      value={doc.requester?.name} />
                <Field label="Contact Number" value={doc.requester?.contactNumber} />
                <Field label="Address"        value={doc.requester?.address} />
                <Field label="Resident ID"    value={doc.requester?.residentId} />
              </div>
            </div>
          )}

          {/* Payment */}
          {activeTab === 'payment' && (
            <div className="info-section">
              <div className="info-section-header">
                <CreditCard size={14} /> Payment Information
              </div>
              <div className="info-grid">
                <Field label="Method"    value={doc.payment?.method} />
                <Field label="Amount"    value={doc.payment?.fee != null ? `₱${Number(doc.payment.fee).toFixed(2)}` : null} />
                <Field label="Status"    value={doc.payment?.paid ? 'Paid' : 'Unpaid'} />
                {doc.payment?.reference && (
                  <Field label="Reference" value={doc.payment.reference} />
                )}
              </div>
              {/* Payment status notice */}
              {doc.payment && (
                <div
                  className={`notice ${doc.payment.paid ? 'notice-success' : 'notice-warning'}`}
                  style={{ marginTop: 14 }}
                >
                  {doc.payment.paid
                    ? <><Check size={14} /> Payment has been received.</>
                    : <><Clock size={14} /> Payment is still pending.</>
                  }
                </div>
              )}
            </div>
          )}

          {/* Timeline */}
          {activeTab === 'timeline' && (
            <div>
              {doc.timeline?.length > 0 ? (
                <div className="timeline">
                  {doc.timeline.map((t, i) => (
                    <div key={i} className="timeline-item">
                      <div className={`timeline-dot ${i === doc.timeline.length - 1 ? '' : 'neutral'}`} />
                      <div className="timeline-content">
                        <span className="timeline-action">{t.status || t.action}</span>
                        <span className="timeline-date">{formatDate(t.date || t.timestamp)}</span>
                        {t.note && <p className="timeline-note">{t.note}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <History size={22} />
                  </div>
                  <p className="empty-state-title">No timeline events</p>
                  <p className="empty-state-sub">Status changes will appear here.</p>
                </div>
              )}
            </div>
          )}
          <PickupInfo documentId={doc.id} />
          <ThreadChat threadType="document" threadId={doc.id} residentUid={doc.systemInfo?.createdBy} title="Messages with requester" />
        </div>

        {/* Footer */}
        <div className="modal-footer modal-footer-split">
          <button className="btn btn-secondary btn-md" onClick={onClose}>Close</button>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {doc.status === 'Pending' && (
              <>
                {onCancel && (
                  <button className="btn btn-warning btn-md" onClick={() => onCancel(doc)}>
                    <X size={14} /> Cancel Request
                  </button>
                )}
                {onDeny && (
                  <button className="btn btn-error btn-md" onClick={() => onDeny(doc)}>
                    <AlertCircle size={14} /> Deny
                  </button>
                )}
                {onApprove && (
                  <button className="btn btn-success btn-md" onClick={() => onApprove(doc)}>
                    <Check size={14} /> Approve
                  </button>
                )}
              </>
            )}
            {(doc.status === 'Approved' || doc.status === 'Released') && (
              <>
                <button className="btn btn-secondary btn-md" onClick={() => onPrint?.(doc)}>
                  <Printer size={14} /> Print
                </button>
                <button className="btn btn-primary btn-md" onClick={() => onPrint?.(doc)}>
                  <Download size={14} /> Download PDF
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentViewModal;