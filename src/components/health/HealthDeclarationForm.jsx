// src/components/health/HealthDeclarationForm.jsx
// Health Declaration Form — patient self-reported health status survey
// Supports walk-in declarations and pre-appointment screening

import React, { useState, useEffect } from 'react';
import {
  ClipboardList, User, Heart, AlertTriangle, CheckCircle,
  ChevronRight, ChevronLeft, Save, X, Plus, Trash2,
  Thermometer, Activity, Baby, Pill, ShieldAlert, FileText,
  Check, Loader, Download, Eye, RefreshCw,
} from 'lucide-react';

// ── Constants ────────────────────────────────────────────────
const PURPOSES = [
  'General Check-up', 'Follow-up Consultation', 'Pre-natal Visit',
  'Immunization', 'Blood Pressure Monitoring', 'Dental Check',
  'Laboratory Request', 'Medicine Pick-up', 'Certificate of Health',
  'Other',
];

const COMMON_CONDITIONS = [
  'Hypertension', 'Diabetes', 'Asthma', 'Heart Disease',
  'Tuberculosis', 'Kidney Disease', 'Thyroid Disorder',
  'Epilepsy / Seizures', 'Cancer', 'Mental Health Condition',
];

const COMMON_SYMPTOMS = [
  'Fever', 'Cough', 'Colds / Runny Nose', 'Sore Throat',
  'Headache', 'Body Pain / Myalgia', 'Fatigue / Weakness',
  'Difficulty Breathing', 'Chest Pain', 'Diarrhea',
  'Vomiting / Nausea', 'Rash / Skin Lesion', 'Dizziness',
  'Loss of Appetite', 'Eye Redness',
];

const COMMON_MEDS = [
  'Amlodipine', 'Metformin', 'Losartan', 'Atorvastatin',
  'Salbutamol (Ventolin)', 'Omeprazole', 'Amoxicillin',
  'Mefenamic Acid', 'Paracetamol', 'Lagundi',
];

const ALLERGIES = [
  'Penicillin', 'Sulfa drugs', 'Aspirin / NSAIDs',
  'Tetracycline', 'Iodine', 'Latex', 'Peanuts', 'Shellfish',
];

const STEPS = [
  { id: 'personal',  label: 'Personal Info',   icon: User        },
  { id: 'visit',     label: 'Visit Details',   icon: ClipboardList },
  { id: 'symptoms',  label: 'Symptoms',        icon: Thermometer  },
  { id: 'history',   label: 'Medical History', icon: Heart        },
  { id: 'confirm',   label: 'Confirm & Submit',icon: CheckCircle  },
];

const emptyForm = {
  // Personal
  fullName: '', age: '', sex: '', purok: '', contactNo: '', pregnant: false,
  // Visit
  visitDate: new Date().toISOString().split('T')[0],
  purpose: 'General Check-up', purposeOther: '',
  // Symptoms
  hasSymptoms: false, symptoms: [], symptomOther: '',
  feverTemp: '', symptomDays: '',
  // History
  hasConditions: false, conditions: [], conditionOther: '',
  currentMeds: [], medOther: '',
  allergies: [], allergyOther: '',
  // Consent
  consentTreatment: false, consentDataPrivacy: false,
};

// ── Sub-components ────────────────────────────────────────────
const inputSt = {
  width: '100%', padding: '9px 12px', borderRadius: 9,
  border: '1.5px solid #E2E8F0', fontSize: 13.5, color: '#0F172A',
  background: '#FAFBFE', outline: 'none', fontFamily: 'inherit',
};

function Chip({ label, selected, onClick, color = '#1B4FDB' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '6px 13px', borderRadius: 20, fontSize: 12.5,
        fontWeight: selected ? 700 : 500,
        border: selected ? `1.5px solid ${color}` : '1.5px solid #E2E8F0',
        background: selected ? `${color}15` : '#fff',
        color: selected ? color : '#64748B',
        cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s',
      }}
    >
      
      {label}
    </button>
  );
}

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

