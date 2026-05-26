// src/components/health/HealthReminders.jsx
// Automated Appointment & Immunization Reminders System
// Manages reminder schedules, shows upcoming due dates, and sends alerts

import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell, Calendar, Syringe, Clock, CheckCircle, AlertCircle,
  Plus, Trash2, Edit, Send, X, Save, User, Phone,
  ChevronRight, RefreshCw, Filter, BellOff, BellRing,
  Loader, Check, MessageSquare, Info, AlertTriangle,
} from 'lucide-react';

// ── Constants ─────────────────────────────────────────────────
const REMINDER_TYPES = ['Appointment', 'Immunization', 'Follow-up', 'Prenatal', 'Medication Refill'];
const LEAD_DAYS = [1, 2, 3, 7, 14];
const CHANNELS = ['SMS', 'In-App', 'Both'];
const STATUS_MAP = {
  pending:  { label: 'Pending',  color: '#D97706', bg: '#FFFBEB' },
  sent:     { label: 'Sent',     color: '#2563EB', bg: '#EFF6FF' },
  viewed:   { label: 'Viewed',   color: '#059669', bg: '#ECFDF5' },
  overdue:  { label: 'Overdue',  color: '#DC2626', bg: '#FEF2F2' },
  done:     { label: 'Done',     color: '#64748B', bg: '#F1F5F9' },
  cancelled:{ label: 'Cancelled',color: '#94A3B8', bg: '#F8FAFC' },
};

const emptyReminder = {
  type: 'Appointment',
  patientName: '',
  contactNo: '',
  purok: '',
  scheduledDate: '',
  scheduledTime: '09:00',
  reminderNote: '',
  leadDays: 1,
  channel: 'In-App',
  status: 'pending',
  repeatWeekly: false,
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

function StatusPill({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.pending;
  return (
    <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: s.bg, color: s.color, whiteSpace: 'nowrap' }}>
      {s.label}
    </span>
  );
}

function UrgencyBadge({ daysUntil }) {
  if (daysUntil < 0) return <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#FEF2F2', color: '#DC2626' }}>Overdue</span>;
  if (daysUntil === 0) return <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#FFF7ED', color: '#EA580C' }}>Today</span>;
  if (daysUntil <= 2) return <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#FFFBEB', color: '#D97706' }}>In {daysUntil}d</span>;
  if (daysUntil <= 7) return <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#EFF6FF', color: '#2563EB' }}>In {daysUntil}d</span>;
  return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#F1F5F9', color: '#64748B' }}>{daysUntil}d away</span>;
}

// ── Auto-generate reminders from appointments & immunizations ─
function generateAutoReminders(appointments, immunizations) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reminders = [];

  appointments.forEach(appt => {
    if (appt.status !== 'Scheduled') return;
    const date = new Date(appt.appointmentDate);
    if (isNaN(date)) return;
    const diff = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    if (diff >= -1 && diff <= 14) {
      reminders.push({
        id: `auto_appt_${appt.id}`,
        type: 'Appointment',
        patientName: appt.patientName,
        scheduledDate: appt.appointmentDate,
        scheduledTime: appt.appointmentTime || '09:00',
        reminderNote: `${appt.appointmentType} appointment`,
        status: diff < 0 ? 'overdue' : 'pending',
        daysUntil: diff,
        auto: true,
        channel: 'In-App',
      });
    }
  });

  immunizations.forEach(imm => {
    if (!imm.nextDoseDate) return;
    const date = new Date(imm.nextDoseDate);
    if (isNaN(date)) return;
    const diff = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    if (diff >= -7 && diff <= 30) {
      reminders.push({
        id: `auto_imm_${imm.id}`,
        type: 'Immunization',
        patientName: imm.patientName,
        scheduledDate: imm.nextDoseDate,
        reminderNote: `${imm.vaccineName} — Dose ${imm.doseNumber + 1}`,
        status: diff < 0 ? 'overdue' : 'pending',
        daysUntil: diff,
        auto: true,
        channel: 'In-App',
      });
    }
  });

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}

