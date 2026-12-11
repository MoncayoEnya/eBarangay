// src/components/health/ProgramParticipation.jsx
// Individual Health Program Participation Tracking
// Integrates with the existing health_campaigns Firestore collection
// and adds a new health_program_enrollments collection.

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, Plus, X, Edit, Trash2, Check, Search,
  AlertCircle, ChevronDown, UserCheck, UserX,
  Calendar, ClipboardList, BarChart2, Download,
  Megaphone, FileText, Activity,
} from 'lucide-react';
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, query, orderBy, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../services/firebase';

// ── Constants ─────────────────────────────────────────────────────────────────

const ATTENDANCE_STATUSES = ['Attended', 'Absent', 'Excused'];
const ENROLLMENT_STATUSES = ['Active', 'Completed', 'Dropped'];

const emptyEnrollment = {
  residentName: '',
  residentId: '',
  purok: '',
  age: '',
  gender: '',
  contactNumber: '',
  status: 'Active',
  enrolledDate: '',
  notes: '',
};

// ── Shared UI primitives (self-contained so component works standalone) ────────

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 9,
  border: '1.5px solid #E2E8F0', fontSize: 13.5, color: '#0F172A',
  background: '#FAFBFE', outline: 'none', fontFamily: 'inherit',
  boxSizing: 'border-box',
};
const selectStyle = { ...inputStyle, cursor: 'pointer' };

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
  const sizes   = { sm: { padding: '6px 12px', fontSize: 12.5 }, md: { padding: '9px 18px', fontSize: 13.5 } };
  const variants = {
    primary: { background: '#1B4FDB', color: '#fff', border: 'none' },
    ghost:   { background: '#F1F5F9', color: '#475569', border: '1px solid #E2E8F0' },
    danger:  { background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' },
    success: { background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0' },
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
    Active:    ['#1D4ED8', '#EFF6FF'],
    Completed: ['#059669', '#ECFDF5'],
    Dropped:   ['#DC2626', '#FEF2F2'],
    Attended:  ['#059669', '#ECFDF5'],
    Absent:    ['#DC2626', '#FEF2F2'],
    Excused:   ['#D97706', '#FFFBEB'],
    Planned:   ['#2563EB', '#EFF6FF'],
    Ongoing:   ['#D97706', '#FFFBEB'],
    Cancelled: ['#94A3B8', '#F8FAFC'],
  };
  const [c, bg] = map[status] || ['#64748B', '#F1F5F9'];
  return (
    <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: bg, color: c, whiteSpace: 'nowrap' }}>
      {status}
    </span>
  );
}

