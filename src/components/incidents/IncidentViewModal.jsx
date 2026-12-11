// src/components/incidents/IncidentViewModal.jsx
import { ThreadChat } from '../common/ThreadChat';
import React, { useState } from 'react';
import {
  X, Scale, CheckCircle, MapPin, Clock,
  FileText, AlertTriangle, Send, MessageSquare,
  Shield, Calendar, Users, Loader,
} from 'lucide-react';
import { useIncidents } from '../../hooks/useIncidents';

const STATUS_FLOW = [
  { key: 'Open',            label: 'Open',            badgeClass: 'badge-warning' },
  { key: 'Under Mediation', label: 'Under Mediation', badgeClass: 'badge-info'    },
  { key: 'Resolved',        label: 'Resolved',        badgeClass: 'badge-success' },
  { key: 'Referred to PNP', label: 'Referred to PNP', badgeClass: 'badge-danger'  },
];

const TABS = [
  { id: 'details', label: 'Details',  icon: FileText      },
  { id: 'parties', label: 'Parties',  icon: Users         },
  { id: 'notes',   label: 'Notes',    icon: MessageSquare },
];

const InfoRow = ({ label, value, icon: Icon }) => (
  <div>
    <p className="info-field-label">{label}</p>
    <p className={`info-field-value ${!value ? 'info-field-empty' : ''}`}
       style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {Icon && <Icon size={13} color="var(--text-muted)" />}
      {value || '—'}
    </p>
  </div>
);

const PartyCard = ({ label, labelClass, person, avatarBg, avatarColor }) => (
  <div className="info-section">
    <div className="info-section-header">
      <span className={`badge ${labelClass}`}>{label}</span>
    </div>
    {person?.name ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 46, height: 46, borderRadius: '50%',
          background: avatarBg, color: avatarColor,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 18, flexShrink: 0,
        }}>
          {person.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: 15, margin: 0, color: 'var(--text)' }}>
            {person.name}
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '2px 0 0' }}>
            {[person.purok, person.contactNumber].filter(Boolean).join(' · ') || 'No additional info'}
          </p>
        </div>
      </div>
    ) : (
      <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Not recorded</p>
    )}
  </div>
);

