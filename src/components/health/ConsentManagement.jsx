// src/components/health/ConsentManagement.jsx
// Consent Management — digital consent capture linked to patients / residents.
// Stores consent records in Firestore collection: health_consents

import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield, Plus, X, Edit, Trash2, Check, Search,
  AlertCircle, Download, Eye, FileText, User,
  Clock, CheckCircle, XCircle, AlertTriangle,
} from 'lucide-react';
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, query, orderBy, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../services/firebase';

// ── Constants ─────────────────────────────────────────────────────────────────

const CONSENT_TYPES = [
  'General Health Service',
  'Immunization / Vaccination',
  'Maternal & Child Health',
  'Family Planning',
  'Disease Surveillance / Case Reporting',
  'Blood Pressure Monitoring',
  'Health Program Participation',
  'Data Privacy (PHIC/DOH Reporting)',
  'Photo / Video Documentation',
  'Other',
];

const CONSENT_STATUSES = ['Active', 'Withdrawn', 'Expired'];

const emptyConsent = {
  patientName: '',
  residentId: '',
  consentType: 'General Health Service',
  status: 'Active',
  consentDate: '',
  expiryDate: '',
  witnessName: '',
  method: 'Verbal',
  notes: '',
  consentGivenBy: '',
  relationship: 'Self',
};

const METHODS = ['Verbal', 'Written', 'Digital (Staff-recorded)'];
const RELATIONSHIPS = ['Self', 'Parent', 'Guardian', 'Spouse', 'Child', 'Other'];

// ── Shared UI ─────────────────────────────────────────────────────────────────

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 9,
  border: '1.5px solid #E2E8F0', fontSize: 13.5, color: '#0F172A',
  background: '#FAFBFE', outline: 'none', fontFamily: 'inherit',
  boxSizing: 'border-box',
};
const selectStyle = { ...inputStyle, cursor: 'pointer' };
const ACCENT = '#059669';

function Field({ label, required, children, hint }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>
        {label}{required && <span style={{ color: '#EF4444' }}> *</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: 11.5, color: '#94A3B8' }}>{hint}</span>}
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = 'primary', size = 'md', style: s = {} }) {
  const sizes = { sm: { padding: '6px 12px', fontSize: 12.5 }, md: { padding: '9px 18px', fontSize: 13.5 } };
  const variants = {
    primary: { background: ACCENT,    color: '#fff',     border: 'none' },
    ghost:   { background: '#F1F5F9', color: '#475569',  border: '1px solid #E2E8F0' },
    danger:  { background: '#FEF2F2', color: '#DC2626',  border: '1px solid #FECACA' },
    warn:    { background: '#FFFBEB', color: '#D97706',  border: '1px solid #FDE68A' },
  };
  return (
    <button
      onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        borderRadius: 9, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.15s', fontFamily: 'inherit',
        opacity: disabled ? 0.6 : 1,
        ...sizes[size], ...variants[variant], ...s,
      }}
    >
      {children}
    </button>
  );
}

function StatusPill({ status }) {
  const map = {
    Active:    [ACCENT,   '#ECFDF5'],
    Withdrawn: ['#DC2626', '#FEF2F2'],
    Expired:   ['#D97706', '#FFFBEB'],
  };
  const [c, bg] = map[status] || ['#64748B', '#F1F5F9'];
  return (
    <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: bg, color: c, whiteSpace: 'nowrap' }}>
      {status}
    </span>
  );
}

function Modal({ open, onClose, title, subtitle, icon: Icon, maxWidth = 560, children, footer }) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1100,
        background: 'rgba(10,18,35,0.55)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 20, width: '100%', maxWidth,
          maxHeight: '92vh', display: 'flex', flexDirection: 'column',
          boxShadow: '0 32px 80px rgba(10,18,35,0.22)', overflow: 'hidden',
        }}
      >
        <div style={{ padding: '20px 24px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: `${ACCENT}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={19} color={ACCENT} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>{title}</h2>
            {subtitle && <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '2px 0 0' }}>{subtitle}</p>}
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
            <X size={15} />
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {children}
        </div>
        {footer && (
          <div style={{ padding: '14px 24px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function FormErr({ msg }) {
  if (!msg) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 10, fontSize: 13, color: '#DC2626', fontWeight: 500 }}>
      <AlertCircle size={14} />{msg}
    </div>
  );
}

