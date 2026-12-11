// src/components/health/HealthAlertBanners.jsx
// Dedicated Health Alert Banners — create, manage, and display health alerts
// Supports multiple alert types: outbreak, advisory, campaign, emergency, supply

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, Bell, Megaphone, Syringe, Package,
  X, Plus, Edit, Trash2, Save, Eye, EyeOff,
  ChevronDown, ChevronUp, Loader, ShieldAlert,
  BellRing, Info, CheckCircle, Zap, Heart,
  ToggleLeft, ToggleRight, RefreshCw, Pin,
} from 'lucide-react';

// ── Alert type definitions ────────────────────────────────────
const ALERT_TYPES = {
  outbreak: {
    label: 'Outbreak Alert',
    icon: AlertTriangle,
    color: '#DC2626',
    bg: '#FEF2F2',
    border: '#FECACA',
    headerBg: '#DC2626',
    priority: 1,
  },
  emergency: {
    label: 'Health Emergency',
    icon: ShieldAlert,
    color: '#9333EA',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    headerBg: '#7C3AED',
    priority: 2,
  },
  advisory: {
    label: 'Health Advisory',
    icon: Info,
    color: '#D97706',
    bg: '#FFFBEB',
    border: '#FDE68A',
    headerBg: '#D97706',
    priority: 3,
  },
  campaign: {
    label: 'Health Campaign',
    icon: Megaphone,
    color: '#2563EB',
    bg: '#EFF6FF',
    border: '#BFDBFE',
    headerBg: '#1D4ED8',
    priority: 4,
  },
  immunization: {
    label: 'Immunization Drive',
    icon: Syringe,
    color: '#0369A1',
    bg: '#F0F9FF',
    border: '#BAE6FD',
    headerBg: '#0369A1',
    priority: 4,
  },
  supply: {
    label: 'Supply Notice',
    icon: Package,
    color: '#059669',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    headerBg: '#047857',
    priority: 5,
  },
  general: {
    label: 'General Notice',
    icon: Bell,
    color: '#64748B',
    bg: '#F8FAFC',
    border: '#CBD5E1',
    headerBg: '#475569',
    priority: 6,
  },
};

const inputSt = {
  width: '100%', padding: '9px 12px', borderRadius: 9,
  border: '1.5px solid #E2E8F0', fontSize: 13.5, color: '#0F172A',
  background: '#FAFBFE', outline: 'none', fontFamily: 'inherit',
};

function Field({ label, required, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'flex', alignItems: 'center', gap: 4 }}>
        {label}{required && <span style={{ color: '#EF4444' }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: 11.5, color: '#94A3B8' }}>{hint}</span>}
    </div>
  );
}

