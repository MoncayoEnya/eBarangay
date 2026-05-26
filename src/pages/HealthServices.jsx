// src/pages/HealthServices.jsx
import React, { useState, useEffect } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import PageTabs from '../components/layout/common/PageTabs';
import { useHealth } from '../hooks/useHealth';
import { useBarangayConfig } from '../hooks/useBarangayConfig';
import OutbreakWarning from '../components/health/OutbreakWarning';
import QueueManagement from '../components/health/QueueManagement';
import ProgramParticipation from '../components/health/ProgramParticipation';
import ConsentManagement from '../components/health/ConsentManagement';
import HealthDeclarationForm from '../components/health/HealthDeclarationForm';
import HealthReminders from '../components/health/HealthReminders';
import HealthAlertBanners from '../components/health/HealthAlertBanners';
import {
  Users, Calendar, Syringe, Clipboard, ClipboardList, Plus, Check,
  X, Edit, Trash2, Save, Search, AlertCircle, Package,
  Activity, Sparkles, Loader, Copy, CheckCheck,
  Heart, Pill, Baby, Megaphone, TrendingUp, ChevronRight,
  Clock, MapPin, User, FileText, BarChart2, Shield,
  List, BookOpen, Bell, ChevronDown, ExternalLink,
  Droplets, Brain, Apple, HeartPulse, Wind, ChevronLeft,
  Zap, UserCheck,
} from 'lucide-react';

const APPT_TYPES    = ['consultation','prenatal','immunization','dental','general'];
const APPT_STATUSES = ['Scheduled','Completed','Cancelled','No Show'];
const VACCINES      = ['BCG','Hepatitis B','DPT','OPV','MMR','Varicella','Flu','COVID-19','Other'];
const DISEASES      = ['Dengue','Influenza','Diarrhea','Typhoid','Tuberculosis','Measles','Chickenpox','COVID-19','Other'];
const MED_CATS      = ['Antibiotic','Analgesic','Antihypertensive','Vitamins','Antacid','Antiseptic','General'];

const emptyAppt    = { patientName: '', residentId: '', appointmentDate: '', appointmentTime: '09:00', appointmentType: 'consultation', notes: '' };
const emptyImm     = { patientName: '', residentId: '', vaccineName: '', doseNumber: 1, nextDoseDate: '', remarks: '' };
const emptyDisease = { disease: 'Dengue', patientName: '', purok: '', age: '', gender: '', dateOnset: '', status: 'Active', notes: '' };
const emptyMed     = { name: '', category: 'General', unit: 'pcs', quantity: '', lowStockAt: 10, expiryDate: '', supplier: '', notes: '' };

const FP_METHODS   = ['Pills','Condom','IUD','Injectable','Implant','Ligation','Vasectomy','Natural Family Planning','Other'];
const FP_STATUSES  = ['Current User','New Acceptor','Dropout','Completed'];
const CAMPAIGN_CATS = ['Vaccination','Anti-Dengue','Nutrition','Pre-natal','Deworming','Blood Pressure','Mental Health','General Health'];
const CAMPAIGN_STS  = ['Planned','Ongoing','Completed','Cancelled'];
const emptyMCH     = { motherName: '', childName: '', dateOfBirth: '', weight: '', height: '', purok: '', gestationalAge: '', lastVisit: '', nextVisit: '', notes: '', type: 'child' };
const emptyFP      = { clientName: '', age: '', purok: '', method: 'Pills', status: 'Current User', startDate: '', nextVisit: '', notes: '' };
const emptyCampaign = { title: '', category: 'Vaccination', targetDate: '', location: '', targetCount: '', description: '', status: 'Planned', responsible: '' };

// ── Health Education materials ───────────────────────────────
const HEALTH_TOPICS = [
  {
    id: 'dengue',
    title: 'Dengue Fever Prevention',
    category: 'Disease Prevention',
    icon: Droplets,
    color: '#DC2626',
    bg: '#FEF2F2',
    tips: [
      'Remove standing water in containers, flower pots, and old tires',
      'Use mosquito repellent on exposed skin',
      'Wear long-sleeved shirts and long pants',
      'Use mosquito nets while sleeping',
      'Keep your surroundings clean — do "4 o\'clock habit" weekly',
    ],
    signs: ['High fever (39–40°C)','Severe headache','Pain behind the eyes','Muscle and joint pain','Skin rash','Nausea and vomiting'],
    action: 'Seek medical attention immediately if you have 2 or more signs.',
  },
  {
    id: 'hypertension',
    title: 'Hypertension (High Blood Pressure)',
    category: 'Chronic Disease',
    icon: HeartPulse,
    color: '#9333EA',
    bg: '#F5F3FF',
    tips: [
      'Limit salt (sodium) intake — less than 1 teaspoon per day',
      'Exercise regularly — at least 30 minutes of walking daily',
      'Avoid smoking and limit alcohol consumption',
      'Take prescribed blood pressure medicines regularly',
      'Monitor blood pressure at the barangay health center',
    ],
    signs: ['Headache','Dizziness or lightheadedness','Blurred vision','Chest pain','Shortness of breath'],
    action: 'Visit the barangay health center for free blood pressure monitoring.',
  },
  {
    id: 'nutrition',
    title: 'Proper Nutrition & Healthy Eating',
    category: 'Nutrition',
    icon: Apple,
    color: '#059669',
    bg: '#ECFDF5',
    tips: [
      'Eat a variety of vegetables and fruits every day',
      'Choose brown rice or kamote over white rice when possible',
      'Limit sugary drinks — drink water instead',
      'Breastfeed babies for the first 6 months (exclusive)',
      'Give complementary foods to babies starting at 6 months',
    ],
    signs: [],
    action: 'Attend the monthly nutrition program at the barangay health center.',
  },
  {
    id: 'maternal',
    title: 'Maternal & Child Health',
    category: 'Maternal Health',
    icon: Baby,
    color: '#BE185D',
    bg: '#FDF2F8',
    tips: [
      'Attend all 8 recommended prenatal check-ups during pregnancy',
      'Take iron and folic acid supplements as prescribed',
      'Deliver at a health facility attended by a skilled health worker',
      'Complete all childhood immunizations on schedule',
      'Bring your child\'s health card to every visit',
    ],
    signs: ['Vaginal bleeding during pregnancy','Severe headache or blurred vision','Reduced fetal movement','Fever during pregnancy','Swollen face, hands, or feet'],
    action: 'Go to the nearest health facility immediately if any warning signs appear.',
  },
  {
    id: 'tb',
    title: 'Tuberculosis (TB) Awareness',
    category: 'Disease Prevention',
    icon: Wind,
    color: '#D97706',
    bg: '#FFFBEB',
    tips: [
      'If coughing for 2 weeks or more, see a doctor immediately',
      'Cover your mouth and nose when coughing or sneezing',
      'Take TB medicines every day without skipping doses',
      'Complete the full 6-month treatment course',
      'Ensure good ventilation at home and workplaces',
    ],
    signs: ['Cough lasting 2+ weeks','Blood in sputum','Night sweats','Weight loss','Fatigue','Low-grade fever'],
    action: 'Free TB testing and treatment is available at the barangay health center.',
  },
  {
    id: 'mentalhealth',
    title: 'Mental Health & Well-being',
    category: 'Mental Health',
    icon: Brain,
    color: '#2563EB',
    bg: '#EFF6FF',
    tips: [
      'Talk to someone you trust when feeling sad or overwhelmed',
      'Get enough sleep — 7 to 9 hours per night for adults',
      'Stay connected with family and community',
      'Exercise regularly — even walking helps reduce stress',
      'Seek professional help without shame — mental health matters',
    ],
    signs: ['Persistent sadness or hopelessness','Loss of interest in usual activities','Changes in sleep or appetite','Difficulty concentrating','Thoughts of self-harm'],
    action: 'Free mental health counseling is available. Talk to your barangay health worker.',
  },
];

const generateHealthReport = async ({ diseases, appointments, immunizations, medicines, stats }) => {
  const diseaseSummary = diseases.reduce((acc, d) => { acc[d.disease] = (acc[d.disease] || 0) + 1; return acc; }, {});
  const activeCases   = diseases.filter(d => d.status === 'Active').length;
  const recovered     = diseases.filter(d => d.status === 'Recovered').length;
  const scheduled     = appointments.filter(a => a.status === 'Scheduled').length;
  const lowStock      = medicines.filter(m => (m.quantity || 0) <= (m.lowStockAt || 10)).map(m => m.name);
  const purokHotspots = diseases.reduce((acc, d) => { if (d.purok) acc[d.purok] = (acc[d.purok] || 0) + 1; return acc; }, {});
  const today = new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1200,
      messages: [
        { role: 'system', content: 'You are a health officer writing official barangay health situation reports in the Philippines. Write clearly, professionally, and concisely. Use plain English.' },
        { role: 'user', content: `Write a Barangay Health Situation Report based on this data. Use proper report format with sections.\n\nDate: ${today}\nTotal disease cases recorded: ${diseases.length}\nActive cases: ${activeCases}\nRecovered: ${recovered}\nDisease breakdown: ${JSON.stringify(diseaseSummary)}\nPurok hotspots: ${JSON.stringify(purokHotspots)}\nScheduled appointments: ${scheduled}\nTotal immunization records: ${immunizations.length}\nLow stock medicines: ${lowStock.length > 0 ? lowStock.join(', ') : 'None'}\n\nWrite a report with these sections:\n1. SITUATION OVERVIEW — 2-3 sentences on the current health status\n2. DISEASE SURVEILLANCE — breakdown of cases, which diseases are most common, which puroks are affected\n3. HEALTH SERVICES — appointments and immunization status\n4. PHARMACY STATUS — medicine supply situation  \n5. RECOMMENDATIONS — 3 specific action items for the barangay health team\n\nKeep each section concise. Use bullet points where appropriate. Do not use markdown headers with #, use plain text headers in ALL CAPS instead.` },
      ],
    }),
  });
  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'Failed to generate report.';
};

// ── Shared Modal Shell ────────────────────────────────────────
function Modal({ open, onClose, title, subtitle, icon: Icon, accentColor = '#1B4FDB', maxWidth = 520, children, footer }) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(10,18,35,0.55)',
        backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: 20, width: '100%', maxWidth,
          maxHeight: '92vh', display: 'flex', flexDirection: 'column',
          boxShadow: '0 32px 80px rgba(10,18,35,0.22), 0 0 0 1px rgba(10,18,35,0.06)',
          overflow: 'hidden',
          animation: 'hs-modal-in 0.2s cubic-bezier(0.32,1.1,0.6,1)',
        }}
      >
        <div style={{ padding: '20px 24px 18px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: `${accentColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={19} color={accentColor} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>{title}</h2>
            {subtitle && <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '2px 0 0' }}>{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexShrink: 0 }}
          >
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