// ── Consent View Modal ────────────────────────────────────────────────────────

function ConsentViewModal({ consent, onClose }) {
  if (!consent) return null;
  const rows = [
    ['Patient / Resident', consent.patientName],
    ['Resident ID', consent.residentId || '—'],
    ['Consent Type', consent.consentType],
    ['Status', <StatusPill key="s" status={consent.status} />],
    ['Method of Consent', consent.method],
    ['Consent Given By', consent.consentGivenBy || consent.patientName],
    ['Relationship to Patient', consent.relationship],
    ['Consent Date', consent.consentDate || '—'],
    ['Expiry Date', consent.expiryDate || 'No expiry'],
    ['Witness', consent.witnessName || '—'],
    ['Notes', consent.notes || '—'],
  ];
  return (
    <Modal open onClose={onClose} title="Consent Record" subtitle="Read-only view" icon={FileText} maxWidth={480}
      footer={<Btn variant="ghost" onClick={onClose}><X size={14}/> Close</Btn>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: '1px solid #E8EDF5', borderRadius: 12, overflow: 'hidden' }}>
        {rows.map(([label, value], i) => (
          <div key={label} style={{ display: 'flex', padding: '10px 16px', background: i % 2 ? '#F8FAFC' : '#fff', borderBottom: i < rows.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748B', width: 180, flexShrink: 0 }}>{label}</span>
            <span style={{ fontSize: 13, color: '#0F172A' }}>{value}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ConsentManagement() {
  const [consents, setConsents]           = useState([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState('');
  const [filterStatus, setFilterStatus]   = useState('All');
  const [filterType, setFilterType]       = useState('All');
  const [showModal, setShowModal]         = useState(false);
  const [viewConsent, setViewConsent]     = useState(null);
  const [editingConsent, setEditingConsent] = useState(null);
  const [form, setForm]                   = useState(emptyConsent);
  const [saving, setSaving]               = useState(false);
  const [formErr, setFormErr]             = useState('');

  const loadConsents = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'health_consents'), orderBy('systemInfo.createdAt', 'desc'))
      );
      setConsents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { /* silent */ }
    setLoading(false);
  }, []);

  useEffect(() => { loadConsents(); }, [loadConsents]);

  const openModal = (consent = null) => {
    setEditingConsent(consent);
    setForm(consent ? {
      patientName:    consent.patientName    || '',
      residentId:     consent.residentId     || '',
      consentType:    consent.consentType    || 'General Health Service',
      status:         consent.status         || 'Active',
      consentDate:    consent.consentDate    || '',
      expiryDate:     consent.expiryDate     || '',
      witnessName:    consent.witnessName    || '',
      method:         consent.method         || 'Verbal',
      notes:          consent.notes          || '',
      consentGivenBy: consent.consentGivenBy || '',
      relationship:   consent.relationship   || 'Self',
    } : { ...emptyConsent, consentDate: new Date().toISOString().split('T')[0] });
    setFormErr('');
    setShowModal(true);
  };

  const save = async () => {
    if (!form.patientName.trim())  { setFormErr('Patient name is required.'); return; }
    if (!form.consentDate)         { setFormErr('Consent date is required.'); return; }
    setSaving(true);
    try {
      const payload = { ...form, 'systemInfo.updatedAt': serverTimestamp() };
      if (editingConsent) {
        await updateDoc(doc(db, 'health_consents', editingConsent.id), payload);
      } else {
        await addDoc(collection(db, 'health_consents'), {
          ...payload,
          systemInfo: { createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        });
      }
      setShowModal(false);
      loadConsents();
    } catch (e) { setFormErr(e.message); }
    setSaving(false);
  };

  const deleteConsent = async (id) => {
    if (!window.confirm('Delete this consent record? This cannot be undone.')) return;
    await deleteDoc(doc(db, 'health_consents', id));
    setConsents(p => p.filter(c => c.id !== id));
  };

  const updateStatus = async (id, status) => {
    await updateDoc(doc(db, 'health_consents', id), { status, 'systemInfo.updatedAt': serverTimestamp() });
    setConsents(p => p.map(c => c.id === id ? { ...c, status } : c));
  };

  const exportCSV = () => {
    const rows = [
      ['Patient Name', 'Resident ID', 'Consent Type', 'Status', 'Method', 'Consent Given By', 'Relationship', 'Consent Date', 'Expiry Date', 'Witness', 'Notes'],
      ...filtered.map(c => [c.patientName, c.residentId || '', c.consentType, c.status, c.method, c.consentGivenBy || c.patientName, c.relationship, c.consentDate || '', c.expiryDate || '', c.witnessName || '', c.notes || '']),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a   = document.createElement('a');
    a.href = url; a.download = 'consent_records.csv';
    a.click(); URL.revokeObjectURL(url);
  };

  // ── Filter ──────────────────────────────────────────────────────────────────
  const filtered = consents.filter(c => {
    const matchSearch  = !search || c.patientName?.toLowerCase().includes(search.toLowerCase()) || c.residentId?.toLowerCase().includes(search.toLowerCase());
    const matchStatus  = filterStatus === 'All' || c.status === filterStatus;
    const matchType    = filterType   === 'All' || c.consentType === filterType;
    return matchSearch && matchStatus && matchType;
  });

  // ── Stats ────────────────────────────────────────────────────────────────────
  const stats = {
    active:    consents.filter(c => c.status === 'Active').length,
    withdrawn: consents.filter(c => c.status === 'Withdrawn').length,
    expired:   consents.filter(c => c.status === 'Expired').length,
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Stat bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
        {[
          { label: 'Active Consents',     value: stats.active,    color: ACCENT,    bg: '#ECFDF5', icon: CheckCircle },
          { label: 'Withdrawn',           value: stats.withdrawn, color: '#DC2626', bg: '#FEF2F2', icon: XCircle },
          { label: 'Expired',             value: stats.expired,   color: '#D97706', bg: '#FFFBEB', icon: AlertTriangle },
        ].map(({ label, value, color, bg, icon: Icon }) => (
          <div key={label} style={{ background: bg, borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #E8EDF5' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={16} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
              <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 320 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input style={{ ...inputStyle, paddingLeft: 32 }} placeholder="Search by patient or ID…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select style={{ ...selectStyle, width: 130 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="All">All Statuses</option>
          {CONSENT_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <select style={{ ...selectStyle, flex: 1, minWidth: 200, maxWidth: 280 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="All">All Types</option>
          {CONSENT_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <Btn size="sm" variant="ghost" onClick={exportCSV} disabled={filtered.length === 0}><Download size={13}/> Export</Btn>
        <Btn size="sm" onClick={() => openModal()}><Plus size={13}/> New Consent</Btn>
      </div>

      {/* Data privacy notice */}
      <div style={{ padding: '10px 14px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 10, fontSize: 12.5, color: '#166534', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <Shield size={14} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>Consent records are stored securely in compliance with the Data Privacy Act of 2012 (R.A. 10173). Access is restricted to authorized barangay health personnel only.</span>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5' }}>
          <Shield size={32} color="#CBD5E1" style={{ marginBottom: 12 }} />
          <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No consent records found</p>
          <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 12px' }}>Capture patient consent before delivering health services.</p>
          <Btn size="sm" onClick={() => openModal()}><Plus size={13}/> Add First Consent</Btn>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#F8FAFC' }}>
                {['Patient', 'Consent Type', 'Method', 'Date', 'Expiry', 'Status', ''].map(h => (
                  <th key={h} style={{ padding: '10px 14px', fontSize: 11.5, fontWeight: 700, color: '#64748B', textAlign: 'left', borderBottom: '1px solid #E8EDF5', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => {
                const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date() && c.status === 'Active';
                return (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9', background: i % 2 ? '#FAFBFE' : '#fff' }}>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>{c.patientName}</div>
                      {c.residentId && <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{c.residentId}</div>}
                      {c.consentGivenBy && c.consentGivenBy !== c.patientName && (
                        <div style={{ fontSize: 11.5, color: '#64748B' }}>via {c.consentGivenBy} ({c.relationship})</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: 12.5, background: '#F1F5F9', borderRadius: 6, padding: '3px 8px', color: '#475569', fontWeight: 500 }}>{c.consentType}</span>
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#475569' }}>{c.method}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#475569', whiteSpace: 'nowrap' }}>{c.consentDate || '—'}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, whiteSpace: 'nowrap' }}>
                      {c.expiryDate ? (
                        <span style={{ color: isExpired ? '#DC2626' : '#475569' }}>
                          {c.expiryDate}{isExpired && ' (Expired)'}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <select
                        style={{ ...selectStyle, width: 110, padding: '4px 8px', fontSize: 12 }}
                        value={c.status}
                        onChange={e => updateStatus(c.id, e.target.value)}
                      >
                        {CONSENT_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setViewConsent(c)} title="View" style={{ width: 28, height: 28, borderRadius: 7, background: '#F0FDF4', border: '1px solid #BBF7D0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: ACCENT }}><Eye size={12}/></button>
                        <button onClick={() => openModal(c)} title="Edit" style={{ width: 28, height: 28, borderRadius: 7, background: '#EFF6FF', border: '1px solid #BFDBFE', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1D4ED8' }}><Edit size={12}/></button>
                        <button onClick={() => deleteConsent(c.id)} title="Delete" style={{ width: 28, height: 28, borderRadius: 7, background: '#FEF2F2', border: '1px solid #FECACA', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}><Trash2 size={12}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', background: '#F8FAFC', borderTop: '1px solid #E8EDF5', fontSize: 12, color: '#94A3B8' }}>
            Showing {filtered.length} of {consents.length} records
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewConsent && <ConsentViewModal consent={viewConsent} onClose={() => setViewConsent(null)} />}

      {/* Add / Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingConsent ? 'Edit Consent Record' : 'Capture Consent'}
        subtitle="Record patient consent for health services"
        icon={Shield}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setShowModal(false)}>Cancel</Btn>
            <Btn onClick={save} disabled={saving}>{saving ? 'Saving…' : <><Check size={14}/>{editingConsent ? 'Update' : 'Save Consent'}</>}</Btn>
          </>
        }
      >
        <FormErr msg={formErr} />

        {/* Patient */}
        <div style={{ background: '#F8FAFC', border: '1px solid #E8EDF5', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Patient Information</div>
          <Field label="Patient / Resident Name" required>
            <input style={inputStyle} value={form.patientName} onChange={e => setForm(p => ({ ...p, patientName: e.target.value }))} placeholder="Full name" />
          </Field>
          <Field label="Resident ID" hint="Link to an existing resident profile (optional)">
            <input style={inputStyle} value={form.residentId} onChange={e => setForm(p => ({ ...p, residentId: e.target.value }))} placeholder="e.g. RES-2025-0001" />
          </Field>
        </div>

        {/* Consent details */}
        <div style={{ background: '#F8FAFC', border: '1px solid #E8EDF5', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Consent Details</div>
          <Field label="Consent Type" required>
            <select style={selectStyle} value={form.consentType} onChange={e => setForm(p => ({ ...p, consentType: e.target.value }))}>
              {CONSENT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Method">
              <select style={selectStyle} value={form.method} onChange={e => setForm(p => ({ ...p, method: e.target.value }))}>
                {METHODS.map(m => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select style={selectStyle} value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                {CONSENT_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Consent Date" required>
              <input type="date" style={inputStyle} value={form.consentDate} onChange={e => setForm(p => ({ ...p, consentDate: e.target.value }))} />
            </Field>
            <Field label="Expiry Date" hint="Leave blank if no expiry">
              <input type="date" style={inputStyle} value={form.expiryDate} onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))} />
            </Field>
          </div>
        </div>

        {/* Consent given by */}
        <div style={{ background: '#F8FAFC', border: '1px solid #E8EDF5', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Who Gave Consent?</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Name of Consenting Party" hint="If different from patient">
              <input style={inputStyle} value={form.consentGivenBy} onChange={e => setForm(p => ({ ...p, consentGivenBy: e.target.value }))} placeholder={form.patientName || 'Same as patient'} />
            </Field>
            <Field label="Relationship to Patient">
              <select style={selectStyle} value={form.relationship} onChange={e => setForm(p => ({ ...p, relationship: e.target.value }))}>
                {RELATIONSHIPS.map(r => <option key={r}>{r}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Witness Name" hint="Health worker or official who witnessed">
            <input style={inputStyle} value={form.witnessName} onChange={e => setForm(p => ({ ...p, witnessName: e.target.value }))} placeholder="e.g. Nurse / BHW name" />
          </Field>
        </div>

        <Field label="Additional Notes">
          <textarea style={{ ...inputStyle, resize: 'vertical' }} rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any special conditions, remarks, or scope limitations…" />
        </Field>
      </Modal>
    </div>
  );
}