function SectionHeader({ icon: Icon, title, subtitle, color = '#1B4FDB' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} color={color} />
      </div>
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>{title}</h3>
        {subtitle && <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '2px 0 0' }}>{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Steps ─────────────────────────────────────────────────────
function StepPersonal({ form, setForm }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SectionHeader icon={User} title="Personal Information" subtitle="Patient's basic identification details" />
      <Field label="Full Name" required>
        <input className="hdf-input" style={inputSt} value={form.fullName}
          onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))} placeholder="Last Name, First Name M.I." />
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Age" required>
          <input type="number" className="hdf-input" style={inputSt} value={form.age} min="0" max="120"
            onChange={e => setForm(p => ({ ...p, age: e.target.value }))} placeholder="e.g. 35" />
        </Field>
        <Field label="Sex" required>
          <div style={{ display: 'flex', gap: 8 }}>
            {['Male', 'Female'].map(s => {
              const a = form.sex === s;
              return (
                <button key={s} type="button" onClick={() => setForm(p => ({ ...p, sex: s, pregnant: s === 'Male' ? false : p.pregnant }))}
                  style={{ flex: 1, padding: '9px', borderRadius: 9, border: `2px solid ${a ? '#1B4FDB' : '#E2E8F0'}`, background: a ? '#EEF3FF' : '#fff', color: a ? '#1B4FDB' : '#64748B', fontWeight: a ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5, transition: 'all .12s' }}>
                  {s}
                </button>
              );
            })}
          </div>
        </Field>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Purok / Sitio">
          <input className="hdf-input" style={inputSt} value={form.purok}
            onChange={e => setForm(p => ({ ...p, purok: e.target.value }))} placeholder="e.g. Purok 3" />
        </Field>
        <Field label="Contact No.">
          <input className="hdf-input" style={inputSt} value={form.contactNo} type="tel"
            onChange={e => setForm(p => ({ ...p, contactNo: e.target.value }))} placeholder="09XX-XXX-XXXX" />
        </Field>
      </div>
      {form.sex === 'Female' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: '#FDF2F8', border: '1.5px solid #FBCFE8', borderRadius: 10 }}>
          <input type="checkbox" id="pregnant" checked={form.pregnant}
            onChange={e => setForm(p => ({ ...p, pregnant: e.target.checked }))}
            style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#BE185D' }} />
          <label htmlFor="pregnant" style={{ fontSize: 13.5, fontWeight: 600, color: '#BE185D', cursor: 'pointer' }}>
            Currently pregnant / possibly pregnant
          </label>
        </div>
      )}
    </div>
  );
}

function StepVisit({ form, setForm }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SectionHeader icon={ClipboardList} title="Visit Details" subtitle="What brings you to the health center today?" color="#0369A1" />
      <Field label="Date of Visit" required>
        <input type="date" className="hdf-input" style={inputSt} value={form.visitDate}
          onChange={e => setForm(p => ({ ...p, visitDate: e.target.value }))} />
      </Field>
      <Field label="Purpose of Visit" required>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {PURPOSES.map(pu => (
            <Chip key={pu} label={pu} selected={form.purpose === pu} color="#0369A1"
              onClick={() => setForm(p => ({ ...p, purpose: pu }))} />
          ))}
        </div>
      </Field>
      {form.purpose === 'Other' && (
        <Field label="Please specify">
          <input className="hdf-input" style={inputSt} value={form.purposeOther}
            onChange={e => setForm(p => ({ ...p, purposeOther: e.target.value }))} placeholder="Describe your visit purpose" />
        </Field>
      )}
    </div>
  );
}