function Field({ label, required, children, hint }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'flex', alignItems: 'center', gap: 4 }}>
        {label}
        {required && <span style={{ color: '#EF4444', fontWeight: 700 }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: 11.5, color: '#94A3B8' }}>{hint}</span>}
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #E2E8F0',
  fontSize: 13.5, color: '#0F172A', background: '#FAFBFE', outline: 'none',
  fontFamily: 'inherit', transition: 'border-color 0.15s',
};

const selectStyle = { ...inputStyle, cursor: 'pointer' };

function Btn({ children, onClick, disabled, variant = 'primary', size = 'md', style: s = {}, title }) {
  const base = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    borderRadius: 9, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
    border: 'none', transition: 'all 0.15s', fontFamily: 'inherit',
    opacity: disabled ? 0.6 : 1, ...s,
  };
  const sizes = { sm: { padding: '6px 12px', fontSize: 12.5 }, md: { padding: '9px 18px', fontSize: 13.5 } };
  const variants = {
    primary: { background: '#1B4FDB', color: '#fff' },
    ghost:   { background: '#F1F5F9', color: '#475569', border: '1px solid #E2E8F0' },
    danger:  { background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' },
  };
  return (
    <button onClick={onClick} disabled={disabled} title={title} style={{ ...base, ...sizes[size], ...variants[variant] }}>
      {children}
    </button>
  );
}

function StatusPill({ status }) {
  const map = {
    'Scheduled':    ['#1D4ED8','#EFF6FF'], 'Completed': ['#059669','#ECFDF5'],
    'Cancelled':    ['#DC2626','#FEF2F2'], 'No Show':   ['#D97706','#FFFBEB'],
    'Active':       ['#DC2626','#FEF2F2'], 'Recovered': ['#059669','#ECFDF5'],
    'Deceased':     ['#64748B','#F1F5F9'], 'Planned':   ['#2563EB','#EFF6FF'],
    'Ongoing':      ['#D97706','#FFFBEB'], 'Current User': ['#059669','#ECFDF5'],
    'New Acceptor': ['#2563EB','#EFF6FF'], 'Dropout':   ['#DC2626','#FEF2F2'],
  };
  const [c, bg] = map[status] || ['#64748B','#F1F5F9'];
  return (
    <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: bg, color: c, whiteSpace: 'nowrap' }}>
      {status}
    </span>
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