function Modal({ open, onClose, title, subtitle, icon: Icon, maxWidth = 540, children, footer }) {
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
          <div style={{ width: 40, height: 40, borderRadius: 12, background: '#1B4FDB15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={19} color="#1B4FDB" />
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

// ── Attendance Log sub-component ──────────────────────────────────────────────

function AttendanceLog({ campaignId, campaignTitle, onClose }) {
  const [logs, setLogs]               = useState([]);
  const [loading, setLoading]         = useState(true);
  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm]         = useState({ sessionDate: '', sessionLabel: '' });
  const [enrollments, setEnrollments] = useState([]);
  const [attendance, setAttendance]   = useState({});   // enrollmentId -> status
  const [saving, setSaving]           = useState(false);
  const [err, setErr]                 = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'health_attendance_logs'),
          where('campaignId', '==', campaignId),
          orderBy('systemInfo.createdAt', 'desc'))
      );
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { /* silent */ }
    setLoading(false);
  }, [campaignId]);

  const loadEnrollments = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(collection(db, 'health_program_enrollments'), where('campaignId', '==', campaignId))
      );
      setEnrollments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { /* silent */ }
  }, [campaignId]);

  useEffect(() => { loadLogs(); loadEnrollments(); }, [loadLogs, loadEnrollments]);

  const openNewLog = () => {
    setLogForm({ sessionDate: new Date().toISOString().split('T')[0], sessionLabel: '' });
    const init = {};
    enrollments.forEach(e => { init[e.id] = 'Attended'; });
    setAttendance(init);
    setErr('');
    setShowLogModal(true);
  };

  const saveLog = async () => {
    if (!logForm.sessionDate) { setErr('Session date is required.'); return; }
    setSaving(true);
    try {
      const records = enrollments.map(e => ({
        enrollmentId: e.id,
        residentName: e.residentName,
        residentId: e.residentId || null,
        status: attendance[e.id] || 'Attended',
      }));
      await addDoc(collection(db, 'health_attendance_logs'), {
        campaignId,
        campaignTitle,
        sessionDate: logForm.sessionDate,
        sessionLabel: logForm.sessionLabel || `Session ${logs.length + 1}`,
        records,
        totalAttended: records.filter(r => r.status === 'Attended').length,
        systemInfo: { createdAt: serverTimestamp() },
      });
      setShowLogModal(false);
      loadLogs();
    } catch (e) { setErr(e.message); }
    setSaving(false);
  };

  const deleteLog = async (id) => {
    if (!window.confirm('Delete this attendance log?')) return;
    await deleteDoc(doc(db, 'health_attendance_logs', id));
    loadLogs();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0F172A' }}>Attendance Logs</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#94A3B8' }}>{campaignTitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Btn size="sm" onClick={openNewLog} disabled={enrollments.length === 0}><Plus size={13}/> Log Session</Btn>
          <Btn size="sm" variant="ghost" onClick={onClose}><X size={13}/> Close</Btn>
        </div>
      </div>

      {enrollments.length === 0 && (
        <div style={{ padding: '14px 18px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, fontSize: 13, color: '#92400E' }}>
          No enrolled participants yet. Enroll residents first to log attendance.
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
      ) : logs.length === 0 ? (
        <div style={{ padding: '40px 24px', textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
          No attendance sessions recorded yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {logs.map(log => {
            const attended = log.records?.filter(r => r.status === 'Attended').length || 0;
            const total    = log.records?.length || 0;
            const pct      = total ? Math.round((attended / total) * 100) : 0;
            return (
              <div key={log.id} style={{ background: '#F8FAFC', border: '1px solid #E8EDF5', borderRadius: 12, padding: '14px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0F172A' }}>{log.sessionLabel}</div>
                    <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }}>{log.sessionDate}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>{attended}/{total}</div>
                      <div style={{ fontSize: 11.5, color: '#94A3B8' }}>attended ({pct}%)</div>
                    </div>
                    <button onClick={() => deleteLog(log.id)} style={{ width: 28, height: 28, borderRadius: 7, background: '#FEF2F2', border: '1px solid #FECACA', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}>
                      <Trash2 size={12}/>
                    </button>
                  </div>
                </div>
                {log.records && log.records.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {log.records.map((r, i) => (
                      <span key={i} style={{
                        fontSize: 11.5, padding: '3px 8px', borderRadius: 20, fontWeight: 500,
                        background: r.status === 'Attended' ? '#ECFDF5' : r.status === 'Absent' ? '#FEF2F2' : '#FFFBEB',
                        color:      r.status === 'Attended' ? '#059669' : r.status === 'Absent' ? '#DC2626' : '#D97706',
                      }}>
                        {r.residentName} · {r.status}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Log Session Modal */}
      <Modal open={showLogModal} onClose={() => setShowLogModal(false)} title="Log Attendance Session" icon={ClipboardList}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setShowLogModal(false)}>Cancel</Btn>
            <Btn onClick={saveLog} disabled={saving}>{saving ? 'Saving…' : <><Check size={14}/> Save Log</>}</Btn>
          </>
        }
      >
        <FormErr msg={err} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Session Date" required>
            <input type="date" style={inputStyle} value={logForm.sessionDate} onChange={e => setLogForm(p => ({ ...p, sessionDate: e.target.value }))} />
          </Field>
          <Field label="Session Label">
            <input style={inputStyle} value={logForm.sessionLabel} onChange={e => setLogForm(p => ({ ...p, sessionLabel: e.target.value }))} placeholder={`Session ${logs.length + 1}`} />
          </Field>
        </div>

        {enrollments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>Mark Attendance ({enrollments.length} participants)</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
              <Btn size="sm" variant="success" onClick={() => { const a = {}; enrollments.forEach(e => { a[e.id] = 'Attended'; }); setAttendance(a); }}><UserCheck size={12}/> All Present</Btn>
              <Btn size="sm" variant="danger"  onClick={() => { const a = {}; enrollments.forEach(e => { a[e.id] = 'Absent'; });   setAttendance(a); }}><UserX size={12}/> All Absent</Btn>
            </div>
            {enrollments.map(enr => (
              <div key={enr.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#F8FAFC', borderRadius: 9, border: '1px solid #E8EDF5' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#0F172A' }}>{enr.residentName}</div>
                  {enr.purok && <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{enr.purok}</div>}
                </div>
                <select
                  style={{ ...selectStyle, width: 110, padding: '5px 8px', fontSize: 12 }}
                  value={attendance[enr.id] || 'Attended'}
                  onChange={e => setAttendance(p => ({ ...p, [enr.id]: e.target.value }))}
                >
                  {ATTENDANCE_STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ── Main ProgramParticipation Component ───────────────────────────────────────

export default function ProgramParticipation() {
  // Campaign list (from existing health_campaigns collection)
  const [campaigns, setCampaigns]             = useState([]);
  const [campLoading, setCampLoading]         = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [view, setView]                       = useState('campaigns');   // 'campaigns' | 'participants' | 'attendance'

  // Enrollment state
  const [enrollments, setEnrollments]         = useState([]);
  const [enrLoading, setEnrLoading]           = useState(false);
  const [showEnrModal, setShowEnrModal]       = useState(false);
  const [editingEnr, setEditingEnr]           = useState(null);
  const [enrForm, setEnrForm]                 = useState(emptyEnrollment);
  const [saving, setSaving]                   = useState(false);
  const [formErr, setFormErr]                 = useState('');
  const [search, setSearch]                   = useState('');

  // Summary stats across all campaigns
  const [globalStats, setGlobalStats]         = useState({ totalEnrolled: 0, totalAttended: 0, sessions: 0 });

  const loadCampaigns = async () => {
    setCampLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'health_campaigns'), orderBy('systemInfo.createdAt', 'desc'))
      );
      setCampaigns(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { /* silent */ }
    setCampLoading(false);
  };

  const loadGlobalStats = async () => {
    try {
      const [enrSnap, logSnap] = await Promise.all([
        getDocs(collection(db, 'health_program_enrollments')),
        getDocs(collection(db, 'health_attendance_logs')),
      ]);
      let totalAttended = 0;
      logSnap.forEach(d => { totalAttended += d.data().totalAttended || 0; });
      setGlobalStats({ totalEnrolled: enrSnap.size, totalAttended, sessions: logSnap.size });
    } catch { /* silent */ }
  };

  const loadEnrollments = async (campaignId) => {
    setEnrLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'health_program_enrollments'),
          where('campaignId', '==', campaignId),
          orderBy('systemInfo.createdAt', 'desc'))
      );
      setEnrollments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch { /* silent */ }
    setEnrLoading(false);
  };

  useEffect(() => { loadCampaigns(); loadGlobalStats(); }, []);

  const openCampaign = (camp) => {
    setSelectedCampaign(camp);
    setSearch('');
    loadEnrollments(camp.id);
    setView('participants');
  };

  const openEnrModal = (enr = null) => {
    setEditingEnr(enr);
    setEnrForm(enr ? {
      residentName: enr.residentName || '',
      residentId: enr.residentId || '',
      purok: enr.purok || '',
      age: enr.age || '',
      gender: enr.gender || '',
      contactNumber: enr.contactNumber || '',
      status: enr.status || 'Active',
      enrolledDate: enr.enrolledDate || '',
      notes: enr.notes || '',
    } : { ...emptyEnrollment, enrolledDate: new Date().toISOString().split('T')[0] });
    setFormErr('');
    setShowEnrModal(true);
  };

  const saveEnrollment = async () => {
    if (!enrForm.residentName.trim()) { setFormErr('Resident name is required.'); return; }
    if (!enrForm.enrolledDate) { setFormErr('Enrollment date is required.'); return; }
    setSaving(true);
    try {
      const payload = {
        ...enrForm,
        campaignId: selectedCampaign.id,
        campaignTitle: selectedCampaign.title,
        'systemInfo.updatedAt': serverTimestamp(),
      };
      if (editingEnr) {
        await updateDoc(doc(db, 'health_program_enrollments', editingEnr.id), payload);
      } else {
        await addDoc(collection(db, 'health_program_enrollments'), {
          ...payload,
          systemInfo: { createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        });
      }
      setShowEnrModal(false);
      loadEnrollments(selectedCampaign.id);
      loadGlobalStats();
    } catch (e) { setFormErr(e.message); }
    setSaving(false);
  };

  const deleteEnrollment = async (id) => {
    if (!window.confirm('Remove this participant from the program?')) return;
    await deleteDoc(doc(db, 'health_program_enrollments', id));
    loadEnrollments(selectedCampaign.id);
    loadGlobalStats();
  };

  const updateEnrStatus = async (id, status) => {
    await updateDoc(doc(db, 'health_program_enrollments', id), { status, 'systemInfo.updatedAt': serverTimestamp() });
    setEnrollments(p => p.map(e => e.id === id ? { ...e, status } : e));
  };

  const exportCSV = () => {
    if (!enrollments.length) return;
    const rows = [
      ['Name', 'Resident ID', 'Purok', 'Age', 'Gender', 'Contact', 'Status', 'Enrolled Date', 'Notes'],
      ...enrollments.map(e => [e.residentName, e.residentId || '', e.purok || '', e.age || '', e.gender || '', e.contactNumber || '', e.status, e.enrolledDate || '', e.notes || '']),
    ];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a   = document.createElement('a');
    a.href = url; a.download = `${selectedCampaign.title.replace(/\s+/g, '_')}_participants.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  // ── Filtered lists ──────────────────────────────────────────────────────────
  const filteredCamps = campaigns.filter(c =>
    !search || c.title?.toLowerCase().includes(search.toLowerCase()) || c.category?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredEnr = enrollments.filter(e =>
    !search || e.residentName?.toLowerCase().includes(search.toLowerCase()) || e.purok?.toLowerCase().includes(search.toLowerCase())
  );

  // ── Stat bar for campaign card ──────────────────────────────────────────────
  function CampaignParticipantBar({ campaignId }) {
    const [count, setCount] = useState(null);
    useEffect(() => {
      getDocs(query(collection(db, 'health_program_enrollments'), where('campaignId', '==', campaignId)))
        .then(s => setCount(s.size)).catch(() => setCount(0));
    }, [campaignId]);
    if (count === null) return <span style={{ fontSize: 12, color: '#94A3B8' }}>loading…</span>;
    return <span style={{ fontSize: 12, fontWeight: 600, color: '#1B4FDB' }}>{count} enrolled</span>;
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Header breadcrumb */}
      {view !== 'campaigns' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: '#64748B' }}>
          <button onClick={() => { setView('campaigns'); setSelectedCampaign(null); setSearch(''); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1B4FDB', fontWeight: 600, fontSize: 13.5, padding: 0 }}>
            Programs
          </button>
          <span>/</span>
          <span style={{ fontWeight: 600, color: '#0F172A' }}>{selectedCampaign?.title}</span>
          {view === 'attendance' && (
            <>
              <span>/</span>
              <span style={{ fontWeight: 600, color: '#0F172A' }}>Attendance</span>
            </>
          )}
        </div>
      )}

      {/* Global Stats */}
      {view === 'campaigns' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
          {[
            { label: 'Total Enrolled', value: globalStats.totalEnrolled, color: '#1B4FDB', bg: '#EFF6FF', icon: Users },
            { label: 'Attendance Logged', value: globalStats.totalAttended, color: '#059669', bg: '#ECFDF5', icon: UserCheck },
            { label: 'Sessions Recorded', value: globalStats.sessions, color: '#D97706', bg: '#FFFBEB', icon: Calendar },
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
      )}

      {/* Search bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input
            style={{ ...inputStyle, paddingLeft: 32 }}
            placeholder={view === 'campaigns' ? 'Search programs…' : 'Search participants…'}
            value={search} onChange={e => setSearch(e.target.value)}
          />
        </div>
        {view === 'participants' && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Btn size="sm" variant="ghost" onClick={exportCSV} disabled={enrollments.length === 0}><Download size={13}/> Export CSV</Btn>
            <Btn size="sm" variant="ghost" onClick={() => setView('attendance')}><ClipboardList size={13}/> Attendance</Btn>
            <Btn size="sm" onClick={() => openEnrModal()}><Plus size={13}/> Enroll Participant</Btn>
          </div>
        )}
      </div>

      {/* CAMPAIGN LIST VIEW */}
      {view === 'campaigns' && (
        <>
          {campLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading programs…</div>
          ) : filteredCamps.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5' }}>
              <Megaphone size={32} color="#CBD5E1" style={{ marginBottom: 12 }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No programs found</p>
              <p style={{ fontSize: 13, color: '#94A3B8', margin: 0 }}>Create health campaigns first from the Campaigns tab.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 12 }}>
              {filteredCamps.map(camp => {
                const sC = { Planned:'#2563EB', Ongoing:'#D97706', Completed:'#059669', Cancelled:'#94A3B8' }[camp.status] || '#94A3B8';
                return (
                  <div key={camp.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', overflow: 'hidden', boxShadow: '0 1px 4px rgba(15,23,42,0.05)', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                    onClick={() => openCampaign(camp)}>
                    <div style={{ height: 3, background: sC }} />
                    <div style={{ padding: '16px 18px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <h4 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#0F172A', flex: 1, marginRight: 10 }}>{camp.title}</h4>
                        <StatusPill status={camp.status} />
                      </div>
                      <div style={{ display: 'flex', gap: 8, fontSize: 12, color: '#64748B', flexWrap: 'wrap', marginBottom: 12 }}>
                        <span style={{ background: '#F1F5F9', borderRadius: 6, padding: '2px 7px', fontWeight: 500 }}>{camp.category}</span>
                        {camp.targetDate && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={11}/>{camp.targetDate}</span>}
                        {camp.targetCount && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={11}/>{camp.targetCount} target</span>}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #F1F5F9' }}>
                        <CampaignParticipantBar campaignId={camp.id} />
                        <span style={{ fontSize: 12, color: '#94A3B8' }}>Click to manage →</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* PARTICIPANT LIST VIEW */}
      {view === 'participants' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Summary pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[['Active','#1D4ED8','#EFF6FF'], ['Completed','#059669','#ECFDF5'], ['Dropped','#DC2626','#FEF2F2']].map(([s,c,bg]) => (
              <span key={s} style={{ fontSize: 12.5, fontWeight: 600, padding: '4px 12px', borderRadius: 20, background: bg, color: c }}>
                {enrollments.filter(e => e.status === s).length} {s}
              </span>
            ))}
          </div>

          {enrLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
          ) : filteredEnr.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5' }}>
              <Users size={32} color="#CBD5E1" style={{ marginBottom: 12 }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No participants enrolled</p>
              <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 12px' }}>Start enrolling residents in this program.</p>
              <Btn size="sm" onClick={() => openEnrModal()}><Plus size={13}/> Enroll First Participant</Btn>
            </div>
          ) : (
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC' }}>
                    {['Name', 'Purok', 'Age / Gender', 'Contact', 'Status', 'Enrolled', ''].map(h => (
                      <th key={h} style={{ padding: '10px 14px', fontSize: 11.5, fontWeight: 700, color: '#64748B', textAlign: 'left', borderBottom: '1px solid #E8EDF5', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredEnr.map((enr, i) => (
                    <tr key={enr.id} style={{ borderBottom: '1px solid #F1F5F9', background: i % 2 ? '#FAFBFE' : '#fff' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>{enr.residentName}</div>
                        {enr.residentId && <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{enr.residentId}</div>}
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#475569' }}>{enr.purok || '—'}</td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#475569' }}>{enr.age ? `${enr.age} / ${enr.gender || '?'}` : enr.gender || '—'}</td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#475569' }}>{enr.contactNumber || '—'}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <select
                          style={{ ...selectStyle, width: 110, padding: '4px 8px', fontSize: 12 }}
                          value={enr.status}
                          onChange={e => updateEnrStatus(enr.id, e.target.value)}
                        >
                          {ENROLLMENT_STATUSES.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12.5, color: '#64748B', whiteSpace: 'nowrap' }}>{enr.enrolledDate || '—'}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button onClick={() => openEnrModal(enr)} style={{ width: 28, height: 28, borderRadius: 7, background: '#EFF6FF', border: '1px solid #BFDBFE', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1D4ED8' }}><Edit size={12}/></button>
                          <button onClick={() => deleteEnrollment(enr.id)} style={{ width: 28, height: 28, borderRadius: 7, background: '#FEF2F2', border: '1px solid #FECACA', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}><Trash2 size={12}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ATTENDANCE LOG VIEW */}
      {view === 'attendance' && selectedCampaign && (
        <AttendanceLog
          campaignId={selectedCampaign.id}
          campaignTitle={selectedCampaign.title}
          onClose={() => setView('participants')}
        />
      )}

      {/* ENROLLMENT MODAL */}
      <Modal
        open={showEnrModal}
        onClose={() => setShowEnrModal(false)}
        title={editingEnr ? 'Edit Enrollment' : 'Enroll Participant'}
        subtitle={selectedCampaign?.title}
        icon={Users}
        footer={
          <>
            <Btn variant="ghost" onClick={() => setShowEnrModal(false)}>Cancel</Btn>
            <Btn onClick={saveEnrollment} disabled={saving}>{saving ? 'Saving…' : <><Check size={14}/>{editingEnr ? 'Update' : 'Enroll'}</>}</Btn>
          </>
        }
      >
        <FormErr msg={formErr} />
        <Field label="Full Name" required>
          <input style={inputStyle} value={enrForm.residentName} onChange={e => setEnrForm(p => ({ ...p, residentName: e.target.value }))} placeholder="e.g. Maria Santos" />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Resident ID">
            <input style={inputStyle} value={enrForm.residentId} onChange={e => setEnrForm(p => ({ ...p, residentId: e.target.value }))} placeholder="Optional" />
          </Field>
          <Field label="Purok">
            <input style={inputStyle} value={enrForm.purok} onChange={e => setEnrForm(p => ({ ...p, purok: e.target.value }))} placeholder="e.g. Purok 3" />
          </Field>
          <Field label="Age">
            <input type="number" style={inputStyle} value={enrForm.age} onChange={e => setEnrForm(p => ({ ...p, age: e.target.value }))} placeholder="e.g. 35" min={0} />
          </Field>
          <Field label="Gender">
            <select style={selectStyle} value={enrForm.gender} onChange={e => setEnrForm(p => ({ ...p, gender: e.target.value }))}>
              <option value="">Select…</option>
              {['Male', 'Female', 'Other'].map(g => <option key={g}>{g}</option>)}
            </select>
          </Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Contact Number">
            <input style={inputStyle} value={enrForm.contactNumber} onChange={e => setEnrForm(p => ({ ...p, contactNumber: e.target.value }))} placeholder="09XXXXXXXXX" />
          </Field>
          <Field label="Enrollment Date" required>
            <input type="date" style={inputStyle} value={enrForm.enrolledDate} onChange={e => setEnrForm(p => ({ ...p, enrolledDate: e.target.value }))} />
          </Field>
        </div>
        <Field label="Status">
          <select style={selectStyle} value={enrForm.status} onChange={e => setEnrForm(p => ({ ...p, status: e.target.value }))}>
            {ENROLLMENT_STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Notes">
          <textarea style={{ ...inputStyle, resize: 'vertical' }} rows={2} value={enrForm.notes} onChange={e => setEnrForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any notes about this participant…" />
        </Field>
      </Modal>
    </div>
  );
}