function StepSymptoms({ form, setForm }) {
  const toggle = (arr, key, val) => {
    const cur = form[arr];
    setForm(p => ({ ...p, [arr]: cur.includes(val) ? cur.filter(x => x !== val) : [...cur, val], [key]: true }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SectionHeader icon={Thermometer} title="Current Symptoms" subtitle="Any symptoms you are experiencing today" color="#DC2626" />

      <div style={{ display: 'flex', gap: 10 }}>
        {[{ val: false, label: 'No symptoms', desc: 'Feeling well' }, { val: true, label: 'Yes, I have symptoms', desc: 'List them below' }].map(opt => {
          const a = form.hasSymptoms === opt.val;
          const c = opt.val ? '#DC2626' : '#059669';
          return (
            <button key={String(opt.val)} type="button" onClick={() => setForm(p => ({ ...p, hasSymptoms: opt.val, symptoms: opt.val ? p.symptoms : [] }))}
              style={{ flex: 1, padding: '12px 16px', borderRadius: 12, border: `2px solid ${a ? c : '#E2E8F0'}`, background: a ? `${c}10` : '#fff', cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s', textAlign: 'left' }}>
              <p style={{ fontSize: 13.5, fontWeight: 700, color: a ? c : '#64748B', margin: '0 0 2px' }}>{opt.label}</p>
              <p style={{ fontSize: 12, color: '#94A3B8', margin: 0 }}>{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {form.hasSymptoms && (
        <>
          <Field label="Select all that apply">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 4 }}>
              {COMMON_SYMPTOMS.map(s => (
                <Chip key={s} label={s} selected={form.symptoms.includes(s)} color="#DC2626"
                  onClick={() => {
                    const cur = form.symptoms;
                    setForm(p => ({ ...p, symptoms: cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s] }));
                  }} />
              ))}
            </div>
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {form.symptoms.includes('Fever') && (
              <Field label="Temperature (°C)" hint="If measured">
                <input type="number" step="0.1" className="hdf-input" style={inputSt} value={form.feverTemp}
                  onChange={e => setForm(p => ({ ...p, feverTemp: e.target.value }))} placeholder="e.g. 38.5" />
              </Field>
            )}
            <Field label="Days with symptoms">
              <input type="number" className="hdf-input" style={inputSt} value={form.symptomDays} min="0"
                onChange={e => setForm(p => ({ ...p, symptomDays: e.target.value }))} placeholder="e.g. 3" />
            </Field>
          </div>

          <Field label="Other symptoms not listed above">
            <input className="hdf-input" style={inputSt} value={form.symptomOther}
              onChange={e => setForm(p => ({ ...p, symptomOther: e.target.value }))} placeholder="Describe additional symptoms…" />
          </Field>
        </>
      )}
    </div>
  );
}

function StepHistory({ form, setForm }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <SectionHeader icon={Heart} title="Medical History" subtitle="Known conditions, medications & allergies" color="#7C3AED" />

      {/* Conditions */}
      <div>
        <p style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>
          Known Medical Conditions <span style={{ fontSize: 12, fontWeight: 500, color: '#94A3B8' }}>(check all that apply)</span>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {COMMON_CONDITIONS.map(c => (
            <Chip key={c} label={c} selected={form.conditions.includes(c)} color="#7C3AED"
              onClick={() => {
                const cur = form.conditions;
                setForm(p => ({ ...p, conditions: cur.includes(c) ? cur.filter(x => x !== c) : [...cur, c], hasConditions: true }));
              }} />
          ))}
        </div>
        <input className="hdf-input" style={{ ...inputSt, marginTop: 8 }} value={form.conditionOther}
          onChange={e => setForm(p => ({ ...p, conditionOther: e.target.value }))} placeholder="Other condition not listed…" />
      </div>

      {/* Medications */}
      <div>
        <p style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>
          Current Medications <span style={{ fontSize: 12, fontWeight: 500, color: '#94A3B8' }}>(regularly taking)</span>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {COMMON_MEDS.map(m => (
            <Chip key={m} label={m} selected={form.currentMeds.includes(m)} color="#0369A1"
              onClick={() => {
                const cur = form.currentMeds;
                setForm(p => ({ ...p, currentMeds: cur.includes(m) ? cur.filter(x => x !== m) : [...cur, m] }));
              }} />
          ))}
        </div>
        <input className="hdf-input" style={{ ...inputSt, marginTop: 8 }} value={form.medOther}
          onChange={e => setForm(p => ({ ...p, medOther: e.target.value }))} placeholder="Other medication not listed…" />
      </div>

      {/* Allergies */}
      <div>
        <p style={{ fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>
          Known Allergies <span style={{ fontSize: 12, fontWeight: 500, color: '#94A3B8' }}>(drugs, food, etc.)</span>
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {ALLERGIES.map(a => (
            <Chip key={a} label={a} selected={form.allergies.includes(a)} color="#D97706"
              onClick={() => {
                const cur = form.allergies;
                setForm(p => ({ ...p, allergies: cur.includes(a) ? cur.filter(x => x !== a) : [...cur, a] }));
              }} />
          ))}
        </div>
        <input className="hdf-input" style={{ ...inputSt, marginTop: 8 }} value={form.allergyOther}
          onChange={e => setForm(p => ({ ...p, allergyOther: e.target.value }))} placeholder="Other allergy not listed…" />
      </div>
    </div>
  );
}

function StepConfirm({ form }) {
  const InfoRow = ({ label, value, highlight }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '9px 0', borderBottom: '1px solid #F1F5F9', gap: 12 }}>
      <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500, flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 13, color: highlight ? '#DC2626' : '#0F172A', fontWeight: highlight ? 700 : 500, textAlign: 'right' }}>
        {value || '—'}
      </span>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SectionHeader icon={CheckCircle} title="Review & Confirm" subtitle="Please verify your information before submitting" color="#059669" />

      <div style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', padding: '14px 18px' }}>
        <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Personal</p>
        <InfoRow label="Full Name" value={form.fullName} />
        <InfoRow label="Age / Sex" value={`${form.age} yrs old, ${form.sex}${form.pregnant ? ' (Pregnant)' : ''}`} />
        <InfoRow label="Purok" value={form.purok} />
        <InfoRow label="Contact" value={form.contactNo} />
      </div>

      <div style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', padding: '14px 18px' }}>
        <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Visit</p>
        <InfoRow label="Date" value={form.visitDate} />
        <InfoRow label="Purpose" value={form.purpose === 'Other' ? form.purposeOther : form.purpose} />
      </div>

      <div style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', padding: '14px 18px' }}>
        <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 8px' }}>Health Status</p>
        <InfoRow label="Symptoms" value={
          form.hasSymptoms
            ? [...form.symptoms, form.symptomOther].filter(Boolean).join(', ') || 'Yes (unspecified)'
            : 'None reported'
        } highlight={form.hasSymptoms && form.symptoms.length > 0} />
        <InfoRow label="Conditions" value={[...form.conditions, form.conditionOther].filter(Boolean).join(', ')} />
        <InfoRow label="Current Meds" value={[...form.currentMeds, form.medOther].filter(Boolean).join(', ')} />
        <InfoRow label="Allergies" value={[...form.allergies, form.allergyOther].filter(Boolean).join(', ')} highlight={form.allergies.length > 0 || !!form.allergyOther} />
      </div>

      {/* Consent */}
      <div style={{ background: '#ECFDF5', borderRadius: 12, border: '1.5px solid #A7F3D0', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: '#059669', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldAlert size={14} /> Patient Consent
        </p>
        <p style={{ fontSize: 12.5, color: '#374151', margin: 0, lineHeight: 1.6 }}>
          By submitting this form, I certify that all information provided is accurate to the best of my knowledge and I consent to medical treatment and data collection for health monitoring purposes under the Data Privacy Act of 2012.
        </p>
      </div>
    </div>
  );
}

// ── Declaration Records List ──────────────────────────────────
function DeclarationsList({ declarations, onView }) {
  if (declarations.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '56px 24px', color: '#94A3B8' }}>
        <ClipboardList size={36} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
        <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px', color: '#374151' }}>No declarations yet</p>
        <p style={{ fontSize: 13, margin: 0 }}>Patient health declarations will appear here.</p>
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
        <thead>
          <tr style={{ background: '#F8FAFC' }}>
            {['Date', 'Patient', 'Age/Sex', 'Purpose', 'Symptoms', 'Allergies', ''].map(h => (
              <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748B', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {declarations.map(d => (
            <tr key={d.id} style={{ borderTop: '1px solid #F1F5F9', cursor: 'pointer' }} onClick={() => onView(d)}>
              <td style={{ padding: '11px 16px', color: '#64748B' }}>{d.visitDate}</td>
              <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0F172A' }}>{d.fullName}</td>
              <td style={{ padding: '11px 16px', color: '#64748B' }}>{d.age} / {d.sex}{d.pregnant ? ' Pregnant' : ''}</td>
              <td style={{ padding: '11px 16px' }}>
                <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#EEF3FF', color: '#1B4FDB' }}>
                  {d.purpose === 'Other' ? d.purposeOther : d.purpose}
                </span>
              </td>
              <td style={{ padding: '11px 16px' }}>
                {d.hasSymptoms && d.symptoms?.length > 0 ? (
                  <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#FEF2F2', color: '#DC2626' }}>
                    {d.symptoms.length} symptom{d.symptoms.length !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <span style={{ fontSize: 12, color: '#94A3B8' }}>None</span>
                )}
              </td>
              <td style={{ padding: '11px 16px' }}>
                {d.allergies?.length > 0 ? (
                  <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: '#FFFBEB', color: '#D97706' }}>
                    {d.allergies.length} allerg{d.allergies.length !== 1 ? 'ies' : 'y'}
                  </span>
                ) : (
                  <span style={{ fontSize: 12, color: '#94A3B8' }}>None</span>
                )}
              </td>
              <td style={{ padding: '11px 16px' }}>
                <button style={{ padding: '5px 10px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Eye size={12} /> View
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export default function HealthDeclarationForm() {
  const [view, setView] = useState('list'); // 'list' | 'form' | 'view'
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [declarations, setDeclarations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);
  const [formErr, setFormErr] = useState('');

  useEffect(() => { loadDeclarations(); }, []);

  const loadDeclarations = async () => {
    setLoading(true);
    try {
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      const snap = await getDocs(query(collection(db, 'health_declarations'), orderBy('systemInfo.createdAt', 'desc')));
      setDeclarations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {
      // fallback: show empty
    } finally {
      setLoading(false);
    }
  };

  const validateStep = () => {
    if (step === 0) {
      if (!form.fullName.trim()) { setFormErr('Full name is required.'); return false; }
      if (!form.age) { setFormErr('Age is required.'); return false; }
      if (!form.sex) { setFormErr('Please select sex.'); return false; }
    }
    if (step === 1) {
      if (!form.visitDate) { setFormErr('Visit date is required.'); return false; }
      if (!form.purpose) { setFormErr('Purpose is required.'); return false; }
    }
    setFormErr('');
    return true;
  };

  const next = () => { if (validateStep()) setStep(s => s + 1); };
  const prev = () => { setFormErr(''); setStep(s => s - 1); };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      const { db } = await import('../../services/firebase');
      await addDoc(collection(db, 'health_declarations'), {
        ...form,
        systemInfo: { createdAt: serverTimestamp() },
      });
      setSaved(true);
      await loadDeclarations();
      setTimeout(() => {
        setSaved(false);
        setView('list');
        setForm(emptyForm);
        setStep(0);
      }, 1800);
    } catch (e) {
      setFormErr('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const currentStep = STEPS[step];

  // ── View Record Modal ─────────────────────────────────────
  if (viewRecord) {
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(10,18,35,0.55)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 580, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 32px 80px rgba(10,18,35,0.22)' }}>
          <div style={{ padding: '18px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 12, position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardList size={17} color="#1B4FDB" />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>Health Declaration</h2>
              <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>{viewRecord.fullName} · {viewRecord.visitDate}</p>
            </div>
            <button onClick={() => setViewRecord(null)} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={15} color="#64748B" />
            </button>
          </div>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { title: 'Personal', items: [['Name', viewRecord.fullName], ['Age', `${viewRecord.age} yrs`], ['Sex', `${viewRecord.sex}${viewRecord.pregnant ? ' (Pregnant)' : ''}`], ['Purok', viewRecord.purok], ['Contact', viewRecord.contactNo]] },
              { title: 'Visit', items: [['Date', viewRecord.visitDate], ['Purpose', viewRecord.purpose === 'Other' ? viewRecord.purposeOther : viewRecord.purpose]] },
              { title: 'Symptoms', items: [['Has Symptoms', viewRecord.hasSymptoms ? 'Yes' : 'No'], ['Listed', viewRecord.symptoms?.join(', ') || '—'], ['Duration', viewRecord.symptomDays ? `${viewRecord.symptomDays} days` : '—'], ['Temperature', viewRecord.feverTemp ? `${viewRecord.feverTemp}°C` : '—'], ['Other', viewRecord.symptomOther || '—']] },
              { title: 'Medical History', items: [['Conditions', [...(viewRecord.conditions || []), viewRecord.conditionOther].filter(Boolean).join(', ') || 'None'], ['Medications', [...(viewRecord.currentMeds || []), viewRecord.medOther].filter(Boolean).join(', ') || 'None'], ['Allergies', [...(viewRecord.allergies || []), viewRecord.allergyOther].filter(Boolean).join(', ') || 'None']] },
            ].map(section => (
              <div key={section.title} style={{ background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', padding: '14px 18px' }}>
                <p style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 10px' }}>{section.title}</p>
                {section.items.map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px dashed #F1F5F9' }}>
                    <span style={{ fontSize: 12.5, color: '#64748B' }}>{label}</span>
                    <span style={{ fontSize: 13, color: '#0F172A', fontWeight: 500, textAlign: 'right', maxWidth: '60%' }}>{value || '—'}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Form View ─────────────────────────────────────────────
  if (view === 'form') {
    return (
      <div>
        <style>{`
          .hdf-input:focus { border-color: #1B4FDB !important; box-shadow: 0 0 0 3px rgba(27,79,219,0.10); }
          @keyframes hdf-success { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        `}</style>

        {/* Top progress bar */}
        <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8EDF5', padding: '14px 20px', marginBottom: 18, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>New Health Declaration Form</h3>
              <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '2px 0 0' }}>Step {step + 1} of {STEPS.length} — {currentStep.label}</p>
            </div>
            <button onClick={() => { setView('list'); setForm(emptyForm); setStep(0); setFormErr(''); }}
              style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={15} color="#64748B" />
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const done = i < step;
              const active = i === step;
              return (
                <div key={s.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: '100%', height: 3, borderRadius: 3, background: done ? '#1B4FDB' : active ? '#93C5FD' : '#E2E8F0', transition: 'background 0.3s' }} />
                  <span style={{ fontSize: 11, fontWeight: active ? 700 : 500, color: active ? '#1B4FDB' : done ? '#059669' : '#94A3B8', transition: 'color 0.2s' }}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Form card */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', padding: '24px', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', marginBottom: 16 }}>
          {step === 0 && <StepPersonal form={form} setForm={setForm} />}
          {step === 1 && <StepVisit form={form} setForm={setForm} />}
          {step === 2 && <StepSymptoms form={form} setForm={setForm} />}
          {step === 3 && <StepHistory form={form} setForm={setForm} />}
          {step === 4 && <StepConfirm form={form} />}

          {formErr && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#FEF2F2', border: '1.5px solid #FECACA', borderRadius: 10, marginTop: 16, fontSize: 13, color: '#DC2626', fontWeight: 500 }}>
              <AlertTriangle size={14} />{formErr}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={prev} disabled={step === 0}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 9, border: '1.5px solid #E2E8F0', background: '#fff', fontSize: 13.5, fontWeight: 600, color: '#64748B', cursor: step === 0 ? 'not-allowed' : 'pointer', opacity: step === 0 ? 0.4 : 1, fontFamily: 'inherit' }}>
            <ChevronLeft size={16} /> Previous
          </button>

          {step < STEPS.length - 1 ? (
            <button onClick={next}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 9, border: 'none', background: '#1B4FDB', fontSize: 13.5, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={saving || saved}
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 22px', borderRadius: 9, border: 'none', background: saved ? '#059669' : '#1B4FDB', fontSize: 13.5, fontWeight: 700, color: '#fff', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', transition: 'background 0.2s', animation: saved ? 'hdf-success 0.4s ease' : 'none' }}>
              {saving ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</> : saved ? <><Check size={14} /> Submitted!</> : <><Save size={14} /> Submit Declaration</>}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── List View ─────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`.hdf-input:focus { border-color: #1B4FDB !important; box-shadow: 0 0 0 3px rgba(27,79,219,0.10); }`}</style>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
        {[
          { label: 'Total Declarations', value: declarations.length, color: '#1B4FDB', bg: '#EEF3FF' },
          { label: 'With Symptoms', value: declarations.filter(d => d.hasSymptoms && d.symptoms?.length).length, color: '#DC2626', bg: '#FEF2F2' },
          { label: 'With Allergies', value: declarations.filter(d => d.allergies?.length).length, color: '#D97706', bg: '#FFFBEB' },
          { label: 'Pregnant Patients', value: declarations.filter(d => d.pregnant).length, color: '#BE185D', bg: '#FDF2F8' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 12, padding: '14px 18px', border: `1px solid ${s.color}22` }}>
            <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: '0 0 3px' }}>{s.value}</p>
            <p style={{ fontSize: 12, color: '#64748B', fontWeight: 500, margin: 0 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Table card */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E8EDF5', boxShadow: '0 2px 8px rgba(15,23,42,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardList size={16} color="#1B4FDB" />
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0F172A', margin: 0 }}>Patient Health Declarations</h3>
              <p style={{ fontSize: 12, color: '#94A3B8', margin: '2px 0 0' }}>Self-reported health status before consultation</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadDeclarations} style={{ width: 32, height: 32, borderRadius: 8, background: '#F8FAFC', border: '1px solid #E2E8F0', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Refresh">
              <RefreshCw size={14} color="#64748B" />
            </button>
            <button onClick={() => { setForm(emptyForm); setStep(0); setFormErr(''); setView('form'); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 9, border: 'none', background: '#1B4FDB', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              <Plus size={14} /> New Declaration
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13.5 }}>Loading…</div>
        ) : (
          <DeclarationsList declarations={declarations} onView={setViewRecord} />
        )}
      </div>
    </div>
  );
}