function Empty({ icon: Icon, title, description, action }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '56px 24px', gap: 12, textAlign: 'center' }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={22} color="#94A3B8" />
      </div>
      <div>
        <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>{title}</p>
        {description && <p style={{ fontSize: 13, color: '#94A3B8', margin: 0 }}>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function TableCard({ title, badge, action, children }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>{title}</h3>
          {badge}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

// ── Queue Management Tab (inline wrapper) ────────────────────
function QueueTab({ barangayId }) {
  const [queue, setQueue] = useState([]);
  const [nextNumber, setNextNumber] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPatient, setNewPatient] = useState({ name: '', purpose: 'General Consultation' });
  const [showResetModal, setShowResetModal] = useState(false);
  const [calling, setCalling] = useState(false);

  const purposes = ['General Consultation','Blood Pressure Check','Prenatal Check','Vaccination','Dental Check','Physical Exam','Follow-up','Medicine Pick-up'];

  useEffect(() => {
    let unsub;
    const loadQueue = async () => {
      try {
        const { collection, onSnapshot, query, orderBy } = await import('firebase/firestore');
        const { db } = await import('../services/firebase');
        unsub = onSnapshot(
          query(collection(db, 'health_queue'), orderBy('queueNumber', 'asc')),
          snap => {
            setQueue(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            const nums = snap.docs.map(d => d.data().queueNumber || 0);
            setNextNumber(nums.length ? Math.max(...nums) + 1 : 1);
          }
        );
      } catch (_) {}
    };
    loadQueue();
    return () => unsub?.();
  }, []);

  const waiting = queue.filter(p => p.status === 'waiting');
  const serving = queue.filter(p => p.status === 'serving');
  const served  = queue.filter(p => p.status === 'served');
  const skipped = queue.filter(p => p.status === 'skipped');

  const addToQueue = async () => {
    if (!newPatient.name.trim()) return;
    const entry = {
      name: newPatient.name.trim(),
      purpose: newPatient.purpose,
      queueNumber: nextNumber,
      status: 'waiting',
      addedAt: Date.now(),
    };
    try {
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      await addDoc(collection(db, 'health_queue'), { ...entry, systemInfo: { createdAt: serverTimestamp() } });
    } catch (_) {
      setQueue(q => [...q, { id: Date.now().toString(), ...entry }]);
      setNextNumber(n => n + 1);
    }
    setNewPatient({ name: '', purpose: 'General Consultation' });
    setShowAddModal(false);
  };

  const callNext = async () => {
    if (!waiting.length) return;
    setCalling(true);
    const next = waiting[0];
    try {
      const { doc, updateDoc, writeBatch } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      const batch = writeBatch(db);
      serving.forEach(p => batch.update(doc(db, 'health_queue', p.id), { status: 'served', servedAt: Date.now() }));
      batch.update(doc(db, 'health_queue', next.id), { status: 'serving', calledAt: Date.now() });
      await batch.commit();
    } catch (_) {
      setQueue(q => q.map(p => {
        if (p.id === next.id) return { ...p, status: 'serving', calledAt: Date.now() };
        if (p.status === 'serving') return { ...p, status: 'served' };
        return p;
      }));
    }
    setCalling(false);
  };

  const skipPatient = async (patient) => {
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      await updateDoc(doc(db, 'health_queue', patient.id), { status: 'skipped' });
    } catch (_) {
      setQueue(q => q.map(p => p.id === patient.id ? { ...p, status: 'skipped' } : p));
    }
  };

  const markDone = async (patient) => {
    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      await updateDoc(doc(db, 'health_queue', patient.id), { status: 'served', servedAt: Date.now() });
    } catch (_) {
      setQueue(q => q.map(p => p.id === patient.id ? { ...p, status: 'served' } : p));
    }
  };

  const resetQueue = async () => {
    try {
      const { collection, getDocs, writeBatch } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      const snap = await getDocs(collection(db, 'health_queue'));
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
    } catch (_) {
      setQueue([]);
    }
    setNextNumber(1);
    setShowResetModal(false);
  };

  const stats = [
    { label: 'Waiting',     count: waiting.length, color: '#D97706', bg: '#FFFBEB', icon: Clock },
    { label: 'Now Serving', count: serving.length,  color: '#059669', bg: '#ECFDF5', icon: Users },
    { label: 'Served',      count: served.length,   color: '#1B4FDB', bg: '#EEF3FF', icon: Check },
    { label: 'Skipped',     count: skipped.length,  color: '#DC2626', bg: '#FEF2F2', icon: X },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
        {stats.map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} style={{ background: s.bg, borderRadius: 14, padding: '16px 18px', border: `1px solid ${s.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: 12, color: '#64748B', fontWeight: 600, margin: '0 0 4px' }}>{s.label}</p>
                <p style={{ fontSize: 26, fontWeight: 800, color: s.color, margin: 0 }}>{s.count}</p>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={s.color} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Btn onClick={callNext} disabled={calling || !waiting.length}>
          <Bell size={14} />{calling ? 'Calling…' : 'Call Next Patient'}
        </Btn>
        <Btn onClick={() => setShowAddModal(true)} variant="ghost">
          <Plus size={14} /> Add to Queue
        </Btn>
        <Btn onClick={() => setShowResetModal(true)} variant="ghost" disabled={!queue.length}>
          <X size={14} /> Reset Queue
        </Btn>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#94A3B8', fontWeight: 500 }}>
          <strong style={{ color: '#0F172A' }}>{waiting.length}</strong> patient{waiting.length !== 1 ? 's' : ''} waiting
        </span>
      </div>

      {serving.length > 0 && (
        <div>
          <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Now Serving</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {serving.map(p => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', background: '#EEF3FF', border: '1.5px solid #1B4FDB33', borderRadius: 14, borderLeft: '4px solid #1B4FDB' }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: '#1B4FDB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, flexShrink: 0 }}>
                  {p.queueNumber}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 700, fontSize: 14, color: '#0F172A', margin: 0 }}>{p.name}</p>
                  <p style={{ fontSize: 12, color: '#64748B', margin: '2px 0 0' }}>{p.purpose}</p>
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: '#ECFDF5', color: '#059669' }}>Now Serving</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Btn size="sm" onClick={() => markDone(p)} style={{ background: '#059669', color: '#fff' }}><Check size={12} /> Done</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => skipPatient(p)}>Skip</Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
          Queue
          {waiting.length > 0 && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#FFFBEB', color: '#D97706' }}>{waiting.length}</span>}
        </p>
        {waiting.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', padding: '40px 24px', textAlign: 'center', color: '#94A3B8' }}>
            <Users size={32} style={{ margin: '0 auto 10px', display: 'block', opacity: 0.4 }} />
            <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px', color: '#374151' }}>No patients in queue</p>
            <p style={{ fontSize: 13, margin: 0 }}>Patients will appear here when added.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {waiting.map((p, idx) => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: '#fff', border: '1px solid #E8EDF5', borderRadius: 12, borderLeft: '3px solid #E8EDF5' }}>
                <div style={{ width: 38, height: 38, borderRadius: 9, background: '#F1F5F9', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                  {p.queueNumber}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, fontSize: 14, color: '#0F172A', margin: 0 }}>{p.name}</p>
                  <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>{p.purpose}</p>
                </div>
                {idx === 0 && <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 20, background: '#FFFBEB', color: '#D97706' }}>Next</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {(served.length > 0 || skipped.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {served.length > 0 && (
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', padding: '16px 18px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={13} /> Served Today ({served.length})
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {served.slice(0, 5).map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 7, background: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{p.queueNumber}</span>
                    <span style={{ fontSize: 13, color: '#374151' }}>{p.name}</span>
                  </div>
                ))}
                {served.length > 5 && <p style={{ fontSize: 12, color: '#94A3B8', margin: 0 }}>+{served.length - 5} more</p>}
              </div>
            </div>
          )}
          {skipped.length > 0 && (
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', padding: '16px 18px' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <X size={13} /> Skipped ({skipped.length})
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {skipped.slice(0, 5).map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 26, height: 26, borderRadius: 7, background: '#FEF2F2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{p.queueNumber}</span>
                    <span style={{ fontSize: 13, color: '#374151' }}>{p.name}</span>
                  </div>
                ))}
                {skipped.length > 5 && <p style={{ fontSize: 12, color: '#94A3B8', margin: 0 }}>+{skipped.length - 5} more</p>}
              </div>
            </div>
          )}
        </div>
      )}

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Add Patient to Queue" subtitle="Register a patient for their turn" icon={Users} accentColor="#1B4FDB"
        footer={<><Btn variant="ghost" onClick={() => setShowAddModal(false)}>Cancel</Btn><Btn onClick={addToQueue} disabled={!newPatient.name.trim()}><Plus size={14} /> Add to Queue</Btn></>}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: '#EEF3FF', borderRadius: 12, border: '1px solid #1B4FDB22' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#1B4FDB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800 }}>
            #{nextNumber}
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 14, margin: 0, color: '#0F172A' }}>Queue Number {nextNumber}</p>
            <p style={{ fontSize: 12, color: '#64748B', margin: '2px 0 0' }}>Will be assigned to this patient</p>
          </div>
        </div>
        <Field label="Patient Name" required>
          <input className="hs-input" style={inputStyle} value={newPatient.name} onChange={e => setNewPatient(p => ({ ...p, name: e.target.value }))} placeholder="Full name" autoFocus />
        </Field>
        <Field label="Purpose of Visit">
          <select className="hs-input" style={selectStyle} value={newPatient.purpose} onChange={e => setNewPatient(p => ({ ...p, purpose: e.target.value }))}>
            {purposes.map(pu => <option key={pu}>{pu}</option>)}
          </select>
        </Field>
      </Modal>

      <Modal open={showResetModal} onClose={() => setShowResetModal(false)} title="Reset Queue" subtitle="This will clear all patients from the queue" icon={AlertCircle} accentColor="#DC2626" maxWidth={420}
        footer={<><Btn variant="ghost" onClick={() => setShowResetModal(false)}>Cancel</Btn><Btn variant="danger" onClick={resetQueue}>Reset Queue</Btn></>}
      >
        <p style={{ fontSize: 14, color: '#64748B', lineHeight: 1.6, margin: 0 }}>
          This will permanently remove all {queue.length} patient{queue.length !== 1 ? 's' : ''} from the queue, including those waiting and being served. This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}

// ── Health Education Tab ─────────────────────────────────────
function HealthEducationTab() {
  const [expanded, setExpanded] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = ['All', ...new Set(HEALTH_TOPICS.map(t => t.category))];
  const filtered = activeCategory === 'All' ? HEALTH_TOPICS : HEALTH_TOPICS.filter(t => t.category === activeCategory);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ background: 'linear-gradient(135deg, #1B4FDB 0%, #0369A1 100%)', borderRadius: 16, padding: '20px 24px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 5px' }}>Health Education Materials</h3>
          <p style={{ fontSize: 13, opacity: 0.85, margin: 0 }}>
            Community health tips, disease prevention guides, and wellness information for barangay residents.
          </p>
        </div>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <BookOpen size={26} color="#fff" />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            style={{
              padding: '6px 14px', borderRadius: 20, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
              border: activeCategory === cat ? 'none' : '1.5px solid #E2E8F0',
              background: activeCategory === cat ? '#1B4FDB' : '#fff',
              color: activeCategory === cat ? '#fff' : '#64748B',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(topic => {
          const isOpen = expanded === topic.id;
          return (
            <div key={topic.id} style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', overflow: 'hidden', boxShadow: '0 1px 4px rgba(15,23,42,0.05)', transition: 'box-shadow 0.15s' }}>
              <div style={{ height: 3, background: topic.color }} />
              <button
                onClick={() => setExpanded(isOpen ? null : topic.id)}
                style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', fontFamily: 'inherit' }}
              >
                <div style={{ width: 44, height: 44, borderRadius: 12, background: topic.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <topic.icon size={20} color={topic.color} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 14.5, fontWeight: 700, color: '#0F172A', margin: 0 }}>{topic.title}</p>
                  <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: topic.bg, color: topic.color, marginTop: 4, display: 'inline-block' }}>
                    {topic.category}
                  </span>
                </div>
                <ChevronDown
                  size={18}
                  color="#94A3B8"
                  style={{ flexShrink: 0, transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>

              {isOpen && (
                <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <p style={{ fontSize: 12, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                      Prevention Tips
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {topic.tips.map((tip, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', background: topic.bg, borderRadius: 10 }}>
                          <div style={{ width: 20, height: 20, borderRadius: '50%', background: topic.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                            {i + 1}
                          </div>
                          <p style={{ fontSize: 13.5, color: '#374151', margin: 0, lineHeight: 1.6 }}>{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {topic.signs.length > 0 && (
                    <div>
                      <p style={{ fontSize: 12, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                        Warning Signs
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {topic.signs.map((sign, i) => (
                          <span key={i} style={{ fontSize: 12.5, fontWeight: 500, padding: '5px 12px', borderRadius: 20, background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <AlertCircle size={11} /> {sign}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: `${topic.color}10`, border: `1.5px solid ${topic.color}30`, borderRadius: 12 }}>
                    <Bell size={16} color={topic.color} style={{ flexShrink: 0 }} />
                    <p style={{ fontSize: 13, fontWeight: 600, color: topic.color, margin: 0 }}>{topic.action}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0' }}>
        <AlertCircle size={15} color="#94A3B8" style={{ flexShrink: 0 }} />
        <p style={{ fontSize: 12.5, color: '#64748B', margin: 0, lineHeight: 1.5 }}>
          These materials are for community education purposes. Always consult a licensed health professional for medical advice and treatment.
        </p>
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────
export default function HealthServices() {
  const {
    patients, appointments, immunizations, diseases, medicines,
    loading, error, stats,
    loadAll, loadStatistics, clearError,
    createAppointment, updateAppointment, removeAppointment,
    createImmunization, removeImmunization,
    reportDisease, updateDisease, removeDisease,
    createMedicine, editMedicine, dispense, removeMedicine,
  } = useHealth();

  const { barangayName, barangayId } = useBarangayConfig();
  const [activeTab, setActiveTab] = useState('appointments');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [showApptModal, setShowApptModal]       = useState(false);
  const [apptForm, setApptForm]                 = useState(emptyAppt);
  const [showImmModal, setShowImmModal]         = useState(false);
  const [immForm, setImmForm]                   = useState(emptyImm);
  const [showDiseaseModal, setShowDiseaseModal] = useState(false);
  const [editingDisease, setEditingDisease]     = useState(null);
  const [diseaseForm, setDiseaseForm]           = useState(emptyDisease);
  const [showMedModal, setShowMedModal]         = useState(false);
  const [editingMed, setEditingMed]             = useState(null);
  const [medForm, setMedForm]                   = useState(emptyMed);
  const [showDispense, setShowDispense]         = useState(false);
  const [dispenseId, setDispenseId]             = useState(null);
  const [dispenseQty, setDispenseQty]           = useState(1);
  const dispensingMed = medicines.find(m => m.id === dispenseId);

  const [mchRecords, setMchRecords]               = useState([]);
  const [mchLoading, setMchLoading]               = useState(false);
  const [showMchModal, setShowMchModal]           = useState(false);
  const [mchForm, setMchForm]                     = useState(emptyMCH);
  const [fpRecords, setFpRecords]                 = useState([]);
  const [fpLoading, setFpLoading]                 = useState(false);
  const [showFpModal, setShowFpModal]             = useState(false);
  const [fpForm, setFpForm]                       = useState(emptyFP);
  const [campaigns, setCampaigns]                 = useState([]);
  const [campaignLoading, setCampaignLoading]     = useState(false);
  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [editingCampaign, setEditingCampaign]     = useState(null);
  const [campaignForm, setCampaignForm]           = useState(emptyCampaign);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportLoading, setReportLoading]     = useState(false);
  const [reportText, setReportText]           = useState('');
  const [reportError, setReportError]         = useState('');
  const [copied, setCopied]                   = useState(false);

  useEffect(() => { loadAll(); loadMch(); loadFp(); loadCampaigns(); }, []);

  const fmtDate = ts => {
    if (!ts) return '—';
    try { return ts.toDate ? ts.toDate().toLocaleDateString('en-PH') : new Date(ts).toLocaleDateString('en-PH'); }
    catch { return '—'; }
  };

  const loadMch = async () => {
    setMchLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_mch'), orderBy('systemInfo.createdAt', 'desc')));
      setMchRecords(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {} finally { setMchLoading(false); }
  };
  const saveMch = async () => {
    if (!mchForm.motherName.trim()) { setFormErr('Mother/guardian name is required.'); return; }
    setSaving(true);
    try {
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      await addDoc(collection(db, 'health_mch'), { ...mchForm, systemInfo: { createdAt: serverTimestamp() } });
      setShowMchModal(false); setMchForm(emptyMCH); setFormErr(''); loadMch();
    } catch (e) { setFormErr(e.message); } finally { setSaving(false); }
  };
  const deleteMch = async id => {
    const { doc, deleteDoc } = await import('firebase/firestore');
    const { db } = await import('../services/firebase');
    await deleteDoc(doc(db, 'health_mch', id));
    setMchRecords(p => p.filter(r => r.id !== id));
  };

  const loadFp = async () => {
    setFpLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_fp'), orderBy('systemInfo.createdAt', 'desc')));
      setFpRecords(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {} finally { setFpLoading(false); }
  };
  const saveFp = async () => {
    if (!fpForm.clientName.trim()) { setFormErr('Client name is required.'); return; }
    setSaving(true);
    try {
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      await addDoc(collection(db, 'health_fp'), { ...fpForm, systemInfo: { createdAt: serverTimestamp() } });
      setShowFpModal(false); setFpForm(emptyFP); setFormErr(''); loadFp();
    } catch (e) { setFormErr(e.message); } finally { setSaving(false); }
  };
  const deleteFp = async id => {
    const { doc, deleteDoc } = await import('firebase/firestore');
    const { db } = await import('../services/firebase');
    await deleteDoc(doc(db, 'health_fp', id));
    setFpRecords(p => p.filter(r => r.id !== id));
  };

  const loadCampaigns = async () => {
    setCampaignLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_campaigns'), orderBy('systemInfo.createdAt', 'desc')));
      setCampaigns(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {} finally { setCampaignLoading(false); }
  };
  const saveCampaign = async () => {
    if (!campaignForm.title.trim()) { setFormErr('Campaign title is required.'); return; }
    setSaving(true);
    try {
      const { collection, addDoc, doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../services/firebase');
      if (editingCampaign) {
        await updateDoc(doc(db, 'health_campaigns', editingCampaign.id), { ...campaignForm, 'systemInfo.updatedAt': serverTimestamp() });
      } else {
        await addDoc(collection(db, 'health_campaigns'), { ...campaignForm, attendance: 0, systemInfo: { createdAt: serverTimestamp() } });
      }
      setShowCampaignModal(false); setEditingCampaign(null); setCampaignForm(emptyCampaign); setFormErr(''); loadCampaigns();
    } catch (e) { setFormErr(e.message); } finally { setSaving(false); }
  };
  const deleteCampaign = async id => {
    const { doc, deleteDoc } = await import('firebase/firestore');
    const { db } = await import('../services/firebase');
    await deleteDoc(doc(db, 'health_campaigns', id));
    setCampaigns(p => p.filter(c => c.id !== id));
  };
  const updateCampaignStatus = async (id, status) => {
    const { doc, updateDoc } = await import('firebase/firestore');
    const { db } = await import('../services/firebase');
    await updateDoc(doc(db, 'health_campaigns', id), { status });
    setCampaigns(p => p.map(c => c.id === id ? { ...c, status } : c));
  };

  const handleGenerateReport = async () => {
    setShowReportModal(true); setReportLoading(true); setReportText(''); setReportError(''); setCopied(false);
    try {
      const report = await generateHealthReport({ diseases, appointments, immunizations, medicines, stats });
      setReportText(report);
    } catch (e) { setReportError('Failed to generate report. Please try again.'); }
    finally { setReportLoading(false); }
  };
  const handleCopyReport = () => {
    navigator.clipboard.writeText(reportText);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const handleApptSave = async () => {
    if (!apptForm.patientName || !apptForm.appointmentDate) { setFormErr('Patient name and date required.'); return; }
    setSaving(true);
    const r = await createAppointment(apptForm);
    setSaving(false);
    if (r.success) { setShowApptModal(false); setApptForm(emptyAppt); setFormErr(''); loadStatistics(); }
    else setFormErr(r.error);
  };

  const handleImmSave = async () => {
    if (!immForm.patientName || !immForm.vaccineName) { setFormErr('Patient and vaccine required.'); return; }
    setSaving(true);
    const r = await createImmunization(immForm);
    setSaving(false);
    if (r.success) { setShowImmModal(false); setImmForm(emptyImm); setFormErr(''); loadStatistics(); }
    else setFormErr(r.error);
  };

  const openAddDisease  = () => { setDiseaseForm(emptyDisease); setEditingDisease(null); setFormErr(''); setShowDiseaseModal(true); };
  const openEditDisease = d => { setDiseaseForm({ disease: d.disease, patientName: d.patientName, purok: d.purok, age: d.age, gender: d.gender, dateOnset: d.dateOnset, status: d.status, notes: d.notes || '' }); setEditingDisease(d); setFormErr(''); setShowDiseaseModal(true); };
  const handleDiseaseSave = async () => {
    if (!diseaseForm.disease) { setFormErr('Disease type required.'); return; }
    setSaving(true);
    const r = editingDisease ? await updateDisease(editingDisease.id, diseaseForm) : await reportDisease(diseaseForm);
    setSaving(false);
    if (r.success) { setShowDiseaseModal(false); loadStatistics(); }
    else setFormErr(r.error);
  };

  const openAddMed  = () => { setMedForm(emptyMed); setEditingMed(null); setFormErr(''); setShowMedModal(true); };
  const openEditMed = m => { setMedForm({ name: m.name, category: m.category, unit: m.unit, quantity: m.quantity, lowStockAt: m.lowStockAt, expiryDate: m.expiryDate || '', supplier: m.supplier || '', notes: m.notes || '' }); setEditingMed(m); setFormErr(''); setShowMedModal(true); };
  const handleMedSave = async () => {
    if (!medForm.name.trim()) { setFormErr('Medicine name required.'); return; }
    setSaving(true);
    const r = editingMed ? await editMedicine(editingMed.id, medForm) : await createMedicine(medForm);
    setSaving(false);
    if (r.success) setShowMedModal(false);
    else setFormErr(r.error);
  };
  const openDispense   = m => { setDispenseId(m.id); setDispenseQty(1); setShowDispense(true); };
  const handleDispense = async () => { await dispense(dispenseId, dispenseQty); setShowDispense(false); };

  const tabs = [
    { id: 'appointments',  label: 'Appointments',        icon: Calendar  },
    { id: 'immunizations', label: 'Immunizations',        icon: Syringe   },
    { id: 'patients',      label: 'Patient Records',      icon: Clipboard },
    { id: 'disease',       label: 'Disease Surveillance', icon: Activity  },
    { id: 'pharmacy',      label: 'Pharmacy',             icon: Package   },
    { id: 'mch',           label: 'Maternal & Child',     icon: Baby      },
    { id: 'fp',            label: 'Family Planning',      icon: Heart     },
    { id: 'campaigns',     label: 'Campaigns',            icon: Megaphone },
    { id: 'participation', label: 'Program Participation', icon: UserCheck    },
    { id: 'consent',       label: 'Consent Management',   icon: Shield       },
    { id: 'queue',         label: 'Queue Manager',        icon: List         },
    { id: 'education',     label: 'Health Education',     icon: BookOpen     },
    { id: 'declarations',  label: 'Health Declaration',   icon: ClipboardList},
    { id: 'reminders',     label: 'Reminders',            icon: Bell         },
    { id: 'alerts',        label: 'Health Alerts',        icon: AlertCircle  },
  ];

  const filteredAppts    = appointments.filter(a => !search || a.patientName?.toLowerCase().includes(search.toLowerCase()));
  const filteredImms     = immunizations.filter(i => !search || i.patientName?.toLowerCase().includes(search.toLowerCase()) || i.vaccineName?.toLowerCase().includes(search.toLowerCase()));
  const filteredDiseases = diseases.filter(d => !search || d.disease?.toLowerCase().includes(search.toLowerCase()) || d.patientName?.toLowerCase().includes(search.toLowerCase()));
  const filteredMeds     = medicines.filter(m => !search || m.name?.toLowerCase().includes(search.toLowerCase()));
  const lowStockMeds     = medicines.filter(m => (m.quantity || 0) <= (m.lowStockAt || 10));

  const RowActions = ({ children }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{children}</div>
  );
  const IconBtn = ({ icon: Icon, onClick, color = '#64748B', title: t }) => (
    <button onClick={onClick} title={t} style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color, transition: 'all 0.15s' }}>
      <Icon size={13} />
    </button>
  );

  return (
    <>
      <style>{`
        @keyframes hs-modal-in {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes hs-spin { to { transform: rotate(360deg); } }
        .hs-input:focus { border-color: #1B4FDB !important; box-shadow: 0 0 0 3px rgba(27,79,219,0.10); }
        .hs-tab-btn { background: transparent; border: none; cursor: pointer; display: flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: 9px; font-size: 13px; font-weight: 500; color: #64748B; transition: all 0.15s; white-space: nowrap; font-family: inherit; flex-shrink: 0; }
        .hs-tab-btn:hover { background: #F1F5F9; color: #374151; }
        .hs-tab-btn.active { background: #EEF3FF; color: #1B4FDB; font-weight: 600; }
        .hs-row:hover td { background: #FAFBFE; }
        .hs-icon-btn:hover { background: #F1F5F9 !important; }
        .hs-type-chip { padding: 5px 11px; border-radius: 20px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1.5px solid #E2E8F0; background: #fff; color: #64748B; transition: all 0.12s; font-family: inherit; }
        .hs-type-chip.selected { border-color: #1B4FDB; background: #EEF3FF; color: #1B4FDB; }
        .hs-tabs-scroll { display: flex; gap: 2; overflow-x: auto; -webkit-overflow-scrolling: touch; scroll-behavior: smooth; padding: 2px 4px; -ms-overflow-style: none; scrollbar-width: none; }
        .hs-tabs-scroll::-webkit-scrollbar { display: none; }
      `}</style>

      <div className="page-container">

        {/* ── Page Header ── */}
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Health Services</h1>
            <p className="page-subtitle">Patient records, disease surveillance &amp; health programs</p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={handleGenerateReport} className="btn btn-secondary btn-md">
              <Sparkles size={15} /> AI Health Report
            </button>
            {activeTab === 'appointments'  && <button className="btn btn-primary btn-md" onClick={() => { setFormErr(''); setShowApptModal(true); }}><Plus size={15} /> New Appointment</button>}
            {activeTab === 'immunizations' && <button className="btn btn-primary btn-md" onClick={() => { setFormErr(''); setShowImmModal(true); }}><Plus size={15} /> Add Immunization</button>}
            {activeTab === 'disease'       && <button className="btn btn-primary btn-md" onClick={openAddDisease}><Plus size={15} /> Report Case</button>}
            {activeTab === 'pharmacy'      && <button className="btn btn-primary btn-md" onClick={openAddMed}><Plus size={15} /> Add Medicine</button>}
            {activeTab === 'mch'           && <button className="btn btn-primary btn-md" onClick={() => { setFormErr(''); setMchForm(emptyMCH); setShowMchModal(true); }}><Plus size={15} /> Add MCH Record</button>}
            {activeTab === 'fp'            && <button className="btn btn-primary btn-md" onClick={() => { setFormErr(''); setFpForm(emptyFP); setShowFpModal(true); }}><Plus size={15} /> Add FP Client</button>}
            {activeTab === 'campaigns'     && <button className="btn btn-primary btn-md" onClick={() => { setFormErr(''); setEditingCampaign(null); setCampaignForm(emptyCampaign); setShowCampaignModal(true); }}><Plus size={15} /> New Campaign</button>}
          </div>
        </div>

        {/* ── Quick Access Shortcuts Bar ── */}
        <div style={{
          background: '#fff',
          borderRadius: 14,
          border: '1px solid #E8EDF5',
          padding: '12px 16px',
          marginBottom: 18,
          boxShadow: '0 1px 4px rgba(15,23,42,0.05)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 4, flexShrink: 0 }}>Quick Access</span>
          {[
            { id: 'appointments',  label: 'Book Appointment',  icon: Calendar, color: '#1B4FDB', bg: '#EEF3FF' },
            { id: 'immunizations', label: 'Add Immunization',  icon: Syringe,  color: '#0369A1', bg: '#EFF6FF' },
            { id: 'disease',       label: 'Report Disease',    icon: Activity, color: '#DC2626', bg: '#FEF2F2' },
            { id: 'pharmacy',      label: 'Pharmacy',          icon: Package,  color: '#7C3AED', bg: '#F5F3FF' },
            { id: 'queue',         label: 'Queue Manager',     icon: List,     color: '#059669', bg: '#ECFDF5' },
            { id: 'mch',           label: 'Maternal & Child',  icon: Baby,     color: '#BE185D', bg: '#FDF2F8' },
            { id: 'campaigns',     label: 'Campaigns',         icon: Megaphone,color: '#1D4ED8', bg: '#EFF6FF' },
            { id: 'education',    label: 'Health Education',  icon: BookOpen, color: '#64748B', bg: '#F8FAFC' },
            { id: 'declarations', label: 'Declaration Form',   icon: ClipboardList, color: '#0F766E', bg: '#F0FDFA' },
            { id: 'reminders',    label: 'Reminders',          icon: Bell,     color: '#D97706', bg: '#FFFBEB' },
            { id: 'alerts',       label: 'Health Alerts',      icon: AlertCircle, color: '#DC2626', bg: '#FEF2F2' },
          ].map(shortcut => {
            const Icon = shortcut.icon;
            const isActive = activeTab === shortcut.id;
            return (
              <button
                key={shortcut.id}
                onClick={() => setActiveTab(shortcut.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 8,
                  border: isActive ? `1.5px solid ${shortcut.color}40` : '1.5px solid #E8EDF5',
                  background: isActive ? shortcut.bg : '#FAFBFE',
                  color: isActive ? shortcut.color : '#64748B',
                  fontSize: 12.5, fontWeight: isActive ? 700 : 500,
                  cursor: 'pointer', fontFamily: 'inherit',
                  transition: 'all 0.15s',
                  flexShrink: 0,
                }}
              >
                <Icon size={13} />{shortcut.label}
              </button>
            );
          })}
        </div>

        {/* ── Stats ── */}
        <div className="stats-grid" style={{ marginBottom: 22 }}>
          <StatCard title="Patients"        value={stats?.totalPatients         || patients.length}     icon={Users}    iconBg="icon-bg-primary"  badge="Records"         badgeColor="badge-primary" />
          <StatCard title="Appointments"    value={stats?.scheduledAppointments || 0}                   icon={Calendar} iconBg="icon-bg-success"  badge="Scheduled"       badgeColor="badge-success" />
          <StatCard title="Active Diseases" value={stats?.activeDiseases        || 0}                   icon={Activity} iconBg="icon-bg-error"    badge="Cases"           badgeColor="badge-error" />
          <StatCard title="Low Stock"       value={stats?.lowStockMedicines     || lowStockMeds.length} icon={Package}  iconBg="icon-bg-warning"  badge="Need restocking" badgeColor="badge-warning" />
        </div>

        {/* ── Tabs + Search bar ── */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <PageTabs
              tabs={tabs}
              active={activeTab}
              onChange={setActiveTab}
              style={{ flex: 1, minWidth: 0, overflowX: 'auto' }}
            />
            {activeTab !== 'queue' && activeTab !== 'education' && activeTab !== 'participation' && activeTab !== 'consent' && activeTab !== 'declarations' && activeTab !== 'reminders' && activeTab !== 'alerts' && (
              <SearchBar
                value={search}
                onChange={e => setSearch(e.target.value)}
                onClear={() => setSearch('')}
                placeholder="Search records…"
                style={{ minWidth: 200, flexShrink: 0 }}
              />
            )}
          </div>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 12, padding: 16, marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertCircle size={20} color="#dc2626" />
              <span style={{ color: '#991b1b', fontWeight: 500 }}>{error}</span>
            </div>
            <button onClick={clearError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}><X size={18} /></button>
          </div>
        )}

        {/* ══ APPOINTMENTS ══ */}
        {activeTab === 'appointments' && (
          <TableCard
            title="Appointments"
            badge={<span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 500 }}>{filteredAppts.length} records</span>}
            action={<Btn size="sm" onClick={() => { setFormErr(''); setShowApptModal(true); }}><Plus size={13} /> New</Btn>}
          >
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#94A3B8', fontSize: 13.5 }}>Loading…</div>
            ) : filteredAppts.length === 0 ? (
              <Empty icon={Calendar} title="No appointments yet" description="Schedule patient appointments to get started" action={<Btn size="sm" onClick={() => { setFormErr(''); setShowApptModal(true); }}><Plus size={13} /> Book Appointment</Btn>} />
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ background: '#F8FAFC' }}>
                      {['Patient','Date','Time','Type','Status','Actions'].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppts.map(a => (
                      <tr key={a.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{a.patientName}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{a.appointmentDate}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{a.appointmentTime}</td>
                        <td style={{ padding: '11px 16px' }}>
                          <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#EEF3FF', color: '#1B4FDB' }}>{a.appointmentType}</span>
                        </td>
                        <td style={{ padding: '11px 16px' }}><StatusPill status={a.status} /></td>
                        <td style={{ padding: '11px 16px' }}>
                          <RowActions>
                            {a.status === 'Scheduled' && <>
                              <IconBtn icon={Check} onClick={() => updateAppointment(a.id, 'Completed')} color="#059669" title="Mark complete" />
                              <IconBtn icon={X}     onClick={() => updateAppointment(a.id, 'Cancelled')} color="#DC2626" title="Cancel" />
                            </>}
                            <IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && removeAppointment(a.id)} color="#DC2626" title="Delete" />
                          </RowActions>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ IMMUNIZATIONS ══ */}
        {activeTab === 'immunizations' && (
          <TableCard
            title="Immunization Records"
            badge={<span style={{ fontSize: 12, color: '#94A3B8', fontWeight: 500 }}>{filteredImms.length} records</span>}
            action={<Btn size="sm" onClick={() => { setFormErr(''); setShowImmModal(true); }}><Plus size={13} /> Add</Btn>}
          >
            {loading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : filteredImms.length === 0 ? <Empty icon={Syringe} title="No immunization records" description="Start recording vaccine doses for residents" action={<Btn size="sm" onClick={() => { setFormErr(''); setShowImmModal(true); }}><Plus size={13} /> Add Record</Btn>} />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead><tr style={{ background: '#F8FAFC' }}>
                    {['Patient','Vaccine','Dose','Next Dose Date','Recorded','Actions'].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {filteredImms.map(i => (
                      <tr key={i.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{i.patientName}</td>
                        <td style={{ padding: '11px 16px', color: '#374151' }}>{i.vaccineName}</td>
                        <td style={{ padding: '11px 16px' }}><span style={{ fontSize: 12, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: '#EEF3FF', color: '#1B4FDB' }}>Dose {i.doseNumber}</span></td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{i.nextDoseDate || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#94A3B8', fontSize: 13 }}>{fmtDate(i.systemInfo?.createdAt)}</td>
                        <td style={{ padding: '11px 16px' }}><RowActions><IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && removeImmunization(i.id)} color="#DC2626" /></RowActions></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ PATIENTS ══ */}
        {activeTab === 'patients' && (
          <TableCard title="Patient Records" badge={<span style={{ fontSize: 12, color: '#94A3B8' }}>{patients.length} total</span>}>
            {loading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : patients.length === 0 ? <Empty icon={Clipboard} title="No patient records" description="Patient records are created when appointments are booked" />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead><tr style={{ background: '#F8FAFC' }}>
                    {['Record ID','Name','Gender','Blood Type','Conditions','Consultations'].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {patients.filter(p => !search || p.patientName?.toLowerCase().includes(search.toLowerCase())).map(p => (
                      <tr key={p.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 12.5, color: '#94A3B8' }}>{p.recordId}</td>
                        <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{p.patientName}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{p.gender || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{p.bloodType || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B', maxWidth: 200 }}>{p.conditions || '—'}</td>
                        <td style={{ padding: '11px 16px' }}><span style={{ fontSize: 12, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: '#EEF3FF', color: '#1B4FDB' }}>{(p.consultations || []).length}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ DISEASE SURVEILLANCE ══ */}
        {activeTab === 'disease' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', overflow: 'hidden' }}>
              <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Shield size={15} color="#DC2626" />
                </div>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0F172A', margin: 0 }}>Outbreak Early Warning System</h3>
                <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#F5F3FF', color: '#7C3AED' }}>CUSUM + EWMA</span>
              </div>
              <div style={{ padding: '16px 20px' }}>
                <OutbreakWarning diseases={diseases} barangayName={barangayName} />
              </div>
            </div>

            <TableCard
              title="Disease Surveillance"
              badge={<span style={{ fontSize: 12, color: '#94A3B8' }}>{filteredDiseases.length} cases</span>}
              action={<Btn size="sm" onClick={openAddDisease}><Plus size={13} /> Report Case</Btn>}
            >
              {loading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
              : filteredDiseases.length === 0 ? <Empty icon={Activity} title="No disease cases reported" description="Use the button above to log your first case" action={<Btn size="sm" onClick={openAddDisease}><Plus size={13} /> Report Case</Btn>} />
              : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                    <thead><tr style={{ background: '#F8FAFC' }}>
                      {['Disease','Patient','Purok','Age','Date Onset','Status','Actions'].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {filteredDiseases.map(d => (
                        <tr key={d.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '11px 16px' }}><span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#FEF2F2', color: '#DC2626' }}>{d.disease}</span></td>
                          <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{d.patientName || '—'}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{d.purok || '—'}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{d.age || '—'}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{d.dateOnset || '—'}</td>
                          <td style={{ padding: '11px 16px' }}><StatusPill status={d.status} /></td>
                          <td style={{ padding: '11px 16px' }}>
                            <RowActions>
                              <IconBtn icon={Edit}   onClick={() => openEditDisease(d)} title="Edit" />
                              <IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && removeDisease(d.id)} color="#DC2626" title="Delete" />
                            </RowActions>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </TableCard>
          </div>
        )}

        {/* ══ PHARMACY ══ */}
        {activeTab === 'pharmacy' && (
          <TableCard
            title="Medicine Inventory"
            badge={lowStockMeds.length > 0 && <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 9px', borderRadius: 20, background: '#FFFBEB', color: '#D97706' }}>{lowStockMeds.length} low stock</span>}
            action={<Btn size="sm" onClick={openAddMed}><Plus size={13} /> Add Medicine</Btn>}
          >
            {loading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : filteredMeds.length === 0 ? <Empty icon={Package} title="No medicines in inventory" description="Add your first medicine to start tracking stock" action={<Btn size="sm" onClick={openAddMed}><Plus size={13} /> Add Medicine</Btn>} />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead><tr style={{ background: '#F8FAFC' }}>
                    {['Medicine','Category','Stock','Unit','Expiry','Status','Actions'].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {filteredMeds.map(m => {
                      const isLow = (m.quantity || 0) <= (m.lowStockAt || 10);
                      return (
                        <tr key={m.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{m.name}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{m.category}</td>
                          <td style={{ padding: '11px 16px', fontWeight: 700, color: isLow ? '#D97706' : '#059669', fontSize: 15 }}>{m.quantity}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{m.unit}</td>
                          <td style={{ padding: '11px 16px', color: '#64748B' }}>{m.expiryDate || '—'}</td>
                          <td style={{ padding: '11px 16px' }}>
                            <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: isLow ? '#FFFBEB' : '#ECFDF5', color: isLow ? '#D97706' : '#059669' }}>
                              {isLow ? 'Low Stock' : 'In Stock'}
                            </span>
                          </td>
                          <td style={{ padding: '11px 16px' }}>
                            <RowActions>
                              <button onClick={() => openDispense(m)} style={{ padding: '5px 11px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>Dispense</button>
                              <IconBtn icon={Edit}   onClick={() => openEditMed(m)} />
                              <IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && removeMedicine(m.id)} color="#DC2626" />
                            </RowActions>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ MCH ══ */}
        {activeTab === 'mch' && (
          <TableCard
            title="Maternal & Child Health"
            badge={
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ fontSize: 12, color: '#64748B' }}>{mchRecords.filter(r=>r.type==='prenatal').length} pre-natal</span>
                <span style={{ color: '#CBD5E1' }}>·</span>
                <span style={{ fontSize: 12, color: '#64748B' }}>{mchRecords.filter(r=>r.type==='child').length} child growth</span>
              </div>
            }
            action={<Btn size="sm" onClick={() => { setFormErr(''); setMchForm(emptyMCH); setShowMchModal(true); }}><Plus size={13} /> Add Record</Btn>}
          >
            {mchLoading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : mchRecords.filter(r => !search || r.motherName?.toLowerCase().includes(search.toLowerCase()) || r.childName?.toLowerCase().includes(search.toLowerCase())).length === 0
            ? <Empty icon={Baby} title="No MCH records" description="Track pre-natal visits and child growth milestones" action={<Btn size="sm" onClick={() => { setFormErr(''); setMchForm(emptyMCH); setShowMchModal(true); }}><Plus size={13} /> Add Record</Btn>} />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead><tr style={{ background: '#F8FAFC' }}>
                    {['Type','Mother / Guardian','Child Name','DOB','Weight','Height','Next Visit','Purok',''].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {mchRecords.filter(r => !search || r.motherName?.toLowerCase().includes(search.toLowerCase()) || r.childName?.toLowerCase().includes(search.toLowerCase())).map(r => (
                      <tr key={r.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '11px 16px' }}>
                          <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: r.type==='prenatal'?'#EEF3FF':'#ECFDF5', color: r.type==='prenatal'?'#1B4FDB':'#059669' }}>
                            {r.type==='prenatal'?'Pre-natal':'Child Growth'}
                          </span>
                        </td>
                        <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{r.motherName}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.childName || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.dateOfBirth || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.weight ? r.weight+' kg' : '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.height ? r.height+' cm' : '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.nextVisit || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.purok || '—'}</td>
                        <td style={{ padding: '11px 16px' }}><RowActions><IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && deleteMch(r.id)} color="#DC2626" /></RowActions></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ FAMILY PLANNING ══ */}
        {activeTab === 'fp' && (
          <TableCard
            title="Family Planning Clients"
            badge={
              <div style={{ display: 'flex', gap: 8 }}>
                {['Current User','New Acceptor','Dropout'].map(s => (
                  <span key={s} style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                    background: s==='Current User'?'#ECFDF5':s==='New Acceptor'?'#EFF6FF':'#FEF2F2',
                    color:      s==='Current User'?'#059669':s==='New Acceptor'?'#2563EB':'#DC2626' }}>
                    {fpRecords.filter(r=>r.status===s).length} {s}
                  </span>
                ))}
              </div>
            }
            action={<Btn size="sm" onClick={() => { setFormErr(''); setFpForm(emptyFP); setShowFpModal(true); }}><Plus size={13} /> Add Client</Btn>}
          >
            {fpLoading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : fpRecords.filter(r => !search || r.clientName?.toLowerCase().includes(search.toLowerCase())).length === 0
            ? <Empty icon={Heart} title="No family planning records" description="Register clients and track family planning methods" action={<Btn size="sm" onClick={() => { setFormErr(''); setFpForm(emptyFP); setShowFpModal(true); }}><Plus size={13} /> Add Client</Btn>} />
            : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                  <thead><tr style={{ background: '#F8FAFC' }}>
                    {['Client Name','Age','Purok','Method','Status','Start Date','Next Visit',''].map(h => <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {fpRecords.filter(r => !search || r.clientName?.toLowerCase().includes(search.toLowerCase())).map(r => (
                      <tr key={r.id} className="hs-row" style={{ borderTop: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{r.clientName}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.age || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.purok || '—'}</td>
                        <td style={{ padding: '11px 16px' }}><span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#EEF3FF', color: '#1B4FDB' }}>{r.method}</span></td>
                        <td style={{ padding: '11px 16px' }}><StatusPill status={r.status} /></td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.startDate || '—'}</td>
                        <td style={{ padding: '11px 16px', color: '#64748B' }}>{r.nextVisit || '—'}</td>
                        <td style={{ padding: '11px 16px' }}><RowActions><IconBtn icon={Trash2} onClick={() => window.confirm('Delete?') && deleteFp(r.id)} color="#DC2626" /></RowActions></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TableCard>
        )}

        {/* ══ CAMPAIGNS ══ */}
        {activeTab === 'campaigns' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
              {[['Planned','#2563EB','#EFF6FF'],['Ongoing','#D97706','#FFFBEB'],['Completed','#059669','#ECFDF5'],['Cancelled','#94A3B8','#F8FAFC']].map(([s,c,bg]) => (
                <div key={s} style={{ background: bg, borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #E8EDF5' }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: c }}>{campaigns.filter(camp=>camp.status===s).length}</div>
                  <div style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500 }}>{s}</div>
                </div>
              ))}
            </div>

            {campaignLoading ? <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading…</div>
            : campaigns.filter(c => !search || c.title?.toLowerCase().includes(search.toLowerCase())).length === 0 ? (
              <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5' }}>
                <Empty icon={Megaphone} title="No health campaigns" description="Plan and track vaccination drives, anti-dengue campaigns, and health outreaches" action={<Btn onClick={() => { setFormErr(''); setEditingCampaign(null); setCampaignForm(emptyCampaign); setShowCampaignModal(true); }}><Plus size={13} /> Create Campaign</Btn>} />
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 12 }}>
                {campaigns.filter(c => !search || c.title?.toLowerCase().includes(search.toLowerCase())).map(camp => {
                  const sC = { Planned:'#2563EB', Ongoing:'#D97706', Completed:'#059669', Cancelled:'#94A3B8' }[camp.status]||'#94A3B8';
                  const sB = { Planned:'#EFF6FF', Ongoing:'#FFFBEB', Completed:'#ECFDF5', Cancelled:'#F8FAFC' }[camp.status]||'#F8FAFC';
                  return (
                    <div key={camp.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', overflow: 'hidden', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
                      <div style={{ height: 3, background: sC }} />
                      <div style={{ padding: '16px 18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                          <div style={{ flex: 1, marginRight: 10 }}>
                            <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 4px', color: '#0F172A' }}>{camp.title}</h4>
                            <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#F1F5F9', color: '#64748B' }}>{camp.category}</span>
                          </div>
                          <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: sB, color: sC, flexShrink: 0 }}>{camp.status}</span>
                        </div>
                        {camp.description && <p style={{ fontSize: 12.5, color: '#64748B', margin: '6px 0 10px', lineHeight: 1.6 }}>{camp.description}</p>}
                        <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#94A3B8', flexWrap: 'wrap', marginBottom: 12 }}>
                          {camp.targetDate  && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={11} />{camp.targetDate}</span>}
                          {camp.location    && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={11} />{camp.location}</span>}
                          {camp.targetCount && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={11} />{camp.targetCount} target</span>}
                          {camp.responsible && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><User size={11} />{camp.responsible}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 6, borderTop: '1px solid #F1F5F9', paddingTop: 12 }}>
                          {camp.status === 'Planned'  && <Btn size="sm" variant="ghost" onClick={() => updateCampaignStatus(camp.id,'Ongoing')}  style={{ flex: 1, justifyContent: 'center' }}><TrendingUp size={12}/> Start</Btn>}
                          {camp.status === 'Ongoing'  && <Btn size="sm" variant="ghost" onClick={() => updateCampaignStatus(camp.id,'Completed')} style={{ flex: 1, justifyContent: 'center', color: '#059669' }}><Check size={12}/> Mark Done</Btn>}
                          <Btn size="sm" variant="ghost" onClick={() => { setEditingCampaign(camp); setCampaignForm({ title:camp.title, category:camp.category, targetDate:camp.targetDate||'', location:camp.location||'', targetCount:camp.targetCount||'', description:camp.description||'', status:camp.status, responsible:camp.responsible||'' }); setFormErr(''); setShowCampaignModal(true); }}><Edit size={12}/></Btn>
                          <IconBtn icon={Trash2} onClick={() => window.confirm('Delete campaign?') && deleteCampaign(camp.id)} color="#DC2626" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ QUEUE MANAGER ══ */}
        {activeTab === 'queue' && <QueueTab barangayId={barangayId} />}

        {/* ══ HEALTH EDUCATION ══ */}
        {activeTab === 'education' && <HealthEducationTab />}

        {/* ══ PROGRAM PARTICIPATION ══ */}
        {activeTab === 'participation' && <ProgramParticipation />}

        {/* ══ CONSENT MANAGEMENT ══ */}
        {activeTab === 'consent' && <ConsentManagement />}

        {/* ══ HEALTH DECLARATION FORM ══ */}
        {activeTab === 'declarations' && <HealthDeclarationForm />}

        {/* ══ REMINDERS ══ */}
        {activeTab === 'reminders' && (
          <HealthReminders appointments={appointments} immunizations={immunizations} />
        )}

        {/* ══ HEALTH ALERT BANNERS ══ */}
        {activeTab === 'alerts' && <HealthAlertBanners />}

        {/* ══════════════════════════════════════════════════════
            MODALS
        ══════════════════════════════════════════════════════ */}

        {/* AI Report */}
        {showReportModal && (
          <div onClick={() => !reportLoading && setShowReportModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(10,18,35,0.55)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 640, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 32px 80px rgba(10,18,35,0.22)', overflow: 'hidden', animation: 'hs-modal-in 0.2s cubic-bezier(0.32,1.1,0.6,1)' }}>
              <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={18} color="#7C3AED" style={{ animation: reportLoading ? 'hs-spin 1.5s linear infinite' : 'none' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A', margin: 0 }}>AI Health Situation Report</h2>
                  <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '2px 0 0' }}>{diseases.length} cases · {appointments.length} appointments · {medicines.length} medicines</p>
                </div>
                <button onClick={() => setShowReportModal(false)} disabled={reportLoading} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: reportLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', opacity: reportLoading ? 0.5 : 1 }}><X size={15} /></button>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                {reportLoading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '56px 0', gap: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sparkles size={22} color="#7C3AED" style={{ animation: 'hs-spin 1.5s linear infinite' }} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: '0 0 4px' }}>Analyzing health data…</p>
                      <p style={{ fontSize: 13, color: '#94A3B8', margin: 0 }}>AI is composing your situation report</p>
                    </div>
                  </div>
                ) : reportError ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 12, fontSize: 13.5, color: '#DC2626', fontWeight: 500 }}>
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />{reportError}
                  </div>
                ) : reportText ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: '#059669' }}>Report generated</span>
                      <span style={{ fontSize: 12, color: '#CBD5E1', marginLeft: 'auto' }}>{new Date().toLocaleDateString('en-PH', { month:'short', day:'numeric', year:'numeric' })}</span>
                    </div>
                    <div style={{ background: '#FAFBFE', border: '1px solid #E8EDF5', borderRadius: 12, padding: '20px 22px', fontSize: 13.5, lineHeight: 1.85, color: '#1E293B', whiteSpace: 'pre-wrap', fontFamily: "'Georgia', serif" }}>
                      {reportText}
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#CBD5E1' }}>
                    <Sparkles size={32} style={{ margin: '0 auto 10px', display: 'block' }} />
                    <p style={{ fontSize: 14, fontWeight: 500 }}>Click Generate to create your AI health summary</p>
                  </div>
                )}
              </div>
              <div style={{ padding: '14px 24px', borderTop: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                <Btn variant="ghost" onClick={() => setShowReportModal(false)}>Close</Btn>
                <button
                  onClick={handleGenerateReport} disabled={reportLoading}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, border: '1.5px solid #C4B5FD', background: '#FAFBFE', color: '#7C3AED', fontSize: 13, fontWeight: 600, cursor: reportLoading ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: reportLoading ? 0.6 : 1 }}
                >
                  <Sparkles size={13} />{reportLoading ? 'Generating…' : reportText ? 'Regenerate' : 'Generate Report'}
                </button>
                {reportText && (
                  <button
                    onClick={handleCopyReport}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 9, border: 'none', background: copied ? '#059669' : '#1B4FDB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }}
                  >
                    {copied ? <><CheckCheck size={13}/> Copied!</> : <><Copy size={13}/> Copy Report</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Appointment Modal */}
        <Modal open={showApptModal} onClose={() => setShowApptModal(false)} title="New Appointment" subtitle="Schedule a patient health appointment" icon={Calendar} accentColor="#1B4FDB"
          footer={<><Btn variant="ghost" onClick={() => setShowApptModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={handleApptSave} disabled={saving}><Save size={14}/>{saving?'Saving…':'Book Appointment'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Patient Name" required><input className="hs-input" style={inputStyle} value={apptForm.patientName} onChange={e => setApptForm(p=>({...p,patientName:e.target.value}))} placeholder="Full name" /></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Date" required><input type="date" className="hs-input" style={inputStyle} value={apptForm.appointmentDate} onChange={e=>setApptForm(p=>({...p,appointmentDate:e.target.value}))}/></Field>
            <Field label="Time"><input type="time" className="hs-input" style={inputStyle} value={apptForm.appointmentTime} onChange={e=>setApptForm(p=>({...p,appointmentTime:e.target.value}))}/></Field>
          </div>
          <Field label="Appointment Type">
            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
              {APPT_TYPES.map(t => <button key={t} type="button" className={`hs-type-chip ${apptForm.appointmentType===t?'selected':''}`} onClick={()=>setApptForm(p=>({...p,appointmentType:t}))}>{t}</button>)}
            </div>
          </Field>
          <Field label="Notes"><textarea className="hs-input" style={{...inputStyle, resize:'vertical'}} rows={3} value={apptForm.notes} onChange={e=>setApptForm(p=>({...p,notes:e.target.value}))} placeholder="Reason for visit, symptoms…"/></Field>
        </Modal>

        {/* Immunization Modal */}
        <Modal open={showImmModal} onClose={() => setShowImmModal(false)} title="Add Immunization Record" subtitle="Record a vaccine dose for a resident" icon={Syringe} accentColor="#0369A1"
          footer={<><Btn variant="ghost" onClick={() => setShowImmModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={handleImmSave} disabled={saving} style={{ background:'#0369A1' }}><Save size={14}/>{saving?'Saving…':'Add Record'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Patient Name" required><input className="hs-input" style={inputStyle} value={immForm.patientName} onChange={e=>setImmForm(p=>({...p,patientName:e.target.value}))} placeholder="Full name"/></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Vaccine" required><select className="hs-input" style={selectStyle} value={immForm.vaccineName} onChange={e=>setImmForm(p=>({...p,vaccineName:e.target.value}))}><option value="">Select vaccine</option>{VACCINES.map(v=><option key={v}>{v}</option>)}</select></Field>
            <Field label="Dose #"><input type="number" className="hs-input" style={{...inputStyle,textAlign:'center',fontWeight:700}} value={immForm.doseNumber} min="1" onChange={e=>setImmForm(p=>({...p,doseNumber:Number(e.target.value)}))}/></Field>
          </div>
          <Field label="Next Dose Date" hint="Leave blank if series is complete"><input type="date" className="hs-input" style={inputStyle} value={immForm.nextDoseDate} onChange={e=>setImmForm(p=>({...p,nextDoseDate:e.target.value}))}/></Field>
          <Field label="Remarks"><input className="hs-input" style={inputStyle} value={immForm.remarks} onChange={e=>setImmForm(p=>({...p,remarks:e.target.value}))} placeholder="Adverse reactions, batch number…"/></Field>
        </Modal>

        {/* Disease Modal */}
        <Modal open={showDiseaseModal} onClose={() => setShowDiseaseModal(false)} title={editingDisease?'Edit Disease Case':'Report Disease Case'} subtitle="Log a disease surveillance record" icon={Activity} accentColor="#DC2626" maxWidth={540}
          footer={<><Btn variant="ghost" onClick={() => setShowDiseaseModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={handleDiseaseSave} disabled={saving} style={{ background:'#DC2626' }}><Save size={14}/>{saving?'Saving…':editingDisease?'Update Case':'Report Case'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Disease" required><select className="hs-input" style={selectStyle} value={diseaseForm.disease} onChange={e=>setDiseaseForm(p=>({...p,disease:e.target.value}))}>{DISEASES.map(d=><option key={d}>{d}</option>)}</select></Field>
            <Field label="Status">
              <div style={{ display:'flex', gap:6 }}>
                {['Active','Recovered','Deceased'].map(s => {
                  const a = diseaseForm.status===s;
                  const c = { Active:'#DC2626', Recovered:'#059669', Deceased:'#64748B' }[s];
                  return <button key={s} type="button" onClick={()=>setDiseaseForm(p=>({...p,status:s}))} style={{ flex:1, padding:'7px 4px', borderRadius:8, border:`2px solid ${a?c:'#E2E8F0'}`, background:a?`${c}15`:'#fff', color:a?c:'#64748B', fontSize:12, fontWeight:a?700:500, cursor:'pointer', fontFamily:'inherit', transition:'all .12s' }}>{s}</button>;
                })}
              </div>
            </Field>
          </div>
          <Field label="Patient Name" hint="Anonymous if unknown"><input className="hs-input" style={inputStyle} value={diseaseForm.patientName} onChange={e=>setDiseaseForm(p=>({...p,patientName:e.target.value}))} placeholder="Juan Dela Cruz"/></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Purok / Sitio"><input className="hs-input" style={inputStyle} value={diseaseForm.purok} onChange={e=>setDiseaseForm(p=>({...p,purok:e.target.value}))} placeholder="e.g. Purok 3"/></Field>
            <Field label="Date of Onset"><input type="date" className="hs-input" style={inputStyle} value={diseaseForm.dateOnset} onChange={e=>setDiseaseForm(p=>({...p,dateOnset:e.target.value}))}/></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Age"><input className="hs-input" style={inputStyle} value={diseaseForm.age} onChange={e=>setDiseaseForm(p=>({...p,age:e.target.value}))} placeholder="e.g. 45"/></Field>
            <Field label="Gender">
              <div style={{ display:'flex', gap:6 }}>
                {['Male','Female'].map(g => { const a=diseaseForm.gender===g; return <button key={g} type="button" onClick={()=>setDiseaseForm(p=>({...p,gender:g}))} style={{ flex:1, padding:'8px', borderRadius:8, border:`2px solid ${a?'#1B4FDB':'#E2E8F0'}`, background:a?'#EEF3FF':'#fff', color:a?'#1B4FDB':'#64748B', fontSize:13, fontWeight:a?700:500, cursor:'pointer', fontFamily:'inherit', transition:'all .12s' }}>{g}</button>; })}
              </div>
            </Field>
          </div>
          <Field label="Notes"><textarea className="hs-input" style={{...inputStyle, resize:'vertical'}} rows={2} value={diseaseForm.notes} onChange={e=>setDiseaseForm(p=>({...p,notes:e.target.value}))} placeholder="Symptoms, contacts, treatment…"/></Field>
        </Modal>

        {/* Medicine Modal */}
        <Modal open={showMedModal} onClose={() => setShowMedModal(false)} title={editingMed?'Edit Medicine':'Add Medicine'} subtitle="Manage barangay health center inventory" icon={Pill} accentColor="#7C3AED" maxWidth={540}
          footer={<><Btn variant="ghost" onClick={() => setShowMedModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={handleMedSave} disabled={saving} style={{ background:'#7C3AED' }}><Save size={14}/>{saving?'Saving…':editingMed?'Update':'Add Medicine'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Medicine Name" required><input className="hs-input" style={inputStyle} value={medForm.name} onChange={e=>setMedForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Amoxicillin 500mg"/></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Category"><select className="hs-input" style={selectStyle} value={medForm.category} onChange={e=>setMedForm(p=>({...p,category:e.target.value}))}>{MED_CATS.map(c=><option key={c}>{c}</option>)}</select></Field>
            <Field label="Unit"><input className="hs-input" style={inputStyle} value={medForm.unit} onChange={e=>setMedForm(p=>({...p,unit:e.target.value}))} placeholder="pcs / tablets / ml"/></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Quantity on Hand"><input type="number" className="hs-input" style={{...inputStyle,fontWeight:700}} value={medForm.quantity} onChange={e=>setMedForm(p=>({...p,quantity:e.target.value}))} min="0"/></Field>
            <Field label="Low Stock Alert At" hint="Alert when stock drops below this"><input type="number" className="hs-input" style={{...inputStyle,fontWeight:600}} value={medForm.lowStockAt} onChange={e=>setMedForm(p=>({...p,lowStockAt:Number(e.target.value)}))} min="1"/></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Expiry Date"><input type="date" className="hs-input" style={inputStyle} value={medForm.expiryDate} onChange={e=>setMedForm(p=>({...p,expiryDate:e.target.value}))}/></Field>
            <Field label="Supplier"><input className="hs-input" style={inputStyle} value={medForm.supplier} onChange={e=>setMedForm(p=>({...p,supplier:e.target.value}))} placeholder="Optional"/></Field>
          </div>
        </Modal>

        {/* MCH Modal */}
        <Modal open={showMchModal} onClose={() => setShowMchModal(false)} title="Add MCH Record" subtitle="Maternal & Child Health tracking" icon={Baby} accentColor="#BE185D" maxWidth={560}
          footer={<><Btn variant="ghost" onClick={() => setShowMchModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={saveMch} disabled={saving} style={{ background:'#BE185D' }}><Save size={14}/>{saving?'Saving…':'Save Record'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Record Type">
            <div style={{ display:'flex', gap:8 }}>
              {[{val:'child',label:'Child Growth'},{val:'prenatal',label:'Pre-natal'}].map(t => {
                const a=mchForm.type===t.val;
                return <button key={t.val} type="button" onClick={()=>setMchForm(p=>({...p,type:t.val}))} style={{ flex:1, padding:'9px', borderRadius:9, border:`2px solid ${a?'#BE185D':'#E2E8F0'}`, background:a?'#FDF2F8':'#fff', color:a?'#BE185D':'#64748B', fontSize:13, fontWeight:a?700:500, cursor:'pointer', fontFamily:'inherit', transition:'all .15s' }}>{t.label}</button>;
              })}
            </div>
          </Field>
          <Field label="Mother / Guardian Name" required><input className="hs-input" style={inputStyle} value={mchForm.motherName} onChange={e=>setMchForm(p=>({...p,motherName:e.target.value}))} placeholder="Full name"/></Field>
          {mchForm.type==='child' && <Field label="Child Name"><input className="hs-input" style={inputStyle} value={mchForm.childName} onChange={e=>setMchForm(p=>({...p,childName:e.target.value}))} placeholder="Child's full name"/></Field>}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label={mchForm.type==='prenatal'?'LMP / Est. Due Date':'Date of Birth'}><input type="date" className="hs-input" style={inputStyle} value={mchForm.dateOfBirth} onChange={e=>setMchForm(p=>({...p,dateOfBirth:e.target.value}))}/></Field>
            <Field label="Purok"><input className="hs-input" style={inputStyle} value={mchForm.purok} onChange={e=>setMchForm(p=>({...p,purok:e.target.value}))} placeholder="e.g. Purok 2"/></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns: mchForm.type==='prenatal'?'1fr 1fr 1fr':'1fr 1fr', gap:12 }}>
            <Field label="Weight (kg)"><input type="number" step="0.1" className="hs-input" style={inputStyle} value={mchForm.weight} onChange={e=>setMchForm(p=>({...p,weight:e.target.value}))} placeholder="0.0"/></Field>
            <Field label="Height (cm)"><input type="number" step="0.1" className="hs-input" style={inputStyle} value={mchForm.height} onChange={e=>setMchForm(p=>({...p,height:e.target.value}))} placeholder="0.0"/></Field>
            {mchForm.type==='prenatal' && <Field label="AOG (weeks)"><input type="number" className="hs-input" style={inputStyle} value={mchForm.gestationalAge} onChange={e=>setMchForm(p=>({...p,gestationalAge:e.target.value}))} placeholder="0"/></Field>}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Last Visit"><input type="date" className="hs-input" style={inputStyle} value={mchForm.lastVisit} onChange={e=>setMchForm(p=>({...p,lastVisit:e.target.value}))}/></Field>
            <Field label="Next Visit"><input type="date" className="hs-input" style={inputStyle} value={mchForm.nextVisit} onChange={e=>setMchForm(p=>({...p,nextVisit:e.target.value}))}/></Field>
          </div>
          <Field label="Notes"><textarea className="hs-input" style={{...inputStyle, resize:'vertical'}} rows={2} value={mchForm.notes} onChange={e=>setMchForm(p=>({...p,notes:e.target.value}))} placeholder="Observations, concerns…"/></Field>
        </Modal>

        {/* FP Modal */}
        <Modal open={showFpModal} onClose={() => setShowFpModal(false)} title="Add FP Client" subtitle="Family planning client registration" icon={Heart} accentColor="#0F766E"
          footer={<><Btn variant="ghost" onClick={() => setShowFpModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={saveFp} disabled={saving} style={{ background:'#0F766E' }}><Save size={14}/>{saving?'Saving…':'Add Client'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Client Name" required><input className="hs-input" style={inputStyle} value={fpForm.clientName} onChange={e=>setFpForm(p=>({...p,clientName:e.target.value}))} placeholder="Full name"/></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Age"><input type="number" className="hs-input" style={inputStyle} value={fpForm.age} onChange={e=>setFpForm(p=>({...p,age:e.target.value}))} placeholder="e.g. 28"/></Field>
            <Field label="Purok"><input className="hs-input" style={inputStyle} value={fpForm.purok} onChange={e=>setFpForm(p=>({...p,purok:e.target.value}))} placeholder="e.g. Purok 1"/></Field>
          </div>
          <Field label="FP Method">
            <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
              {FP_METHODS.map(m => { const a=fpForm.method===m; return <button key={m} type="button" className={`hs-type-chip ${a?'selected':''}`} style={a?{borderColor:'#0F766E',background:'#F0FDFA',color:'#0F766E'}:{}} onClick={()=>setFpForm(p=>({...p,method:m}))}>{m}</button>; })}
            </div>
          </Field>
          <Field label="Status">
            <div style={{ display:'flex', gap:6 }}>
              {FP_STATUSES.map(s => {
                const a=fpForm.status===s;
                const c={'Current User':'#059669','New Acceptor':'#2563EB','Dropout':'#DC2626','Completed':'#64748B'}[s];
                return <button key={s} type="button" onClick={()=>setFpForm(p=>({...p,status:s}))} style={{ flex:1, padding:'7px 4px', borderRadius:8, border:`2px solid ${a?c:'#E2E8F0'}`, background:a?`${c}15`:'#fff', color:a?c:'#64748B', fontSize:11.5, fontWeight:a?700:500, cursor:'pointer', fontFamily:'inherit', transition:'all .12s' }}>{s}</button>;
              })}
            </div>
          </Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Start Date"><input type="date" className="hs-input" style={inputStyle} value={fpForm.startDate} onChange={e=>setFpForm(p=>({...p,startDate:e.target.value}))}/></Field>
            <Field label="Next Visit"><input type="date" className="hs-input" style={inputStyle} value={fpForm.nextVisit} onChange={e=>setFpForm(p=>({...p,nextVisit:e.target.value}))}/></Field>
          </div>
          <Field label="Notes"><textarea className="hs-input" style={{...inputStyle, resize:'vertical'}} rows={2} value={fpForm.notes} onChange={e=>setFpForm(p=>({...p,notes:e.target.value}))} placeholder="Additional remarks…"/></Field>
        </Modal>

        {/* Campaign Modal */}
        <Modal open={showCampaignModal} onClose={() => setShowCampaignModal(false)} title={editingCampaign?'Edit Campaign':'New Health Campaign'} subtitle="Plan and track health outreaches & drives" icon={Megaphone} accentColor="#1D4ED8" maxWidth={560}
          footer={<><Btn variant="ghost" onClick={() => setShowCampaignModal(false)} disabled={saving}>Cancel</Btn><Btn onClick={saveCampaign} disabled={saving} style={{ background:'#1D4ED8' }}><Save size={14}/>{saving?'Saving…':editingCampaign?'Update Campaign':'Create Campaign'}</Btn></>}
        >
          <FormErr msg={formErr} />
          <Field label="Campaign Title" required><input className="hs-input" style={inputStyle} value={campaignForm.title} onChange={e=>setCampaignForm(p=>({...p,title:e.target.value}))} placeholder="e.g. Anti-Dengue Community Drive 2025"/></Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Category"><select className="hs-input" style={selectStyle} value={campaignForm.category} onChange={e=>setCampaignForm(p=>({...p,category:e.target.value}))}>{CAMPAIGN_CATS.map(c=><option key={c}>{c}</option>)}</select></Field>
            <Field label="Status"><select className="hs-input" style={selectStyle} value={campaignForm.status} onChange={e=>setCampaignForm(p=>({...p,status:e.target.value}))}>{CAMPAIGN_STS.map(s=><option key={s}>{s}</option>)}</select></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Target Date"><input type="date" className="hs-input" style={inputStyle} value={campaignForm.targetDate} onChange={e=>setCampaignForm(p=>({...p,targetDate:e.target.value}))}/></Field>
            <Field label="Target Participants"><input type="number" className="hs-input" style={inputStyle} value={campaignForm.targetCount} onChange={e=>setCampaignForm(p=>({...p,targetCount:e.target.value}))} placeholder="e.g. 200" min={0}/></Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Field label="Location / Venue"><input className="hs-input" style={inputStyle} value={campaignForm.location} onChange={e=>setCampaignForm(p=>({...p,location:e.target.value}))} placeholder="e.g. Barangay Hall"/></Field>
            <Field label="Person Responsible"><input className="hs-input" style={inputStyle} value={campaignForm.responsible} onChange={e=>setCampaignForm(p=>({...p,responsible:e.target.value}))} placeholder="e.g. Nurse / Kagawad"/></Field>
          </div>
          <Field label="Description / Objectives"><textarea className="hs-input" style={{...inputStyle, resize:'vertical'}} rows={3} value={campaignForm.description} onChange={e=>setCampaignForm(p=>({...p,description:e.target.value}))} placeholder="What is this campaign about? What are the goals?"/></Field>
        </Modal>

        {/* Dispense Modal */}
        <Modal open={showDispense} onClose={() => setShowDispense(false)} title="Dispense Medicine" subtitle={dispensingMed?.name || 'Selected medicine'} icon={Pill} accentColor="#0369A1" maxWidth={380}
          footer={<><Btn variant="ghost" onClick={() => setShowDispense(false)}>Cancel</Btn><Btn onClick={handleDispense} style={{ background:'#0369A1' }}><Save size={14}/> Dispense</Btn></>}
        >
          {dispensingMed && (
            <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', background:'#F0F9FF', border:'1px solid #BAE6FD', borderRadius:10 }}>
              <div style={{ width:36, height:36, borderRadius:9, background:'#DBEAFE', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><Pill size={16} color="#2563EB"/></div>
              <div>
                <p style={{ fontSize:14, fontWeight:700, color:'#0F172A', margin:0 }}>{dispensingMed.name}</p>
                <p style={{ fontSize:12.5, color:'#64748B', margin:'2px 0 0' }}>Available: <strong style={{ color:'#0369A1' }}>{dispensingMed.quantity} {dispensingMed.unit||'pcs'}</strong></p>
              </div>
            </div>
          )}
          <Field label="Quantity to Dispense" required>
            <input type="number" className="hs-input" style={{...inputStyle, fontSize:22, fontWeight:800, textAlign:'center'}} value={dispenseQty} min="1" max={dispensingMed?.quantity} onChange={e=>setDispenseQty(Number(e.target.value))}/>
            {dispensingMed && dispenseQty > dispensingMed.quantity && <span style={{ fontSize:12, color:'#DC2626', marginTop:4, display:'block', fontWeight:600 }}>⚠ Exceeds available stock</span>}
          </Field>
        </Modal>

      </div>
    </>
  );
}