// ── Single Alert Banner (display) ─────────────────────────────
export function AlertBanner({ alert, onDismiss, compact = false }) {
  const [expanded, setExpanded] = useState(!compact);
  const type = ALERT_TYPES[alert.alertType] || ALERT_TYPES.general;
  const Icon = type.icon;

  return (
    <div style={{
      borderRadius: 14,
      border: `1.5px solid ${type.border}`,
      background: type.bg,
      overflow: 'hidden',
      boxShadow: alert.pinned ? '0 4px 20px rgba(0,0,0,0.12)' : '0 1px 4px rgba(0,0,0,0.06)',
      transition: 'box-shadow 0.2s',
    }}>
      {/* Colored top stripe */}
      <div style={{ height: 3, background: type.color }} />

      <div style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: `${type.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
            <Icon size={17} color={type.color} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 9px', borderRadius: 20, background: `${type.color}15`, color: type.color }}>
                {type.label}
              </span>
              {alert.pinned && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#FFF7ED', color: '#EA580C', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Pin size={9} /> Pinned
                </span>
              )}
              {alert.expiresOn && (
                <span style={{ fontSize: 11, color: '#94A3B8' }}>Expires {alert.expiresOn}</span>
              )}
            </div>

            <h4 style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', margin: '0 0 5px', lineHeight: 1.4 }}>{alert.title}</h4>

            {(expanded || !compact) && alert.body && (
              <p style={{ fontSize: 13.5, color: '#374151', margin: '0 0 8px', lineHeight: 1.65 }}>{alert.body}</p>
            )}

            {expanded && alert.actionText && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: `${type.color}10`, border: `1px solid ${type.color}30`, borderRadius: 10, marginTop: 8 }}>
                <BellRing size={14} color={type.color} style={{ flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: type.color }}>{alert.actionText}</span>
              </div>
            )}

            {compact && alert.body && (
              <button onClick={() => setExpanded(!expanded)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: type.color, padding: 0, display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit', marginTop: 2 }}>
                {expanded ? <><ChevronUp size={12} /> Show less</> : <><ChevronDown size={12} /> Read more</>}
              </button>
            )}
          </div>

          {onDismiss && (
            <button onClick={() => onDismiss(alert.id)}
              style={{ width: 28, height: 28, borderRadius: 7, background: `${type.color}10`, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: type.color }}>
              <X size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Alert Modal (create/edit) ─────────────────────────────────
function AlertModal({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(initial || {
    alertType: 'advisory', title: '', body: '', actionText: '',
    expiresOn: '', pinned: false, active: true,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (open) { setForm(initial || { alertType: 'advisory', title: '', body: '', actionText: '', expiresOn: '', pinned: false, active: true }); setErr(''); } }, [open, initial]);

  const handleSave = async () => {
    if (!form.title.trim()) { setErr('Alert title is required.'); return; }
    if (!form.body.trim()) { setErr('Alert message is required.'); return; }
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  if (!open) return null;

  const preview = ALERT_TYPES[form.alertType] || ALERT_TYPES.general;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(10,18,35,0.55)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 600, maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 32px 80px rgba(10,18,35,0.22)', overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={17} color="#DC2626" />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>{initial ? 'Edit Alert' : 'New Health Alert'}</h2>
            <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>Create a health alert for the barangay</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={15} color="#64748B" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {err && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 10, fontSize: 13, color: '#DC2626', fontWeight: 500 }}>
              <AlertTriangle size={14} />{err}
            </div>
          )}

          {/* Alert Type Selector */}
          <Field label="Alert Type" required>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 }}>
              {Object.entries(ALERT_TYPES).map(([key, def]) => {
                const a = form.alertType === key;
                const TypeIcon = def.icon;
                return (
                  <button key={key} type="button" onClick={() => setForm(p => ({ ...p, alertType: key }))}
                    style={{ padding: '8px 6px', borderRadius: 9, border: `1.5px solid ${a ? def.color : '#E2E8F0'}`, background: a ? def.bg : '#fff', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, transition: 'all .12s' }}>
                    <TypeIcon size={14} color={a ? def.color : '#94A3B8'} />
                    <span style={{ fontSize: 11, fontWeight: a ? 700 : 500, color: a ? def.color : '#94A3B8', textAlign: 'center', lineHeight: 1.3 }}>{def.label}</span>
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Alert Title" required>
            <input className="hab-input" style={inputSt} value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Dengue Outbreak Alert — Purok 3" autoFocus />
          </Field>

          <Field label="Alert Message" required>
            <textarea className="hab-input" style={{ ...inputSt, resize: 'vertical' }} rows={4} value={form.body}
              onChange={e => setForm(p => ({ ...p, body: e.target.value }))}
              placeholder="Describe the health alert in detail. Include what residents should do, when, and where to go for help." />
          </Field>

          <Field label="Call to Action" hint="Optional — a bold action item displayed prominently">
            <input className="hab-input" style={inputSt} value={form.actionText}
              onChange={e => setForm(p => ({ ...p, actionText: e.target.value }))}
              placeholder="e.g. Visit the health center for free testing. Bring your health card." />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Expiration Date" hint="Leave blank to keep active indefinitely">
              <input type="date" className="hab-input" style={inputSt} value={form.expiresOn}
                onChange={e => setForm(p => ({ ...p, expiresOn: e.target.value }))} />
            </Field>
            <Field label="Options">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
                {[{ key: 'pinned', label: 'Pin to top', color: '#EA580C' }, { key: 'active', label: 'Active / visible', color: '#059669' }].map(opt => (
                  <div key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" id={opt.key} checked={form[opt.key]}
                      onChange={e => setForm(p => ({ ...p, [opt.key]: e.target.checked }))}
                      style={{ width: 15, height: 15, cursor: 'pointer', accentColor: opt.color }} />
                    <label htmlFor={opt.key} style={{ fontSize: 13, fontWeight: 500, color: '#374151', cursor: 'pointer' }}>{opt.label}</label>
                  </div>
                ))}
              </div>
            </Field>
          </div>

          {/* Live Preview */}
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Preview</p>
            <AlertBanner alert={{ ...form, id: 'preview' }} compact={false} />
          </div>
        </div>

        <div style={{ padding: '14px 24px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 9, border: '1.5px solid #E2E8F0', background: '#fff', fontSize: 13, fontWeight: 600, color: '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9, border: 'none', background: '#DC2626', color: '#fff', fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
            {saving ? <><Loader size={13} /> Saving…</> : <><Save size={13} /> {initial ? 'Update Alert' : 'Publish Alert'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export default function HealthAlertBanners() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('active');
  const [dismissed, setDismissed] = useState(new Set());

  useEffect(() => { loadAlerts(); }, []);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_alerts'), orderBy('systemInfo.createdAt', 'desc')));
      setAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {} finally { setLoading(false); }
  };

  const saveAlert = async (form) => {
    try {
      const { collection, addDoc, doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      if (editing) {
        await updateDoc(doc(db, 'health_alerts', editing.id), { ...form, 'systemInfo.updatedAt': serverTimestamp() });
        setAlerts(p => p.map(a => a.id === editing.id ? { ...a, ...form } : a));
      } else {
        const ref = await addDoc(collection(db, 'health_alerts'), { ...form, systemInfo: { createdAt: serverTimestamp() } });
        setAlerts(p => [{ id: ref.id, ...form }, ...p]);
      }
      setEditing(null);
    } catch (_) {}
  };

  const toggleActive = async (id, current) => {
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await updateDoc(doc(db, 'health_alerts', id), { active: !current });
      setAlerts(p => p.map(a => a.id === id ? { ...a, active: !current } : a));
    } catch (_) {}
  };

  const deleteAlert = async (id) => {
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await deleteDoc(doc(db, 'health_alerts', id));
      setAlerts(p => p.filter(a => a.id !== id));
    } catch (_) {}
  };

  const handleDismiss = (id) => setDismissed(p => new Set([...p, id]));

  const active = alerts.filter(a => a.active);
  const inactive = alerts.filter(a => !a.active);
  const pinned = active.filter(a => a.pinned);

  const sorted = [...alerts].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    const pa = ALERT_TYPES[a.alertType]?.priority ?? 9;
    const pb = ALERT_TYPES[b.alertType]?.priority ?? 9;
    return pa - pb;
  });

  const visible = sorted.filter(a => {
    if (filter === 'active') return a.active;
    if (filter === 'inactive') return !a.active;
    if (filter === 'pinned') return a.pinned;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`.hab-input:focus { border-color: #DC2626 !important; box-shadow: 0 0 0 3px rgba(220,38,38,0.10); }`}</style>

      {/* Active alerts display section */}
      {active.filter(a => !dismissed.has(a.id)).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BellRing size={14} color="#DC2626" />
            <p style={{ fontSize: 12.5, fontWeight: 700, color: '#DC2626', margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Active Health Alerts ({active.length})
            </p>
          </div>
          {sorted
            .filter(a => a.active && !dismissed.has(a.id))
            .map(a => <AlertBanner key={a.id} alert={a} onDismiss={handleDismiss} compact />)
          }
        </div>
      )}

      {/* Management card */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <AlertTriangle size={15} color="#DC2626" />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>Health Alert Banners</h3>
            <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>Manage health alerts displayed to residents and health workers</p>
          </div>

          {/* Stats pills */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { label: 'Active', count: active.length, color: '#059669', bg: '#ECFDF5' },
              { label: 'Pinned', count: pinned.length, color: '#EA580C', bg: '#FFF7ED' },
              { label: 'Draft', count: inactive.length, color: '#64748B', bg: '#F1F5F9' },
            ].map(s => (
              <span key={s.label} style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: s.bg, color: s.color }}>
                {s.count} {s.label}
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadAlerts} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <RefreshCw size={14} color="#64748B" />
            </button>
            <button onClick={() => { setEditing(null); setShowModal(true); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 9, border: 'none', background: '#DC2626', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              <Plus size={14} /> New Alert
            </button>
          </div>
        </div>

        {/* Filter */}
        <div style={{ padding: '10px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', gap: 6 }}>
          {[{ key: 'all', label: 'All' }, { key: 'active', label: 'Active' }, { key: 'pinned', label: 'Pinned' }, { key: 'inactive', label: 'Inactive' }].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              style={{ padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: filter === f.key ? 700 : 500, border: filter === f.key ? '1.5px solid #DC2626' : '1.5px solid #E2E8F0', background: filter === f.key ? '#FEF2F2' : '#fff', color: filter === f.key ? '#DC2626' : '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
        ) : visible.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 24px', color: '#94A3B8' }}>
            <Bell size={36} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px', color: '#374151' }}>No alerts found</p>
            <p style={{ fontSize: 13, margin: '0 0 16px' }}>Create a health alert to notify residents and staff.</p>
            <button onClick={() => { setEditing(null); setShowModal(true); }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 9, border: 'none', background: '#DC2626', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              <Plus size={14} /> Create Alert
            </button>
          </div>
        ) : (
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {visible.map(alert => {
              const type = ALERT_TYPES[alert.alertType] || ALERT_TYPES.general;
              const TypeIcon = type.icon;
              return (
                <div key={alert.id} style={{ borderRadius: 12, border: `1.5px solid ${type.border}`, background: alert.active ? type.bg : '#F8FAFC', overflow: 'hidden', transition: 'opacity 0.2s', opacity: alert.active ? 1 : 0.6 }}>
                  <div style={{ height: 2, background: alert.active ? type.color : '#CBD5E1' }} />
                  <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: `${type.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <TypeIcon size={16} color={alert.active ? type.color : '#94A3B8'} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: `${type.color}15`, color: type.color }}>{type.label}</span>
                        {alert.pinned && <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 20, background: '#FFF7ED', color: '#EA580C', display: 'flex', alignItems: 'center', gap: 3 }}><Pin size={9} /> Pinned</span>}
                        {alert.expiresOn && <span style={{ fontSize: 11.5, color: '#94A3B8' }}>Expires {alert.expiresOn}</span>}
                        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '1px 7px', borderRadius: 20, background: alert.active ? '#ECFDF5' : '#F1F5F9', color: alert.active ? '#059669' : '#64748B' }}>
                          {alert.active ? '● Active' : '○ Inactive'}
                        </span>
                      </div>
                      <h4 style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', margin: '0 0 4px' }}>{alert.title}</h4>
                      <p style={{ fontSize: 13, color: '#64748B', margin: 0, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{alert.body}</p>
                    </div>
                    {/* Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button onClick={() => toggleActive(alert.id, alert.active)}
                        title={alert.active ? 'Deactivate' : 'Activate'}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, border: `1px solid ${alert.active ? '#A7F3D0' : '#E2E8F0'}`, background: alert.active ? '#ECFDF5' : '#F8FAFC', fontSize: 12, fontWeight: 600, color: alert.active ? '#059669' : '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>
                        {alert.active ? <EyeOff size={12} /> : <Eye size={12} />}
                        {alert.active ? 'Hide' : 'Show'}
                      </button>
                      <button onClick={() => { setEditing(alert); setShowModal(true); }}
                        style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Edit size={13} color="#64748B" />
                      </button>
                      <button onClick={() => window.confirm('Delete this alert?') && deleteAlert(alert.id)}
                        style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Trash2 size={13} color="#DC2626" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AlertModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditing(null); }}
        initial={editing}
        onSave={saveAlert}
      />
    </div>
  );
}