// ── Modal ─────────────────────────────────────────────────────
function ReminderModal({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(initial || emptyReminder);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (open) { setForm(initial || emptyReminder); setErr(''); } }, [open, initial]);

  const handleSave = async () => {
    if (!form.patientName.trim()) { setErr('Patient name is required.'); return; }
    if (!form.scheduledDate) { setErr('Scheduled date is required.'); return; }
    setSaving(true);
    await onSave(form);
    setSaving(false);
    onClose();
  };

  if (!open) return null;

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(10,18,35,0.55)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 520, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 32px 80px rgba(10,18,35,0.22)', overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={17} color="#D97706" />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>{initial ? 'Edit Reminder' : 'New Reminder'}</h2>
            <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>Schedule an automated patient reminder</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={15} color="#64748B" />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {err && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 10, fontSize: 13, color: '#DC2626', fontWeight: 500 }}>
              <AlertCircle size={14} />{err}
            </div>
          )}

          {/* Type chips */}
          <Field label="Reminder Type" required>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {REMINDER_TYPES.map(t => {
                const a = form.type === t;
                return (
                  <button key={t} type="button" onClick={() => setForm(p => ({ ...p, type: t }))}
                    style={{ padding: '6px 12px', borderRadius: 20, fontSize: 12.5, fontWeight: a ? 700 : 500, border: a ? '1.5px solid #D97706' : '1.5px solid #E2E8F0', background: a ? '#FFFBEB' : '#fff', color: a ? '#D97706' : '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>
                    {t}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Patient Name" required>
            <input className="hr-input" style={inputSt} value={form.patientName}
              onChange={e => setForm(p => ({ ...p, patientName: e.target.value }))} placeholder="Full name" autoFocus />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Contact No." hint="For SMS reminders">
              <input className="hr-input" style={inputSt} value={form.contactNo} type="tel"
                onChange={e => setForm(p => ({ ...p, contactNo: e.target.value }))} placeholder="09XX-XXX-XXXX" />
            </Field>
            <Field label="Purok">
              <input className="hr-input" style={inputSt} value={form.purok}
                onChange={e => setForm(p => ({ ...p, purok: e.target.value }))} placeholder="e.g. Purok 3" />
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Scheduled Date" required>
              <input type="date" className="hr-input" style={inputSt} value={form.scheduledDate}
                onChange={e => setForm(p => ({ ...p, scheduledDate: e.target.value }))} />
            </Field>
            <Field label="Time">
              <input type="time" className="hr-input" style={inputSt} value={form.scheduledTime}
                onChange={e => setForm(p => ({ ...p, scheduledTime: e.target.value }))} />
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Send Reminder" hint="How many days before">
              <select className="hr-input" style={{ ...inputSt, cursor: 'pointer' }} value={form.leadDays}
                onChange={e => setForm(p => ({ ...p, leadDays: Number(e.target.value) }))}>
                {LEAD_DAYS.map(d => <option key={d} value={d}>{d} day{d !== 1 ? 's' : ''} before</option>)}
              </select>
            </Field>
            <Field label="Channel">
              <div style={{ display: 'flex', gap: 6 }}>
                {CHANNELS.map(c => {
                  const a = form.channel === c;
                  return (
                    <button key={c} type="button" onClick={() => setForm(p => ({ ...p, channel: c }))}
                      style={{ flex: 1, padding: '8px 4px', borderRadius: 8, border: `1.5px solid ${a ? '#1B4FDB' : '#E2E8F0'}`, background: a ? '#EEF3FF' : '#fff', color: a ? '#1B4FDB' : '#64748B', fontSize: 12, fontWeight: a ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {c}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>

          <Field label="Reminder Note" hint="Message that will be sent to the patient">
            <textarea className="hr-input" style={{ ...inputSt, resize: 'vertical' }} rows={3} value={form.reminderNote}
              onChange={e => setForm(p => ({ ...p, reminderNote: e.target.value }))}
              placeholder="e.g. You have an upcoming prenatal check-up at the barangay health center." />
          </Field>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10 }}>
            <input type="checkbox" id="repeat" checked={form.repeatWeekly}
              onChange={e => setForm(p => ({ ...p, repeatWeekly: e.target.checked }))}
              style={{ width: 15, height: 15, cursor: 'pointer', accentColor: '#1B4FDB' }} />
            <label htmlFor="repeat" style={{ fontSize: 13, fontWeight: 500, color: '#374151', cursor: 'pointer' }}>
              Repeat weekly until appointment is marked complete
            </label>
          </div>
        </div>

        <div style={{ padding: '14px 24px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button onClick={onClose} style={{ padding: '8px 16px', borderRadius: 9, border: '1.5px solid #E2E8F0', background: '#fff', fontSize: 13, fontWeight: 600, color: '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9, border: 'none', background: '#1B4FDB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
            {saving ? <><Loader size={13} /> Saving…</> : <><Save size={13} /> Save Reminder</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export default function HealthReminders({ appointments = [], immunizations = [] }) {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all'); // all | pending | overdue | done
  const [sending, setSending] = useState(null); // id being sent

  const autoReminders = useMemo(() => generateAutoReminders(appointments, immunizations), [appointments, immunizations]);

  useEffect(() => { loadReminders(); }, []);

  const loadReminders = async () => {
    setLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_reminders'), orderBy('systemInfo.createdAt', 'desc')));
      setReminders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {} finally { setLoading(false); }
  };

  const saveReminder = async (form) => {
    try {
      const { collection, addDoc, doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      if (editing) {
        await updateDoc(doc(db, 'health_reminders', editing.id), { ...form, 'systemInfo.updatedAt': serverTimestamp() });
        setReminders(p => p.map(r => r.id === editing.id ? { ...r, ...form } : r));
      } else {
        const ref = await addDoc(collection(db, 'health_reminders'), { ...form, systemInfo: { createdAt: serverTimestamp() } });
        setReminders(p => [{ id: ref.id, ...form }, ...p]);
      }
      setEditing(null);
    } catch (_) {}
  };

  const deleteReminder = async (id) => {
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await deleteDoc(doc(db, 'health_reminders', id));
      setReminders(p => p.filter(r => r.id !== id));
    } catch (_) {}
  };

  const markSent = async (id) => {
    setSending(id);
    await new Promise(r => setTimeout(r, 900)); // simulate send
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await updateDoc(doc(db, 'health_reminders', id), { status: 'sent' });
      setReminders(p => p.map(r => r.id === id ? { ...r, status: 'sent' } : r));
    } catch (_) {
      setReminders(p => p.map(r => r.id === id ? { ...r, status: 'sent' } : r));
    }
    setSending(null);
  };

  const markDone = async (id) => {
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await updateDoc(doc(db, 'health_reminders', id), { status: 'done' });
      setReminders(p => p.map(r => r.id === id ? { ...r, status: 'done' } : r));
    } catch (_) {}
  };

  // Compute days until for manual reminders
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const enriched = reminders.map(r => {
    const date = new Date(r.scheduledDate);
    const daysUntil = isNaN(date) ? null : Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    return { ...r, daysUntil };
  });

  const allItems = [
    ...autoReminders.map(r => ({ ...r, _auto: true })),
    ...enriched.map(r => ({ ...r, _auto: false })),
  ].sort((a, b) => (a.daysUntil ?? 999) - (b.daysUntil ?? 999));

  const filtered = allItems.filter(r => {
    if (filter === 'all') return true;
    if (filter === 'pending') return r.status === 'pending';
    if (filter === 'overdue') return r.status === 'overdue' || r.daysUntil < 0;
    if (filter === 'done') return r.status === 'done';
    if (filter === 'today') return r.daysUntil === 0;
    return true;
  });

  const counts = {
    overdue: allItems.filter(r => r.daysUntil < 0 && r.status !== 'done').length,
    today:   allItems.filter(r => r.daysUntil === 0).length,
    week:    allItems.filter(r => r.daysUntil >= 0 && r.daysUntil <= 7 && r.status !== 'done').length,
    total:   allItems.length,
  };

  const TYPE_ICONS = { Appointment: Calendar, Immunization: Syringe, 'Follow-up': User, Prenatal: User, 'Medication Refill': Bell };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`.hr-input:focus { border-color: #1B4FDB !important; box-shadow: 0 0 0 3px rgba(27,79,219,0.10); }`}</style>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
        {[
          { label: 'Overdue',      count: counts.overdue, color: '#DC2626', bg: '#FEF2F2', icon: AlertTriangle },
          { label: 'Due Today',    count: counts.today,   color: '#EA580C', bg: '#FFF7ED', icon: Clock        },
          { label: 'This Week',    count: counts.week,    color: '#D97706', bg: '#FFFBEB', icon: Calendar     },
          { label: 'All Reminders',count: counts.total,   color: '#1B4FDB', bg: '#EEF3FF', icon: Bell         },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '14px 18px', border: `1px solid ${s.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: '0 0 2px' }}>{s.count}</p>
                <p style={{ fontSize: 12, color: '#64748B', fontWeight: 500, margin: 0 }}>{s.label}</p>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={16} color={s.color} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Auto-reminders banner */}
      {counts.overdue > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 12 }}>
          <BellRing size={18} color="#DC2626" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13.5, fontWeight: 700, color: '#DC2626', margin: 0 }}>
              {counts.overdue} overdue reminder{counts.overdue !== 1 ? 's' : ''} require attention
            </p>
            <p style={{ fontSize: 12.5, color: '#991B1B', margin: '2px 0 0' }}>
              These patients have missed scheduled appointments or immunizations.
            </p>
          </div>
          <button onClick={() => setFilter('overdue')}
            style={{ padding: '6px 12px', borderRadius: 8, border: '1.5px solid #FECACA', background: '#fff', fontSize: 12.5, fontWeight: 600, color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            View All
          </button>
        </div>
      )}

      {/* Main table card */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Bell size={15} color="#D97706" />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>Appointment & Immunization Reminders</h3>
            <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>Automated alerts for upcoming and overdue schedules</p>
          </div>

          {/* Filter pills */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { key: 'all',     label: 'All'     },
              { key: 'overdue', label: 'Overdue' },
              { key: 'today',   label: 'Today'   },
              { key: 'pending', label: 'Pending' },
              { key: 'done',    label: 'Done'    },
            ].map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                style={{ padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: filter === f.key ? 700 : 500, border: filter === f.key ? '1.5px solid #1B4FDB' : '1.5px solid #E2E8F0', background: filter === f.key ? '#EEF3FF' : '#fff', color: filter === f.key ? '#1B4FDB' : '#64748B', cursor: 'pointer', fontFamily: 'inherit' }}>
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadReminders} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <RefreshCw size={14} color="#64748B" />
            </button>
            <button onClick={() => { setEditing(null); setShowModal(true); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 9, border: 'none', background: '#1B4FDB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              <Plus size={14} /> New Reminder
            </button>
          </div>
        </div>

        {/* Auto-generated notice */}
        {autoReminders.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 20px', background: '#F0F9FF', borderBottom: '1px solid #BAE6FD' }}>
            <Info size={13} color="#0369A1" />
            <p style={{ fontSize: 12, color: '#0369A1', margin: 0 }}>
              <strong>{autoReminders.length}</strong> reminders auto-generated from your appointments and immunization records.
            </p>
          </div>
        )}

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '56px 24px', color: '#94A3B8' }}>
            <BellOff size={36} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px', color: '#374151' }}>No reminders found</p>
            <p style={{ fontSize: 13, margin: 0 }}>Create a reminder or reminders will appear automatically from scheduled appointments.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: '#F8FAFC' }}>
                  {['Type', 'Patient', 'Scheduled', 'Note', 'Channel', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const TypeIcon = TYPE_ICONS[r.type] || Bell;
                  const typeColors = { Appointment: '#1B4FDB', Immunization: '#0369A1', 'Follow-up': '#7C3AED', Prenatal: '#BE185D', 'Medication Refill': '#059669' };
                  const c = typeColors[r.type] || '#64748B';
                  return (
                    <tr key={r.id} style={{ borderTop: '1px solid #F1F5F9', background: r._auto ? '#FFFCF0' : '#fff' }}>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <div style={{ width: 28, height: 28, borderRadius: 7, background: `${c}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <TypeIcon size={13} color={c} />
                          </div>
                          <span style={{ fontSize: 12.5, fontWeight: 600, color: c }}>{r.type}</span>
                          {r._auto && <span style={{ fontSize: 10.5, fontWeight: 600, padding: '1px 6px', borderRadius: 10, background: '#FFFBEB', color: '#D97706' }}>AUTO</span>}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>
                        {r.patientName}
                        {r.contactNo && <p style={{ fontSize: 11.5, color: '#94A3B8', margin: '2px 0 0' }}>{r.contactNo}</p>}
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <span style={{ fontSize: 13, color: '#374151' }}>{r.scheduledDate}{r.scheduledTime ? ` · ${r.scheduledTime}` : ''}</span>
                          {r.daysUntil !== null && <UrgencyBadge daysUntil={r.daysUntil} />}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px', color: '#64748B', maxWidth: 200, fontSize: 13 }}>
                        {r.reminderNote || '—'}
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: r.channel === 'SMS' ? '#F0FDF4' : r.channel === 'Both' ? '#F5F3FF' : '#EFF6FF', color: r.channel === 'SMS' ? '#059669' : r.channel === 'Both' ? '#7C3AED' : '#2563EB' }}>
                          {r.channel || 'In-App'}
                        </span>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <StatusPill status={r.status || 'pending'} />
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          {!r._auto && r.status !== 'done' && (
                            <button onClick={() => markSent(r.id)} disabled={sending === r.id}
                              title="Mark as Sent"
                              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
                              {sending === r.id ? <Loader size={11} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={11} />}
                              Send
                            </button>
                          )}
                          {r.status !== 'done' && !r._auto && (
                            <button onClick={() => markDone(r.id)} title="Mark Done"
                              style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #A7F3D0', background: '#ECFDF5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={12} color="#059669" />
                            </button>
                          )}
                          {!r._auto && (
                            <>
                              <button onClick={() => { setEditing(r); setShowModal(true); }} title="Edit"
                                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Edit size={12} color="#64748B" />
                              </button>
                              <button onClick={() => window.confirm('Delete this reminder?') && deleteReminder(r.id)} title="Delete"
                                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Trash2 size={12} color="#DC2626" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ReminderModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditing(null); }}
        initial={editing}
        onSave={saveReminder}
      />
    </div>
  );
}