// ── Main Component ───────────────────────────────────────────
const IncidentViewModal = ({ isOpen, onClose, incident, onEdit, onSuccess }) => {
  const { changeStatus, createNote } = useIncidents();

  const [note,             setNote]             = useState('');
  const [savingNote,       setSavingNote]       = useState(false);
  const [changingStatus,   setChangingStatus]   = useState(false);
  const [showStatusDrop,   setShowStatusDrop]   = useState(false);
  const [activeTab,        setActiveTab]        = useState('details');
  const [showMediation,    setShowMediation]    = useState(false);
  const [mediationDate,    setMediationDate]    = useState('');
  const [mediationNotes,   setMediationNotes]   = useState('');
  const [mediationMembers, setMediationMembers] = useState('');
  const [savingMediation,  setSavingMediation]  = useState(false);

  if (!isOpen || !incident) return null;

  const currentStatus = STATUS_FLOW.find(s => s.key === incident.status) || STATUS_FLOW[0];

  const formatDate = (ts) => {
    if (!ts) return null;
    try {
      const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
      return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch { return null; }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    try {
      const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
      return d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  const handleStatusChange = async (newStatus) => {
    setShowStatusDrop(false);
    if (newStatus === incident.status) return;
    setChangingStatus(true);
    await changeStatus(incident.id, newStatus);
    setChangingStatus(false);
    onSuccess?.();
  };

  const handleAddNote = async () => {
    if (!note.trim()) return;
    setSavingNote(true);
    await createNote(incident.id, note);
    setNote('');
    setSavingNote(false);
    onSuccess?.();
  };

  const handleScheduleMediation = async () => {
    if (!mediationDate) return;
    setSavingMediation(true);
    await changeStatus(incident.id, 'Under Mediation', {
      scheduledDate: mediationDate,
      notes: mediationNotes,
      lupongMembers: mediationMembers ? mediationMembers.split(',').map(s => s.trim()) : [],
    });
    setShowMediation(false);
    setSavingMediation(false);
    onSuccess?.();
  };

  const notesCount = incident.notes?.length || 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-shell"
        style={{ maxWidth: 700 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Gradient Header */}
        <div className="modal-header-gradient">
          <div className="modal-header-inner">
            <div className="modal-header-left">
              <div className="modal-header-icon">
                <Scale size={20} color="#fff" />
              </div>
              <div>
                <h2 className="modal-header-title">
                  {incident.category || 'Incident'} Report
                </h2>
                <p className="modal-header-sub">
                  {incident.incidentId || incident.id || 'No ID'} &bull; Filed {formatDate(incident.systemInfo?.dateFiled)}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {/* Status badge + dropdown */}
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowStatusDrop(p => !p)}
                  disabled={changingStatus}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 7,
                    padding: '6px 12px', borderRadius: 'var(--radius-md)',
                    background: 'rgba(255,255,255,0.18)', border: '1.5px solid rgba(255,255,255,0.30)',
                    color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                    transition: 'var(--transition)', fontFamily: 'var(--font)',
                  }}
                >
                  {changingStatus
                    ? <Loader size={12} className="spin" />
                    : <span>{incident.status || 'Open'}</span>
                  }
                </button>
                {showStatusDrop && (
                  <>
                    <div
                      style={{ position: 'fixed', inset: 0, zIndex: 10 }}
                      onClick={() => setShowStatusDrop(false)}
                    />
                    <div style={{
                      position: 'absolute', top: 'calc(100% + 6px)', right: 0,
                      background: 'var(--surface)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)',
                      zIndex: 20, overflow: 'hidden', minWidth: 180,
                    }}>
                      {STATUS_FLOW.map(s => (
                        <button
                          key={s.key}
                          onClick={() => handleStatusChange(s.key)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            width: '100%', padding: '10px 14px',
                            background: s.key === incident.status ? 'var(--neutral)' : 'transparent',
                            border: 'none', cursor: 'pointer', textAlign: 'left',
                            fontFamily: 'var(--font)', fontSize: 13, fontWeight: 600,
                            color: 'var(--text)',
                          }}
                        >
                          <span className={`badge ${s.badgeClass}`}>{s.label}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <button className="modal-close-btn" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Tab Bar */}
        <div style={{ padding: '14px 24px 0', flexShrink: 0, borderBottom: '1px solid var(--border-light)', background: 'var(--surface)' }}>
          <div className="tabs-bar" style={{ marginBottom: 0, border: 'none', background: 'transparent', padding: 0, gap: 0 }}>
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
                  {tab.id === 'notes' && notesCount > 0 && (
                    <span className="tab-count">{notesCount}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="modal-body">

          {/* DETAILS TAB */}
          {activeTab === 'details' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="info-section">
                <div className="info-section-header">
                  <FileText size={14} /> Incident Information
                </div>
                <div className="info-grid">
                  <InfoRow label="Category"      value={incident.category} />
                  <InfoRow label="Date Filed"    value={formatDate(incident.systemInfo?.dateFiled)} />
                  <InfoRow label="Location"      value={incident.location}     icon={MapPin} />
                  <InfoRow label="Incident Date" value={incident.incidentDate || formatDate(incident.systemInfo?.dateFiled)} />
                  {incident.incidentTime && (
                    <InfoRow label="Time"        value={incident.incidentTime} icon={Clock} />
                  )}
                </div>
              </div>

              {incident.narrative && (
                <div className="info-section">
                  <div className="info-section-header">
                    <FileText size={14} /> Narrative
                  </div>
                  <p style={{
                    fontSize: 13.5, lineHeight: 1.8,
                    color: 'var(--text-secondary)',
                    whiteSpace: 'pre-wrap', margin: 0,
                  }}>
                    {incident.narrative}
                  </p>
                </div>
              )}

              {/* Lupon / Mediation */}
              <div className="notice notice-info" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Scale size={15} />
                    <span style={{ fontSize: 13, fontWeight: 700 }}>Lupon Tagapamayapa</span>
                  </div>
                  {incident.status !== 'Resolved' && incident.status !== 'Referred to PNP' && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowMediation(p => !p)}
                    >
                      <Calendar size={12} />
                      {showMediation ? 'Cancel' : 'Schedule Mediation'}
                    </button>
                  )}
                </div>

                {incident.status === 'Referred to PNP' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Shield size={13} />
                    <span style={{ fontSize: 13, fontWeight: 500 }}>
                      This case has been referred to PNP for further action.
                    </span>
                  </div>
                )}

                {incident.status === 'Under Mediation' && !showMediation && (
                  <div style={{ fontSize: 13 }}>
                    {incident.mediation?.scheduledDate && (
                      <p style={{ margin: '0 0 4px' }}>
                        <strong>Scheduled:</strong> {incident.mediation.scheduledDate}
                      </p>
                    )}
                    {incident.mediation?.lupongMembers?.length > 0 && (
                      <p style={{ margin: '0 0 4px' }}>
                        <strong>Lupon Members:</strong> {incident.mediation.lupongMembers.join(', ')}
                      </p>
                    )}
                    {incident.mediation?.notes && (
                      <p style={{ margin: 0 }}>{incident.mediation.notes}</p>
                    )}
                  </div>
                )}

                {showMediation && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label">
                          Mediation Date <span style={{ color: 'var(--danger)' }}>*</span>
                        </label>
                        <input
                          type="date"
                          className="form-input"
                          value={mediationDate}
                          onChange={e => setMediationDate(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Lupon Members</label>
                        <input
                          className="form-input"
                          value={mediationMembers}
                          onChange={e => setMediationMembers(e.target.value)}
                          placeholder="e.g. Kagawad Santos, Kagawad Cruz"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Notes</label>
                      <textarea
                        className="form-textarea"
                        rows={2}
                        value={mediationNotes}
                        onChange={e => setMediationNotes(e.target.value)}
                        placeholder="Additional mediation notes..."
                        style={{ minHeight: 60 }}
                      />
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleScheduleMediation}
                      disabled={savingMediation || !mediationDate}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      {savingMediation
                        ? <><Loader size={13} className="spin" /> Scheduling...</>
                        : <><Calendar size={13} /> Confirm Schedule</>
                      }
                    </button>
                  </div>
                )}
              </div>

              {incident.evidencePhotos?.length > 0 && (
                <div className="info-section">
                  <div className="info-section-header">
                    <AlertTriangle size={14} /> Photos from resident
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {incident.evidencePhotos.map((src, i) => (
                      <img key={i} src={src} alt={`Evidence ${i + 1}`}
                        style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }} />
                    ))}
                  </div>
                </div>
              )}

              {incident.evidenceNotes && (
                <div className="info-section">
                  <div className="info-section-header">
                    <AlertTriangle size={14} /> Evidence Notes
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
                    {incident.evidenceNotes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PARTIES TAB */}
          {activeTab === 'parties' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <PartyCard
                label="Complainant"
                labelClass="badge-success"
                person={incident.complainant}
                avatarBg="var(--primary-light)"
                avatarColor="var(--primary)"
              />
              {(incident.respondents?.length > 0 || incident.respondent?.name) && (
                <>
                  {(incident.respondents?.length
                    ? incident.respondents
                    : [incident.respondent]
                  ).filter(r => r?.name).map((r, i) => (
                    <PartyCard
                      key={i}
                      label={`Respondent${incident.respondents?.length > 1 ? ` ${i + 1}` : ''}`}
                      labelClass="badge-warning"
                      person={r}
                      avatarBg="var(--warning-light)"
                      avatarColor="var(--warning)"
                    />
                  ))}
                </>
              )}
            </div>
          )}

          {/* NOTES TAB */}
          {activeTab === 'notes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Add note */}
              <div className="info-section">
                <div className="info-section-header">
                  <MessageSquare size={14} /> Add Case Note
                </div>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="Add a case update, remark, or mediation note..."
                  style={{ marginBottom: 10 }}
                />
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleAddNote}
                  disabled={savingNote || !note.trim()}
                >
                  {savingNote
                    ? <><Loader size={13} className="spin" /> Saving...</>
                    : <><Send size={13} /> Add Note</>
                  }
                </button>
              </div>

              {/* Notes list */}
              {incident.notes?.length > 0 ? (
                <div className="timeline">
                  {[...incident.notes].reverse().map((n, i) => (
                    <div key={i} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-content">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span className="timeline-action">{n.addedBy || 'Official'}</span>
                          <span className="timeline-date">
                            {formatDate(n.addedAt)} {formatTime(n.addedAt)}
                          </span>
                        </div>
                        <p className="timeline-note">{n.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <MessageSquare size={22} />
                  </div>
                  <p className="empty-state-title">No notes yet</p>
                  <p className="empty-state-sub">Add the first case note or update above.</p>
                </div>
              )}
            </div>
          )}
          <ThreadChat threadType="incident" threadId={incident.id} residentUid={incident.systemInfo?.createdBy} title="Messages with complainant" />
        </div>

        {/* Footer */}
        <div className="modal-footer modal-footer-split">
          <button className="btn btn-secondary btn-md" onClick={onClose}>Close</button>
          <button className="btn btn-primary btn-md" onClick={() => onEdit?.(incident)}>
            <FileText size={14} /> Edit Report
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncidentViewModal;
