// src/pages/DRRM.jsx
import React, { useState, useEffect, useMemo } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import PageTabs from '../components/layout/common/PageTabs';
import { useDRRM } from '../hooks/useDRRM';
import { searchResidents } from '../services/residentsService';
import { useBarangayConfig } from '../hooks/useBarangayConfig';
import BarangayMap from '../components/map/BarangayMap';
import {
  AlertTriangle, AlertCircle, Users, Shield, MapPin, Plus, Edit,
  CheckCircle, Trash2, X, Save, Home, Loader, Bell, Phone,
  ClipboardList, ChevronRight, FileText, Map, Hammer,
  Wrench, LogIn, LogOut, Package, Search, Clock,
  ThumbsUp, Radio, Send, MessageSquare, Filter, Download,
  UserCheck, Zap, Info, CheckCheck
} from 'lucide-react';
import { db } from '../services/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';

const ALERT_LEVELS    = ['advisory','warning','critical'];
const CENTER_STATUSES = ['Standby','Active','Full','Closed'];
const DAMAGE_TYPES    = ['House / Structure','Road / Bridge','Farmland','Electrical','Water System','Others'];
const DAMAGE_SEV      = ['Minor','Moderate','Severe','Total Loss'];
const VULN_CATS       = ['Elderly (60+)','PWD','Infant / Child','Pregnant','Chronic Illness','Bedridden','Mentally Ill','Flood Zone Resident','Landslide Zone Resident','Coastal Resident'];
const RISK_LEVELS     = ['Low','Medium','High','Critical'];
const MOBILITY_AIDS   = ['None','Wheelchair','Crutches / Walker','Cane','Prosthetic Limb','Hearing Aid','Visual Aid / Guide','Other'];
const MED_EQUIP       = ['None','Oxygen Tank','Dialysis-Dependent','Insulin-Dependent','Feeding Tube','Ventilator','Other'];
// PUROKS from useBarangayConfig
const HOTLINES        = [
  {name:'PNP Emergency',number:'911',color:'#2563eb'},
  {name:'Bureau of Fire',number:'(032) 412-1234',color:'#dc2626'},
  {name:'NDRRMC Hotline',number:'8-1384',color:'#d97706'},
  {name:'Red Cross',number:'143',color:'#dc2626'},
  {name:'PDRRMO',number:'(032) 345-6789',color:'#059669'},
  {name:'PhilHealth',number:'1-800-100-7441',color:'#7c3aed'},
];
const TABS = [
  {id:'map',      label:'Emergency Map',        icon:Map},
  {id:'alerts',   label:'Alerts',               icon:Bell},
  {id:'receipt',  label:'Alert Receipt',        icon:ThumbsUp},
  {id:'dispatch', label:'Dispatch Log',         icon:Radio},
  {id:'centers',  label:'Evacuation Centers',   icon:Home},
  {id:'evacuees', label:'Evacuee Check-in',     icon:LogIn},
  {id:'relief',   label:'Relief Goods',         icon:Package},
  {id:'skills',   label:'Skills & Resources',   icon:Wrench},
  {id:'vuln',     label:'Vulnerable',           icon:Users},
  {id:'damage',   label:'Damage Assessment',    icon:ClipboardList},
  {id:'command',  label:'Incident Command',     icon:Shield},
  {id:'hotlines', label:'Emergency Hotlines',   icon:Phone},
  {id:'rehab',    label:'Rehabilitation',       icon:Hammer},
];

const SKILL_CATS  = ['Medical / Health','Search & Rescue','Construction / Repair','Transportation','Communication','Food Preparation','Security / Peacekeeping','Other'];
const RESOURCE_TYPES = ['Vehicle','Boat','Generator','Medical Kit','Chainsaw','Rope / Harness','Radio / Communication','Food Supply','Water Container','Other'];
const RELIEF_ITEMS = ['Rice (kg)','Canned Goods','Drinking Water (liters)','Medicines','Blankets','Clothing','Hygiene Kits','Ready-to-Eat Meals','Others'];

const levelSt  = (l) => ({advisory:{bg:'#eff6ff',color:'#1d4ed8',bar:'#3b82f6',border:'#bfdbfe'},warning:{bg:'#fffbeb',color:'#92400e',bar:'#f59e0b',border:'#fde68a'},critical:{bg:'#fef2f2',color:'#991b1b',bar:'#ef4444',border:'#fecaca'}}[l]||{bg:'#fffbeb',color:'#92400e',bar:'#f59e0b',border:'#fde68a'});
const statusSt = (s) => ({Active:{bg:'#d1fae5',color:'#065f46'},Standby:{bg:'#f1f5f9',color:'#475569'},Full:{bg:'#fee2e2',color:'#991b1b'},Closed:{bg:'#f3f4f6',color:'#6b7280'}}[s]||{bg:'#f1f5f9',color:'#475569'});
const sevClr   = (s) => ({Minor:'#3b82f6',Moderate:'#f59e0b',Severe:'#ef4444','Total Loss':'#7c3aed'}[s]||'#3b82f6');

const fmtTime = (ts) => {
  if (!ts) return '';
  try {
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    const m = Math.floor((Date.now()-d.getTime())/60000);
    if (m<1) return 'Just now';
    if (m<60) return m+'m ago';
    if (m<1440) return Math.floor(m/60)+'h ago';
    return d.toLocaleDateString('en-PH',{month:'short',day:'numeric'});
  } catch { return ''; }
};

const Bdg = ({label,bg,color}) => <span style={{fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:999,background:bg,color,textTransform:'uppercase',letterSpacing:'.04em'}}>{label}</span>;

const ModalCard = ({ title, subtitle, icon: Icon, headerColor = '#2563EB', headerGradient, children, onClose, maxWidth = 540 }) => {
  const grad = headerGradient || `linear-gradient(135deg, ${headerColor} 0%, ${headerColor}cc 100%)`;
  return (
    <>
      <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(15,23,42,0.45)', zIndex:1000, backdropFilter:'blur(6px)' }} />
      <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', zIndex:1001, width:'100%', maxWidth, maxHeight:'90vh', background:'#fff', borderRadius:22, boxShadow:'0 24px 64px rgba(15,23,42,0.20), 0 0 0 1.5px rgba(240,244,248,1)', display:'flex', flexDirection:'column', overflow:'hidden', animation:'slideInUp 0.22s cubic-bezier(0.34,1.15,0.64,1)' }}>
        {/* Gradient header */}
        <div style={{ background: grad, padding:'20px 24px 18px', flexShrink:0, position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', right:-20, top:-20, width:100, height:100, borderRadius:'50%', background:'rgba(255,255,255,0.07)', pointerEvents:'none' }} />
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', position:'relative' }}>
            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
              {Icon && (
                <div style={{ width:40, height:40, borderRadius:11, background:'rgba(255,255,255,0.18)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Icon size={20} color="#fff" />
                </div>
              )}
              <div>
                <h3 style={{ fontSize:16, fontWeight:800, margin:0, color:'#fff', letterSpacing:'-0.02em' }}>{title}</h3>
                {subtitle && <p style={{ fontSize:12, color:'rgba(255,255,255,0.72)', margin:'2px 0 0', fontWeight:400 }}>{subtitle}</p>}
              </div>
            </div>
            <button onClick={onClose} style={{ width:30, height:30, borderRadius:8, background:'rgba(255,255,255,0.15)', border:'none', cursor:'pointer', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', transition:'background 0.15s', flexShrink:0 }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.25)'}
              onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.15)'}>
              <X size={16} />
            </button>
          </div>
        </div>
        {/* Body */}
        <div style={{ overflowY:'auto', padding:'22px 24px', flex:1, display:'flex', flexDirection:'column', gap:16 }}>{children}</div>
      </div>
    </>
  );
};

const FG = ({label, required, hint, children}) => (
  <div className="form-group" style={{ marginBottom:0 }}>
    <label className="form-label">
      {label}{required && <span style={{color:'#EF4444', marginLeft:2}}>*</span>}
    </label>
    {children}
    {hint && <span style={{ fontSize:11.5, color:'#94A3B8', display:'block', marginTop:4 }}>{hint}</span>}
  </div>
);

const Empty = ({icon:Icon,title,desc,action}) => (
  <div style={{textAlign:'center',padding:'40px 20px'}}>
    <Icon size={40} style={{color:'#cbd5e1',margin:'0 auto 12px',display:'block'}}/>
    <h3 style={{fontSize:15,fontWeight:600,color:'#374151',margin:'0 0 6px'}}>{title}</h3>
    <p style={{fontSize:13,color:'#94a3b8',margin:'0 0 16px'}}>{desc}</p>
    {action}
  </div>
);


// ── Skills & Resources Catalog ───────────────────────────────────────────────
function SkillsTab({ PUROKS }) {
  const [records, setRecords] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [filterCat, setFilterCat] = React.useState('All');
  const empty = { residentName:'', purok:'', type:'skill', skillCategory:'Medical / Health', skillDesc:'', resourceType:'Vehicle', resourceDesc:'', contact:'' };
  const [form, setForm] = React.useState(empty);

  React.useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'drrm_skills_resources'), orderBy('createdAt','desc')));
      setRecords(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(_) {}
    setLoading(false);
  };

  const save = async () => {
    if (!form.residentName.trim()) { setErr('Resident name is required.'); return; }
    setSaving(true);
    try {
      await addDoc(collection(db, 'drrm_skills_resources'), { ...form, createdAt: serverTimestamp() });
      setShowModal(false); setForm(empty); setErr(''); load();
    } catch(e) { setErr(e.message); }
    setSaving(false);
  };

  const remove = async (r) => {
    if (!window.confirm(`Remove record for "${r.residentName}"?`)) return;
    await deleteDoc(doc(db, 'drrm_skills_resources', r.id));
    load();
  };

  const filtered = records.filter(r => {
    const matchSearch = !search || r.residentName.toLowerCase().includes(search.toLowerCase()) || (r.purok||'').toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === 'All' || r.type === filterCat.toLowerCase();
    return matchSearch && matchCat;
  });

  const skillCount    = records.filter(r => r.type === 'skill').length;
  const resourceCount = records.filter(r => r.type === 'resource').length;

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))', gap:12 }}>
        {[
          { label:'Total Entries',  value: records.length,  color:'#2563eb', bg:'#eff6ff' },
          { label:'Skilled Residents', value: skillCount,   color:'#7c3aed', bg:'#f5f3ff' },
          { label:'Resources Available', value: resourceCount, color:'#059669', bg:'#dcfce7' },
        ].map(s => (
          <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:'12px 14px' }}>
            <p style={{ margin:0, fontSize:11, color:s.color, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</p>
            <p style={{ margin:'4px 0 0', fontSize:22, fontWeight:700, color:s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="data-table-card">
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--color-border-primary)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, flexWrap:'wrap' }}>
          <h3 style={{ margin:0, fontSize:14, fontWeight:700 }}>Skills & Resources Catalog</h3>
          <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
            <div style={{ position:'relative' }}>
              <SearchBar value={search} onChange={e=>setSearch(e.target.value)} onClear={()=>setSearch('')} placeholder="Search residents…" style={{ minWidth:200 }} />
            </div>
            {['All','Skill','Resource'].map(c => (
              <button key={c} onClick={() => setFilterCat(c)} style={{ padding:'5px 12px', borderRadius:20, border:'1px solid '+(filterCat===c?'#3b82f6':'#e2e8f0'), background:filterCat===c?'#eff6ff':'#fff', color:filterCat===c?'#1d4ed8':'#64748b', fontSize:12, fontWeight:600, cursor:'pointer' }}>{c}</button>
            ))}
            <button className="btn btn-primary btn-sm" onClick={() => { setErr(''); setShowModal(true); }}><Plus size={14}/> Add Entry</button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><Loader className="empty-state-icon animate-spin"/></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Wrench className="empty-state-icon"/><h3 className="empty-state-title">No entries yet</h3><p className="empty-state-description">Catalog resident skills and community resources for emergency use</p></div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>Resident</th><th>Purok</th><th>Type</th><th>Details</th><th>Contact</th><th></th></tr></thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id}>
                    <td style={{ fontWeight:600 }}>{r.residentName}</td>
                    <td className="text-secondary">{r.purok || '—'}</td>
                    <td>
                      <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600, background: r.type==='skill'?'#f5f3ff':'#dcfce7', color: r.type==='skill'?'#7c3aed':'#065f46' }}>
                        {r.type === 'skill' ? '🧠 Skill' : '🔧 Resource'}
                      </span>
                    </td>
                    <td>
                      {r.type === 'skill' ? (
                        <div>
                          <p style={{ margin:0, fontSize:13, fontWeight:600 }}>{r.skillCategory}</p>
                          {r.skillDesc && <p style={{ margin:0, fontSize:11, color:'#94a3b8' }}>{r.skillDesc}</p>}
                        </div>
                      ) : (
                        <div>
                          <p style={{ margin:0, fontSize:13, fontWeight:600 }}>{r.resourceType}</p>
                          {r.resourceDesc && <p style={{ margin:0, fontSize:11, color:'#94a3b8' }}>{r.resourceDesc}</p>}
                        </div>
                      )}
                    </td>
                    <td className="text-secondary">{r.contact || '—'}</td>
                    <td><button className="btn-icon btn-icon-sm" style={{ color:'#ef4444' }} onClick={() => remove(r)}><Trash2 size={14}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ModalCard title="Add Skill or Resource" subtitle="Catalog a resident skill or community resource" icon={Wrench} headerGradient="linear-gradient(135deg,#5B21B6,#8B5CF6)" onClose={() => setShowModal(false)} maxWidth={500}>
          {err && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#dc2626' }}>{err}</div>}
          <FG label="Resident Name" required>
            <input className="form-input" value={form.residentName} onChange={e=>setForm(p=>({...p,residentName:e.target.value}))} placeholder="Full name"/>
          </FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <FG label="Purok">
              <select className="form-select" value={form.purok} onChange={e=>setForm(p=>({...p,purok:e.target.value}))}>
                <option value="">Select purok</option>
                {PUROKS.map(p => <option key={p}>{p}</option>)}
              </select>
            </FG>
            <FG label="Contact Number">
              <input className="form-input" value={form.contact} onChange={e=>setForm(p=>({...p,contact:e.target.value}))} placeholder="09XX XXX XXXX"/>
            </FG>
          </div>
          <div>
            <label className="form-label">Entry Type <span style={{ color:'#ef4444' }}>*</span></label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {[
                { val:'skill',    label:'🧠 Skill',    desc:'Personal expertise',   color:'#7c3aed', bg:'#f5f3ff', border:'#ddd6fe' },
                { val:'resource', label:'🔧 Resource', desc:'Physical asset/equipment', color:'#059669', bg:'#dcfce7', border:'#6ee7b7' },
              ].map(t => (
                <button key={t.val} type="button" onClick={() => setForm(p=>({...p,type:t.val}))}
                  style={{ padding:'10px', borderRadius:10, border:'2px solid '+(form.type===t.val?t.color:t.border), background:form.type===t.val?t.bg:'#fff', cursor:'pointer', textAlign:'left' }}>
                  <div style={{ fontSize:13, fontWeight:700, color:form.type===t.val?t.color:'#374151' }}>{t.label}</div>
                  <div style={{ fontSize:11, color:'#94a3b8' }}>{t.desc}</div>
                </button>
              ))}
            </div>
          </div>
          {form.type === 'skill' ? (
            <>
              <FG label="Skill Category">
                <select className="form-select" value={form.skillCategory} onChange={e=>setForm(p=>({...p,skillCategory:e.target.value}))}>
                  {SKILL_CATS.map(c => <option key={c}>{c}</option>)}
                </select>
              </FG>
              <FG label="Description / Certifications">
                <textarea className="form-input" rows={2} value={form.skillDesc} onChange={e=>setForm(p=>({...p,skillDesc:e.target.value}))} placeholder="e.g. Licensed nurse, 5 years experience" style={{ resize:'vertical' }}/>
              </FG>
            </>
          ) : (
            <>
              <FG label="Resource Type">
                <select className="form-select" value={form.resourceType} onChange={e=>setForm(p=>({...p,resourceType:e.target.value}))}>
                  {RESOURCE_TYPES.map(r => <option key={r}>{r}</option>)}
                </select>
              </FG>
              <FG label="Description / Condition">
                <textarea className="form-input" rows={2} value={form.resourceDesc} onChange={e=>setForm(p=>({...p,resourceDesc:e.target.value}))} placeholder="e.g. 4x4 pick-up truck, good condition" style={{ resize:'vertical' }}/>
              </FG>
            </>
          )}
          <div style={{ display:'flex', justifyContent:'flex-end', gap:10, paddingTop:4, borderTop:'1.5px solid #f0f4f8', marginTop:4 }}>
            <button className="btn btn-secondary btn-md" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-md" onClick={save} disabled={saving}
              style={{ background:'linear-gradient(135deg,#5B21B6,#8B5CF6)', color:'#fff', border:'none', display:'flex', alignItems:'center', gap:7, padding:'10px 20px', borderRadius:10, fontSize:14, fontWeight:600, cursor:'pointer' }}>
              {saving ? <><Loader size={14} className="animate-spin"/>Saving...</> : <><Save size={14}/>Save Entry</>}
            </button>
          </div>
        </ModalCard>
      )}
    </div>
  );
}

// ── Evacuee Check-in / Check-out ─────────────────────────────────────────────
function EvacueeTab({ PUROKS, centers }) {
  const [evacuees, setEvacuees]   = React.useState([]);
  const [loading,  setLoading]    = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);
  const [saving, setSaving]       = React.useState(false);
  const [err, setErr]             = React.useState('');
  const [search, setSearch]       = React.useState('');
  const [filterCenter, setFilterCenter] = React.useState('All');
  const [filterStatus, setFilterStatus] = React.useState('All');
  const empty = { residentName:'', purok:'', centerId:'', centerName:'', familyCount:1, contact:'', specialNeeds:'', checkInDate: new Date().toISOString().split('T')[0], checkInTime: new Date().toTimeString().slice(0,5) };
  const [form, setForm] = React.useState(empty);

  React.useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'drrm_evacuees'), orderBy('createdAt','desc')));
      setEvacuees(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(_) {}
    setLoading(false);
  };

  const checkIn = async () => {
    if (!form.residentName.trim() || !form.centerId) { setErr('Resident name and evacuation center are required.'); return; }
    setSaving(true);
    try {
      await addDoc(collection(db, 'drrm_evacuees'), { ...form, familyCount: Number(form.familyCount)||1, status:'Checked In', createdAt: serverTimestamp() });
      setShowModal(false); setForm(empty); setErr(''); load();
    } catch(e) { setErr(e.message); }
    setSaving(false);
  };

  const checkOut = async (e) => {
    if (!window.confirm(`Mark "${e.residentName}" as checked out?`)) return;
    const now = new Date();
    await updateDoc(doc(db, 'drrm_evacuees', e.id), {
      status: 'Checked Out',
      checkOutDate: now.toISOString().split('T')[0],
      checkOutTime: now.toTimeString().slice(0,5),
    });
    load();
  };

  const remove = async (e) => {
    if (!window.confirm('Delete this evacuee record?')) return;
    await deleteDoc(doc(db, 'drrm_evacuees', e.id));
    load();
  };

  const filtered = evacuees.filter(e => {
    const matchSearch = !search || e.residentName.toLowerCase().includes(search.toLowerCase()) || (e.purok||'').toLowerCase().includes(search.toLowerCase());
    const matchCenter = filterCenter === 'All' || e.centerName === filterCenter;
    const matchStatus = filterStatus === 'All' || e.status === filterStatus;
    return matchSearch && matchCenter && matchStatus;
  });

  const checkedIn  = evacuees.filter(e => e.status === 'Checked In');
  const checkedOut = evacuees.filter(e => e.status === 'Checked Out');
  const totalPersons = checkedIn.reduce((s,e) => s + (Number(e.familyCount)||1), 0);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))', gap:12 }}>
        {[
          { label:'Currently Inside', value: checkedIn.length,  color:'#059669', bg:'#dcfce7' },
          { label:'Total Persons',    value: totalPersons,      color:'#2563eb', bg:'#eff6ff' },
          { label:'Checked Out',      value: checkedOut.length, color:'#64748b', bg:'#f1f5f9' },
          { label:'Total Families',   value: evacuees.length,   color:'#d97706', bg:'#fffbeb' },
        ].map(s => (
          <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:'12px 14px' }}>
            <p style={{ margin:0, fontSize:11, color:s.color, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</p>
            <p style={{ margin:'4px 0 0', fontSize:22, fontWeight:700, color:s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="data-table-card">
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--color-border-primary)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, flexWrap:'wrap' }}>
          <h3 style={{ margin:0, fontSize:14, fontWeight:700 }}>Evacuee Registration</h3>
          <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
            <div style={{ position:'relative' }}>
              <SearchBar value={search} onChange={e=>setSearch(e.target.value)} onClear={()=>setSearch('')} placeholder="Search…" style={{ minWidth:200 }} />
            </div>
            <select value={filterCenter} onChange={e=>setFilterCenter(e.target.value)} style={{ height:32, borderRadius:8, border:'1px solid #e2e8f0', fontSize:13, padding:'0 8px', outline:'none' }}>
              <option value="All">All Centers</option>
              {centers.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            {['All','Checked In','Checked Out'].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)} style={{ padding:'5px 12px', borderRadius:20, border:'1px solid '+(filterStatus===s?'#3b82f6':'#e2e8f0'), background:filterStatus===s?'#eff6ff':'#fff', color:filterStatus===s?'#1d4ed8':'#64748b', fontSize:12, fontWeight:600, cursor:'pointer' }}>{s}</button>
            ))}
            <button className="btn btn-primary btn-sm" onClick={() => { setErr(''); setForm(empty); setShowModal(true); }}><LogIn size={14}/> Check-In</button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><Loader className="empty-state-icon animate-spin"/></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Users className="empty-state-icon"/><h3 className="empty-state-title">No evacuees registered</h3><p className="empty-state-description">Register evacuees upon arrival at shelter</p></div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>Resident</th><th>Purok</th><th>Center</th><th>Family Count</th><th>Check-In</th><th>Check-Out</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(e => (
                  <tr key={e.id}>
                    <td>
                      <div>
                        <p style={{ margin:0, fontWeight:600, fontSize:13 }}>{e.residentName}</p>
                        {e.specialNeeds && <p style={{ margin:0, fontSize:11, color:'#ef4444' }}>⚠ {e.specialNeeds}</p>}
                      </div>
                    </td>
                    <td className="text-secondary">{e.purok || '—'}</td>
                    <td style={{ fontSize:13 }}>{e.centerName || '—'}</td>
                    <td style={{ fontSize:13, fontWeight:600, textAlign:'center' }}>{e.familyCount || 1} person{(e.familyCount||1)>1?'s':''}</td>
                    <td style={{ fontSize:12, color:'#374151' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                        <Clock size={11} color="#94a3b8"/>
                        {e.checkInDate} {e.checkInTime}
                      </div>
                    </td>
                    <td style={{ fontSize:12, color:'#374151' }}>
                      {e.status === 'Checked Out' ? (
                        <div style={{ display:'flex', alignItems:'center', gap:4 }}>
                          <Clock size={11} color="#94a3b8"/>
                          {e.checkOutDate} {e.checkOutTime}
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600, background:e.status==='Checked In'?'#dcfce7':'#f1f5f9', color:e.status==='Checked In'?'#065f46':'#64748b' }}>
                        {e.status === 'Checked In' ? '✓ Inside' : '↩ Out'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        {e.status === 'Checked In' && (
                          <button className="btn btn-secondary btn-sm" onClick={() => checkOut(e)} title="Check Out" style={{ fontSize:12, gap:4 }}><LogOut size={13}/> Out</button>
                        )}
                        <button className="btn-icon btn-icon-sm" style={{ color:'#ef4444' }} onClick={() => remove(e)}><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ModalCard title="Evacuee Check-In" subtitle="Register evacuee upon arrival at shelter" icon={LogIn} headerGradient="linear-gradient(135deg,#065F46,#10B981)" onClose={() => setShowModal(false)} maxWidth={520}>
          {err && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#dc2626' }}>{err}</div>}
          <FG label="Resident / Family Head Name" required>
            <input className="form-input" value={form.residentName} onChange={e=>setForm(p=>({...p,residentName:e.target.value}))} placeholder="Full name of family head"/>
          </FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <FG label="Purok / Sitio">
              <select className="form-select" value={form.purok} onChange={e=>setForm(p=>({...p,purok:e.target.value}))}>
                <option value="">Select purok</option>
                {PUROKS.map(p => <option key={p}>{p}</option>)}
              </select>
            </FG>
            <FG label="Number of Persons" hint="Total family members including head">
              <input type="number" min="1" className="form-input" value={form.familyCount} onChange={e=>setForm(p=>({...p,familyCount:e.target.value}))} placeholder="1"/>
            </FG>
          </div>
          <FG label="Evacuation Center" required>
            <select className="form-select" value={form.centerId} onChange={e => {
              const c = centers.find(c => c.id === e.target.value);
              setForm(p => ({...p, centerId:e.target.value, centerName:c?c.name:''}));
            }}>
              <option value="">Select center</option>
              {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <FG label="Check-In Date">
              <input type="date" className="form-input" value={form.checkInDate} onChange={e=>setForm(p=>({...p,checkInDate:e.target.value}))}/>
            </FG>
            <FG label="Check-In Time">
              <input type="time" className="form-input" value={form.checkInTime} onChange={e=>setForm(p=>({...p,checkInTime:e.target.value}))}/>
            </FG>
          </div>
          <FG label="Contact Number">
            <input className="form-input" value={form.contact} onChange={e=>setForm(p=>({...p,contact:e.target.value}))} placeholder="09XX XXX XXXX"/>
          </FG>
          <FG label="Special Needs / Medical Conditions" hint="Leave blank if none">
            <input className="form-input" value={form.specialNeeds} onChange={e=>setForm(p=>({...p,specialNeeds:e.target.value}))} placeholder="e.g. Wheelchair, oxygen support, pregnant"/>
          </FG>
          <div style={{ display:'flex', justifyContent:'flex-end', gap:10, paddingTop:4, borderTop:'1.5px solid #f0f4f8', marginTop:4 }}>
            <button className="btn btn-secondary btn-md" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-md" onClick={checkIn} disabled={saving}
              style={{ background:'linear-gradient(135deg,#065F46,#10B981)', color:'#fff', border:'none', display:'flex', alignItems:'center', gap:7, padding:'10px 20px', borderRadius:10, fontSize:14, fontWeight:600, cursor:'pointer' }}>
              {saving ? <><Loader size={14} className="animate-spin"/>Saving...</> : <><LogIn size={14}/>Check In</>}
            </button>
          </div>
        </ModalCard>
      )}
    </div>
  );
}

// ── Relief Goods Distribution Tracking ───────────────────────────────────────
function ReliefTab({ centers }) {
  const [records,   setRecords]   = React.useState([]);
  const [loading,   setLoading]   = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);
  const [saving,    setSaving]    = React.useState(false);
  const [err,       setErr]       = React.useState('');
  const [filterCenter, setFilterCenter] = React.useState('All');
  const empty = { centerId:'', centerName:'', recipientName:'', item:'Rice (kg)', quantity:'', unit:'kg', remarks:'', date: new Date().toISOString().split('T')[0] };
  const [form, setForm] = React.useState(empty);

  React.useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'drrm_relief_distribution'), orderBy('createdAt','desc')));
      setRecords(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(_) {}
    setLoading(false);
  };

  const save = async () => {
    if (!form.centerId || !form.recipientName.trim() || !form.quantity) { setErr('Center, recipient name, and quantity are required.'); return; }
    setSaving(true);
    try {
      await addDoc(collection(db, 'drrm_relief_distribution'), { ...form, quantity: Number(form.quantity)||0, createdAt: serverTimestamp() });
      setShowModal(false); setForm(empty); setErr(''); load();
    } catch(e) { setErr(e.message); }
    setSaving(false);
  };

  const remove = async (r) => {
    if (!window.confirm('Delete this distribution record?')) return;
    await deleteDoc(doc(db, 'drrm_relief_distribution', r.id));
    load();
  };

  const filtered = filterCenter === 'All' ? records : records.filter(r => r.centerName === filterCenter);

  // Summary by item
  const itemSummary = records.reduce((acc, r) => {
    const key = r.item || 'Other';
    acc[key] = (acc[key] || 0) + (Number(r.quantity) || 0);
    return acc;
  }, {});

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      {/* Summary cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))', gap:12 }}>
        {[
          { label:'Total Distributions', value: records.length, color:'#2563eb', bg:'#eff6ff' },
          { label:'Centers Served',      value: new Set(records.map(r=>r.centerId)).size, color:'#059669', bg:'#dcfce7' },
          { label:'Today',               value: records.filter(r=>r.date===new Date().toISOString().split('T')[0]).length, color:'#d97706', bg:'#fffbeb' },
        ].map(s => (
          <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:'12px 14px' }}>
            <p style={{ margin:0, fontSize:11, color:s.color, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</p>
            <p style={{ margin:'4px 0 0', fontSize:22, fontWeight:700, color:s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Item summary breakdown */}
      {Object.keys(itemSummary).length > 0 && (
        <div style={{ background:'#fff', border:'1px solid #f1f5f9', borderRadius:14, padding:'16px 18px' }}>
          <h4 style={{ margin:'0 0 12px', fontSize:13, fontWeight:700, color:'#374151' }}>Total Relief Goods Distributed</h4>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {Object.entries(itemSummary).map(([item, qty]) => (
              <div key={item} style={{ background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:10, padding:'8px 14px', display:'flex', alignItems:'center', gap:8 }}>
                <Package size={13} color="#3b82f6"/>
                <span style={{ fontSize:13, fontWeight:600, color:'#374151' }}>{item}</span>
                <span style={{ fontSize:13, fontWeight:700, color:'#2563eb' }}>{qty.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="data-table-card">
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--color-border-primary)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, flexWrap:'wrap' }}>
          <h3 style={{ margin:0, fontSize:14, fontWeight:700 }}>Distribution Log</h3>
          <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
            <select value={filterCenter} onChange={e=>setFilterCenter(e.target.value)} style={{ height:32, borderRadius:8, border:'1px solid #e2e8f0', fontSize:13, padding:'0 8px', outline:'none' }}>
              <option value="All">All Centers</option>
              {centers.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => { setErr(''); setForm(empty); setShowModal(true); }}><Plus size={14}/> Log Distribution</button>
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><Loader className="empty-state-icon animate-spin"/></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Package className="empty-state-icon"/><h3 className="empty-state-title">No distribution records</h3><p className="empty-state-description">Log relief goods distribution inside shelters</p></div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>Date</th><th>Center</th><th>Recipient</th><th>Item</th><th>Quantity</th><th>Remarks</th><th></th></tr></thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id}>
                    <td style={{ fontSize:12, color:'#64748b' }}>{r.date || '—'}</td>
                    <td style={{ fontSize:13, fontWeight:500 }}>{r.centerName || '—'}</td>
                    <td style={{ fontWeight:600 }}>{r.recipientName}</td>
                    <td><span className="badge badge-gray">{r.item}</span></td>
                    <td style={{ fontWeight:700, color:'#2563eb' }}>{r.quantity} {r.unit || ''}</td>
                    <td className="text-secondary" style={{ maxWidth:160, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.remarks || '—'}</td>
                    <td><button className="btn-icon btn-icon-sm" style={{ color:'#ef4444' }} onClick={() => remove(r)}><Trash2 size={14}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ModalCard title="Log Relief Distribution" subtitle="Record goods distributed inside the shelter" icon={Package} headerGradient="linear-gradient(135deg,#0369A1,#0EA5E9)" onClose={() => setShowModal(false)} maxWidth={500}>
          {err && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#dc2626' }}>{err}</div>}
          <FG label="Evacuation Center" required>
            <select className="form-select" value={form.centerId} onChange={e => {
              const c = centers.find(c => c.id === e.target.value);
              setForm(p => ({...p, centerId:e.target.value, centerName:c?c.name:''}));
            }}>
              <option value="">Select center</option>
              {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FG>
          <FG label="Recipient Name" required hint="Family head or evacuee name">
            <input className="form-input" value={form.recipientName} onChange={e=>setForm(p=>({...p,recipientName:e.target.value}))} placeholder="e.g. Juan dela Cruz"/>
          </FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
            <FG label="Relief Item" required>
              <select className="form-select" value={form.item} onChange={e=>setForm(p=>({...p,item:e.target.value}))}>
                {RELIEF_ITEMS.map(i => <option key={i}>{i}</option>)}
              </select>
            </FG>
            <FG label="Quantity" required>
              <input type="number" min="1" className="form-input" value={form.quantity} onChange={e=>setForm(p=>({...p,quantity:e.target.value}))} placeholder="0"/>
            </FG>
            <FG label="Unit">
              <input className="form-input" value={form.unit} onChange={e=>setForm(p=>({...p,unit:e.target.value}))} placeholder="kg, pcs, packs"/>
            </FG>
          </div>
          <FG label="Date">
            <input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))}/>
          </FG>
          <FG label="Remarks" hint="Optional notes about the distribution">
            <input className="form-input" value={form.remarks} onChange={e=>setForm(p=>({...p,remarks:e.target.value}))} placeholder="e.g. 1st release, family of 5"/>
          </FG>
          <div style={{ display:'flex', justifyContent:'flex-end', gap:10, paddingTop:4, borderTop:'1.5px solid #f0f4f8', marginTop:4 }}>
            <button className="btn btn-secondary btn-md" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-md" onClick={save} disabled={saving}
              style={{ background:'linear-gradient(135deg,#0369A1,#0EA5E9)', color:'#fff', border:'none', display:'flex', alignItems:'center', gap:7, padding:'10px 20px', borderRadius:10, fontSize:14, fontWeight:600, cursor:'pointer' }}>
              {saving ? <><Loader size={14} className="animate-spin"/>Saving...</> : <><Save size={14}/>Log Distribution</>}
            </button>
          </div>
        </ModalCard>
      )}
    </div>
  );
}

// ── Rehabilitation & Recovery Tracking Component ─────────────────────────────
function RehabTab() {
  const [projects, setProjects] = React.useState([]);
  const [loading,  setLoading]  = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);
  const [editing,  setEditing]  = React.useState(null);
  const [saving,   setSaving]   = React.useState(false);
  const [err,      setErr]      = React.useState('');
  const empty = { title:'', category:'Infrastructure', purok:'', description:'', fundSource:'', estimatedCost:'', startDate:'', targetDate:'', status:'Planned', contractor:'', progress:0, notes:'' };
  const [form, setForm] = React.useState(empty);

  React.useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'rehab_projects'), orderBy('createdAt','desc')));
      setProjects(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(_) {}
    setLoading(false);
  };

  const openAdd = () => { setEditing(null); setForm(empty); setErr(''); setShowModal(true); };
  const openEdit = (p) => { setEditing(p); setForm({ ...p }); setErr(''); setShowModal(true); };

  const save = async () => {
    if (!form.title.trim()) { setErr('Project title is required.'); return; }
    setSaving(true);
    try {
      const data = { ...form, progress: Number(form.progress) || 0, estimatedCost: Number(form.estimatedCost) || 0 };
      if (editing) {
        await updateDoc(doc(db, 'rehab_projects', editing.id), { ...data, updatedAt: serverTimestamp() });
      } else {
        await addDoc(collection(db, 'rehab_projects'), { ...data, createdAt: serverTimestamp() });
      }
      setShowModal(false); load();
    } catch(e) { setErr(e.message); }
    setSaving(false);
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    await deleteDoc(doc(db, 'rehab_projects', p.id));
    load();
  };

  const statusColor = (s) => {
    if (s==='Completed')   return { bg:'#dcfce7', color:'#166534' };
    if (s==='In Progress') return { bg:'#dbeafe', color:'#1e40af' };
    if (s==='On Hold')     return { bg:'#fee2e2', color:'#991b1b' };
    return { bg:'#fef9c3', color:'#854d0e' };
  };

  const fmt = (n) => n ? '₱' + Number(n).toLocaleString() : '—';

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* Summary cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))', gap:12 }}>
        {[
          { label:'Total Projects',  value: projects.length,                                    color:'#2563eb', bg:'#eff6ff' },
          { label:'In Progress',     value: projects.filter(p=>p.status==='In Progress').length, color:'#7c3aed', bg:'#f5f3ff' },
          { label:'Completed',       value: projects.filter(p=>p.status==='Completed').length,   color:'#059669', bg:'#dcfce7' },
          { label:'Planned',         value: projects.filter(p=>p.status==='Planned').length,     color:'#d97706', bg:'#fef9c3' },
          { label:'On Hold',         value: projects.filter(p=>p.status==='On Hold').length,     color:'#dc2626', bg:'#fee2e2' },
        ].map(s => (
          <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:'12px 14px' }}>
            <p style={{ margin:0, fontSize:11, color:s.color, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</p>
            <p style={{ margin:'4px 0 0', fontSize:22, fontWeight:700, color:s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="data-table-card">
        <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--color-border-primary)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h3 style={{ margin:0, fontSize:14, fontWeight:700 }}>Recovery & Rehabilitation Projects</h3>
          <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14}/> Add Project</button>
        </div>

        {loading ? (
          <div className="empty-state"><Loader className="empty-state-icon animate-spin"/><h3 className="empty-state-title">Loading...</h3></div>
        ) : projects.length === 0 ? (
          <div className="empty-state"><Hammer className="empty-state-icon"/><h3 className="empty-state-title">No rehabilitation projects yet</h3><p className="empty-state-description">Add projects to track post-disaster recovery</p></div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr><th>Project</th><th>Category</th><th>Purok/Area</th><th>Status</th><th>Progress</th><th>Est. Cost</th><th>Target Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {projects.map(p => {
                  const sc = statusColor(p.status);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div>
                          <p style={{ margin:0, fontWeight:600, fontSize:13 }}>{p.title}</p>
                          {p.contractor && <p style={{ margin:0, fontSize:11, color:'#94a3b8' }}>Contractor: {p.contractor}</p>}
                        </div>
                      </td>
                      <td><span className="badge badge-gray">{p.category}</span></td>
                      <td style={{ fontSize:13 }}>{p.purok || '—'}</td>
                      <td><span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600, background:sc.bg, color:sc.color }}>{p.status}</span></td>
                      <td>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ flex:1, height:6, background:'#e2e8f0', borderRadius:99, overflow:'hidden' }}>
                            <div style={{ height:'100%', width:`${p.progress||0}%`, background: p.progress>=100 ? '#10b981' : '#3b82f6', borderRadius:99, transition:'width .3s' }} />
                          </div>
                          <span style={{ fontSize:12, fontWeight:600, color:'#64748b', flexShrink:0 }}>{p.progress||0}%</span>
                        </div>
                      </td>
                      <td style={{ fontSize:13, fontWeight:600 }}>{fmt(p.estimatedCost)}</td>
                      <td style={{ fontSize:13 }}>{p.targetDate ? new Date(p.targetDate).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}) : '—'}</td>
                      <td>
                        <div className="d-flex align-center gap-2">
                          <button className="btn-icon btn-icon-sm" onClick={() => openEdit(p)} title="Edit"><Edit size={15}/></button>
                          <button className="btn-icon btn-icon-sm" onClick={() => remove(p)} title="Delete" style={{ color:'#ef4444' }}><Trash2 size={15}/></button>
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

      {/* Modal */}
      {showModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'var(--color-background-primary)', borderRadius:16, width:'100%', maxWidth:520, maxHeight:'90vh', overflowY:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ background:'linear-gradient(135deg,#0f766e,#14b8a6)', borderRadius:'16px 16px 0 0', padding:'18px 22px', display:'flex', alignItems:'center', gap:12 }}>
              <Hammer size={20} color="#fff"/>
              <div style={{ flex:1 }}>
                <p style={{ margin:0, fontWeight:700, fontSize:14, color:'#fff' }}>{editing ? 'Edit' : 'Add'} Rehabilitation Project</p>
              </div>
              <button onClick={() => setShowModal(false)} style={{ background:'rgba(255,255,255,0.15)', border:'none', borderRadius:8, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}><X size={16}/></button>
            </div>
            <div style={{ padding:22, display:'flex', flexDirection:'column', gap:14 }}>
              {err && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#dc2626' }}>{err}</div>}
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Project Title <span style={{ color:'#ef4444' }}>*</span></label>
                <input className="form-input" value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="e.g. Road repair - Purok 3" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))}>
                    {['Infrastructure','Housing','Livelihood','Health','Education','Environment','Other'].map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))}>
                    {['Planned','In Progress','On Hold','Completed'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Purok / Area</label>
                  <input className="form-input" value={form.purok} onChange={e=>setForm(p=>({...p,purok:e.target.value}))} placeholder="e.g. Purok 3" />
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Fund Source</label>
                  <input className="form-input" value={form.fundSource} onChange={e=>setForm(p=>({...p,fundSource:e.target.value}))} placeholder="e.g. NDRRMC, PDRRMO" />
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Estimated Cost (₱)</label>
                  <input type="number" className="form-input" value={form.estimatedCost} onChange={e=>setForm(p=>({...p,estimatedCost:e.target.value}))} placeholder="0" />
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Progress (%)</label>
                  <input type="number" min="0" max="100" className="form-input" value={form.progress} onChange={e=>setForm(p=>({...p,progress:e.target.value}))} placeholder="0" />
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={form.startDate} onChange={e=>setForm(p=>({...p,startDate:e.target.value}))} />
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Target Completion</label>
                  <input type="date" className="form-input" value={form.targetDate} onChange={e=>setForm(p=>({...p,targetDate:e.target.value}))} />
                </div>
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Contractor / Implementor</label>
                <input className="form-input" value={form.contractor} onChange={e=>setForm(p=>({...p,contractor:e.target.value}))} placeholder="Name of contractor or agency" />
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Description / Notes</label>
                <textarea className="form-input" rows={2} value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} placeholder="Details about the project..." style={{ resize:'vertical' }} />
              </div>
            </div>
            <div style={{ padding:'0 22px 20px', display:'flex', justifyContent:'flex-end', gap:10 }}>
              <button className="btn btn-secondary btn-md" onClick={()=>setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary btn-md" onClick={save} disabled={saving} style={{ background:'linear-gradient(135deg,#0f766e,#14b8a6)', border:'none' }}>
                {saving ? <><Loader size={15} className="animate-spin"/>Saving...</> : <><Save size={15}/> Save</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════
// ALERT RECEIPT CONFIRMATION TAB (Resident Side)
// ══════════════════════════════════════════════════════
const RECEIPT_COL = 'drrm_alert_receipts';
const PUROKS_DEFAULT = ['Purok 1','Purok 2','Purok 3','Purok 4','Purok 5','Purok 6','Purok 7'];

function AlertReceiptTab({ alerts, PUROKS }) {
  const [receipts, setReceipts]         = React.useState([]);
  const [loading, setLoading]           = React.useState(true);
  const [submitting, setSubmitting]     = React.useState(false);
  const [filterAlert, setFilterAlert]   = React.useState('all');
  const [filterPurok, setFilterPurok]   = React.useState('All');
  const [search, setSearch]             = React.useState('');
  const [showForm, setShowForm]         = React.useState(false);
  const [form, setForm]                 = React.useState({ residentName: '', purok: PUROKS[0] || 'Purok 1', alertId: '', contactNumber: '', notes: '' });
  const [formErr, setFormErr]           = React.useState('');
  const [successMsg, setSuccessMsg]     = React.useState('');

  const activeAlerts = alerts.filter(a => a && a.status === 'Active');

  const loadReceipts = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, RECEIPT_COL), orderBy('systemInfo.createdAt', 'desc')));
      setReceipts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {}
    setLoading(false);
  };

  React.useEffect(() => { loadReceipts(); }, []);

  const submit = async () => {
    if (!form.residentName.trim()) { setFormErr('Full name is required.'); return; }
    if (!form.alertId) { setFormErr('Please select the alert you received.'); return; }
    setSubmitting(true); setFormErr('');
    try {
      const selectedAlert = alerts.find(a => a.id === form.alertId);
      await addDoc(collection(db, RECEIPT_COL), {
        residentName:  form.residentName.trim(),
        purok:         form.purok,
        alertId:       form.alertId,
        alertTitle:    selectedAlert?.title || '',
        alertLevel:    selectedAlert?.level || '',
        contactNumber: form.contactNumber.trim(),
        notes:         form.notes.trim(),
        confirmedAt:   serverTimestamp(),
        systemInfo:    { createdAt: serverTimestamp() },
      });
      setSuccessMsg('✅ Thank you! Your receipt has been recorded.');
      setForm({ residentName: '', purok: PUROKS[0] || 'Purok 1', alertId: '', contactNumber: '', notes: '' });
      setShowForm(false);
      setTimeout(() => setSuccessMsg(''), 4000);
      loadReceipts();
    } catch (e) { setFormErr(e.message); }
    setSubmitting(false);
  };

  const deleteReceipt = async (id) => {
    await deleteDoc(doc(db, RECEIPT_COL, id));
    setReceipts(p => p.filter(r => r.id !== id));
  };

  const filtered = receipts.filter(r => {
    const matchAlert = filterAlert === 'all' || r.alertId === filterAlert;
    const matchPurok = filterPurok === 'All' || r.purok === filterPurok;
    const matchSearch = !search || r.residentName?.toLowerCase().includes(search.toLowerCase()) || r.contactNumber?.includes(search);
    return matchAlert && matchPurok && matchSearch;
  });

  const byPurok = PUROKS.reduce((acc, p) => {
    acc[p] = receipts.filter(r => r.purok === p).length;
    return acc;
  }, {});

  const levelSt = (l) => ({ advisory: { bg: '#eff6ff', color: '#1d4ed8' }, warning: { bg: '#fffbeb', color: '#92400e' }, critical: { bg: '#fef2f2', color: '#991b1b' } }[l] || { bg: '#f1f5f9', color: '#475569' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Header banner */}
      <div style={{ background: 'linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%)', borderRadius: 16, padding: '20px 24px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 4px' }}>Alert Receipt Confirmation</h3>
          <p style={{ fontSize: 13, opacity: 0.85, margin: 0 }}>Residents confirm they received and understood the emergency alert.</p>
        </div>
        <button
          onClick={() => { setFormErr(''); setShowForm(true); setForm(f => ({ ...f, alertId: activeAlerts[0]?.id || '' })); }}
          style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 10, background: 'rgba(255,255,255,0.18)', border: '1.5px solid rgba(255,255,255,0.35)', color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}
        >
          <ThumbsUp size={15} /> Confirm Receipt
        </button>
      </div>

      {successMsg && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: '#dcfce7', border: '1.5px solid #86efac', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#166534' }}>
          <CheckCheck size={16} />{successMsg}
        </div>
      )}

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 10 }}>
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e8edf5', padding: '14px 16px', textAlign: 'center' }}>
          <p style={{ fontSize: 26, fontWeight: 800, color: '#1d4ed8', margin: 0 }}>{receipts.length}</p>
          <p style={{ fontSize: 12, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>Total Confirmations</p>
        </div>
        {PUROKS.slice(0, 6).map(p => (
          <div key={p} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e8edf5', padding: '14px 16px', textAlign: 'center' }}>
            <p style={{ fontSize: 22, fontWeight: 800, color: byPurok[p] > 0 ? '#059669' : '#cbd5e1', margin: 0 }}>{byPurok[p] || 0}</p>
            <p style={{ fontSize: 11.5, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>{p}</p>
          </div>
        ))}
      </div>

      {/* Active alerts needing confirmation */}
      {activeAlerts.length > 0 && (
        <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: 14, padding: '14px 18px' }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '.05em', margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Bell size={13} /> Active Alerts Awaiting Confirmation
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeAlerts.map(a => {
              const count = receipts.filter(r => r.alertId === a.id).length;
              const ls = levelSt(a.level);
              return (
                <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', borderRadius: 10, padding: '10px 14px', border: '1px solid #fef3c7' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: ls.bg, color: ls.color, textTransform: 'uppercase' }}>{a.level}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a', flex: 1 }}>{a.title}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#059669', background: '#dcfce7', padding: '2px 10px', borderRadius: 999 }}>{count} confirmed</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or contact…" style={{ width: '100%', padding: '8px 12px 8px 33px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
        </div>
        <select value={filterAlert} onChange={e => setFilterAlert(e.target.value)} style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
          <option value="all">All Alerts</option>
          {alerts.map(a => a && <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
        <select value={filterPurok} onChange={e => setFilterPurok(e.target.value)} style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
          <option>All</option>
          {PUROKS.map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Receipts list */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8edf5', overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h4 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Confirmation Log</h4>
          <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>{filtered.length} records</span>
        </div>
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}><Loader size={24} className="animate-spin" style={{ display: 'block', margin: '0 auto 8px', color: '#3b82f6' }} />Loading…</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <ThumbsUp size={36} style={{ margin: '0 auto 12px', display: 'block', color: '#cbd5e1' }} />
            <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No confirmations yet</p>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Residents will appear here once they confirm receipt of an alert.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  {['Resident Name', 'Purok', 'Alert', 'Contact', 'Confirmed At', 'Notes', ''].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#64748b', letterSpacing: '.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const ls = levelSt(r.alertLevel);
                  const ts = r.confirmedAt?.toDate ? r.confirmedAt.toDate() : r.systemInfo?.createdAt?.toDate ? r.systemInfo.createdAt.toDate() : null;
                  return (
                    <tr key={r.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '11px 16px', fontWeight: 600, color: '#0f172a' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <UserCheck size={14} color="#2563eb" />
                          </div>
                          {r.residentName}
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px', color: '#64748b' }}>{r.purok}</td>
                      <td style={{ padding: '11px 16px' }}>
                        <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 999, background: ls.bg, color: ls.color, textTransform: 'uppercase' }}>{r.alertLevel}</span>
                        <p style={{ fontSize: 12, color: '#374151', margin: '3px 0 0' }}>{r.alertTitle}</p>
                      </td>
                      <td style={{ padding: '11px 16px', color: '#64748b' }}>{r.contactNumber || '—'}</td>
                      <td style={{ padding: '11px 16px', color: '#64748b', fontSize: 12.5 }}>
                        {ts ? ts.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td style={{ padding: '11px 16px', color: '#64748b', maxWidth: 180, fontSize: 12.5 }}>{r.notes || '—'}</td>
                      <td style={{ padding: '11px 16px' }}>
                        <button onClick={() => window.confirm('Delete this record?') && deleteReceipt(r.id)} style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #fee2e2', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Resident Confirmation Form Modal */}
      {showForm && (
        <>
          <div onClick={() => setShowForm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, backdropFilter: 'blur(6px)' }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 1001, width: '100%', maxWidth: 480, maxHeight: '90vh', background: '#fff', borderRadius: 20, boxShadow: '0 24px 64px rgba(15,23,42,0.20)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg,#1d4ed8,#2563eb)', padding: '18px 22px', color: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <ThumbsUp size={20} />
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Confirm Alert Receipt</h3>
                <button onClick={() => setShowForm(false)} style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><X size={15} /></button>
              </div>
              <p style={{ fontSize: 12.5, opacity: 0.85, margin: 0 }}>I confirm that I have received and understood this emergency alert.</p>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formErr && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: 10, fontSize: 13, color: '#dc2626', fontWeight: 500 }}>
                  <AlertCircle size={14} />{formErr}
                </div>
              )}
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Full Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input value={form.residentName} onChange={e => setForm(p => ({ ...p, residentName: e.target.value }))} placeholder="Your full name" style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Purok / Sitio <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={form.purok} onChange={e => setForm(p => ({ ...p, purok: e.target.value }))} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
                    {PUROKS.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Contact Number</label>
                  <input value={form.contactNumber} onChange={e => setForm(p => ({ ...p, contactNumber: e.target.value }))} placeholder="09xx-xxx-xxxx" style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Alert Received <span style={{ color: '#ef4444' }}>*</span></label>
                {activeAlerts.length === 0 ? (
                  <div style={{ padding: '10px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, fontSize: 13, color: '#64748b' }}>No active alerts at this time.</div>
                ) : (
                  <select value={form.alertId} onChange={e => setForm(p => ({ ...p, alertId: e.target.value }))} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
                    <option value="">Select alert…</option>
                    {activeAlerts.map(a => <option key={a.id} value={a.id}>[{a.level?.toUpperCase()}] {a.title}</option>)}
                  </select>
                )}
              </div>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Remarks / Situation Update <span style={{ fontSize: 11, fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
                <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} placeholder="e.g. Water level rising near our area. We are evacuating." rows={3} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowForm(false)} style={{ padding: '9px 18px', borderRadius: 9, border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#475569', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button onClick={submit} disabled={submitting} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 20px', borderRadius: 9, border: 'none', background: 'linear-gradient(135deg,#1d4ed8,#2563eb)', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: submitting ? 0.7 : 1 }}>
                {submitting ? <><Loader size={14} className="animate-spin" />Submitting…</> : <><ThumbsUp size={14} /> Confirm Receipt</>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════
// COMMUNICATION / DISPATCH LOG TAB
// ══════════════════════════════════════════════════════
const DISPATCH_COL    = 'drrm_dispatch_log';
const DISPATCH_TYPES  = ['Radio Call','Phone Call','SMS Blast','In-Person','Dispatch Order','Situation Report','Coordination','Other'];
const DISPATCH_STATUS = ['Sent','Acknowledged','Pending','Failed'];
const DISPATCH_PRIORITY = ['Routine','Urgent','Emergency'];

function DispatchLogTab({ PUROKS }) {
  const [logs, setLogs]             = React.useState([]);
  const [loading, setLoading]       = React.useState(true);
  const [saving, setSaving]         = React.useState(false);
  const [showForm, setShowForm]     = React.useState(false);
  const [formErr, setFormErr]       = React.useState('');
  const [search, setSearch]         = React.useState('');
  const [filterType, setFilterType] = React.useState('All');
  const [filterPri, setFilterPri]   = React.useState('All');

  const EMPTY_LOG = { type: 'Radio Call', from: '', to: '', message: '', location: '', priority: 'Routine', status: 'Sent', actionTaken: '' };
  const [form, setForm] = React.useState(EMPTY_LOG);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, DISPATCH_COL), orderBy('systemInfo.createdAt', 'desc')));
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {}
    setLoading(false);
  };

  React.useEffect(() => { loadLogs(); }, []);

  const save = async () => {
    if (!form.from.trim() || !form.message.trim()) { setFormErr('Sender/origin and message are required.'); return; }
    setSaving(true); setFormErr('');
    try {
      await addDoc(collection(db, DISPATCH_COL), {
        ...form,
        systemInfo: { createdAt: serverTimestamp() },
      });
      setForm(EMPTY_LOG);
      setShowForm(false);
      loadLogs();
    } catch (e) { setFormErr(e.message); }
    setSaving(false);
  };

  const updateStatus = async (id, status) => {
    await updateDoc(doc(db, DISPATCH_COL, id), { status, 'systemInfo.updatedAt': serverTimestamp() });
    setLogs(p => p.map(l => l.id === id ? { ...l, status } : l));
  };

  const deleteLog = async (id) => {
    await deleteDoc(doc(db, DISPATCH_COL, id));
    setLogs(p => p.filter(l => l.id !== id));
  };

  const filtered = logs.filter(l => {
    const matchType = filterType === 'All' || l.type === filterType;
    const matchPri  = filterPri  === 'All' || l.priority === filterPri;
    const matchSearch = !search || l.from?.toLowerCase().includes(search.toLowerCase()) || l.to?.toLowerCase().includes(search.toLowerCase()) || l.message?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchPri && matchSearch;
  });

  const priColor = { Routine: { bg: '#f1f5f9', color: '#475569' }, Urgent: { bg: '#fffbeb', color: '#92400e' }, Emergency: { bg: '#fef2f2', color: '#991b1b' } };
  const stColor  = { Sent: { bg: '#eff6ff', color: '#1d4ed8' }, Acknowledged: { bg: '#dcfce7', color: '#166534' }, Pending: { bg: '#fffbeb', color: '#92400e' }, Failed: { bg: '#fee2e2', color: '#991b1b' } };
  const typeIcon = { 'Radio Call': Radio, 'Phone Call': Phone, 'SMS Blast': MessageSquare, 'In-Person': Users, 'Dispatch Order': Send, 'Situation Report': FileText, 'Coordination': Zap, 'Other': Info };

  const totalToday = logs.filter(l => {
    const d = l.systemInfo?.createdAt?.toDate ? l.systemInfo.createdAt.toDate() : null;
    return d && d.toDateString() === new Date().toDateString();
  }).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)', borderRadius: 16, padding: '20px 24px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 9 }}>
            <Radio size={19} /> Communication & Dispatch Log
          </h3>
          <p style={{ fontSize: 13, opacity: 0.8, margin: 0 }}>Official record of all dispatches, calls, and coordination during emergency operations.</p>
        </div>
        <button onClick={() => { setFormErr(''); setShowForm(true); }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 10, background: 'rgba(255,255,255,0.15)', border: '1.5px solid rgba(255,255,255,0.3)', color: '#fff', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit' }}>
          <Plus size={15} /> Log Entry
        </button>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 }}>
        {[
          { label: 'Total Logs', val: logs.length, color: '#1d4ed8', bg: '#eff6ff' },
          { label: 'Today', val: totalToday, color: '#0f766e', bg: '#f0fdfa' },
          { label: 'Emergency', val: logs.filter(l => l.priority === 'Emergency').length, color: '#991b1b', bg: '#fef2f2' },
          { label: 'Pending', val: logs.filter(l => l.status === 'Pending').length, color: '#92400e', bg: '#fffbeb' },
          { label: 'Acknowledged', val: logs.filter(l => l.status === 'Acknowledged').length, color: '#166534', bg: '#dcfce7' },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 12, border: `1px solid ${s.color}22`, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <p style={{ fontSize: 24, fontWeight: 800, color: s.color, margin: 0 }}>{s.val}</p>
            <p style={{ fontSize: 12, color: '#64748b', margin: 0, fontWeight: 500 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search logs…" style={{ width: '100%', padding: '8px 12px 8px 33px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
          <option>All</option>
          {DISPATCH_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <select value={filterPri} onChange={e => setFilterPri(e.target.value)} style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
          <option>All</option>
          {DISPATCH_PRIORITY.map(p => <option key={p}>{p}</option>)}
        </select>
      </div>

      {/* Logs list */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
          <Loader size={24} className="animate-spin" style={{ display: 'block', margin: '0 auto 8px', color: '#3b82f6' }} />Loading…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e8edf5', padding: '56px 24px', textAlign: 'center' }}>
          <Radio size={36} style={{ margin: '0 auto 12px', display: 'block', color: '#cbd5e1' }} />
          <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No dispatch logs yet</p>
          <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 16px' }}>Log all radio calls, phone dispatches, and coordination entries here.</p>
          <button onClick={() => setShowForm(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 18px', borderRadius: 9, border: 'none', background: '#0f172a', color: '#fff', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            <Plus size={14} /> Log First Entry
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(log => {
            const TIcon = typeIcon[log.type] || Radio;
            const pc = priColor[log.priority] || priColor.Routine;
            const sc = stColor[log.status]   || stColor.Sent;
            const ts = log.systemInfo?.createdAt?.toDate ? log.systemInfo.createdAt.toDate() : null;
            return (
              <div key={log.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #e8edf5', padding: '16px 20px', borderLeft: `4px solid ${log.priority === 'Emergency' ? '#ef4444' : log.priority === 'Urgent' ? '#f59e0b' : '#3b82f6'}`, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <TIcon size={17} color="#475569" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: '#f1f5f9', color: '#475569' }}>{log.type}</span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: pc.bg, color: pc.color, textTransform: 'uppercase' }}>{log.priority}</span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: sc.bg, color: sc.color }}>{log.status}</span>
                      <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 'auto' }}>{ts ? ts.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: 12.5, color: '#64748b', marginBottom: 8, flexWrap: 'wrap' }}>
                      <span><strong style={{ color: '#374151' }}>From:</strong> {log.from}</span>
                      {log.to && <span><strong style={{ color: '#374151' }}>To:</strong> {log.to}</span>}
                      {log.location && <span><MapPin size={11} style={{ verticalAlign: 'middle' }} /> {log.location}</span>}
                    </div>
                    <p style={{ fontSize: 13.5, color: '#0f172a', margin: '0 0 6px', lineHeight: 1.6 }}>{log.message}</p>
                    {log.actionTaken && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, padding: '8px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, fontSize: 12.5, color: '#166534' }}>
                        <CheckCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                        <span><strong>Action:</strong> {log.actionTaken}</span>
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {log.status !== 'Acknowledged' && (
                      <button onClick={() => updateStatus(log.id, 'Acknowledged')} title="Mark Acknowledged" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                        <CheckCheck size={12} /> ACK
                      </button>
                    )}
                    <button onClick={() => window.confirm('Delete this log entry?') && deleteLog(log.id)} style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #fee2e2', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Log Entry Form Modal */}
      {showForm && (
        <>
          <div onClick={() => setShowForm(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 1000, backdropFilter: 'blur(6px)' }} />
          <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 1001, width: '100%', maxWidth: 560, maxHeight: '92vh', background: '#fff', borderRadius: 20, boxShadow: '0 24px 64px rgba(15,23,42,0.20)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e3a5f)', padding: '18px 22px', color: '#fff', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Radio size={18} />
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>New Dispatch / Communication Log</h3>
                <button onClick={() => setShowForm(false)} style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><X size={15} /></button>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {formErr && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: 10, fontSize: 13, color: '#dc2626', fontWeight: 500 }}>
                  <AlertCircle size={14} />{formErr}
                </div>
              )}

              {/* Type & Priority */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Communication Type <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
                    {DISPATCH_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Priority Level</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {DISPATCH_PRIORITY.map(p => {
                      const active = form.priority === p;
                      const c = p === 'Emergency' ? '#991b1b' : p === 'Urgent' ? '#92400e' : '#1d4ed8';
                      return (
                        <button key={p} type="button" onClick={() => setForm(f => ({ ...f, priority: p }))} style={{ flex: 1, padding: '7px 4px', borderRadius: 8, border: `2px solid ${active ? c : '#e2e8f0'}`, background: active ? `${c}15` : '#fff', color: active ? c : '#64748b', fontSize: 12, fontWeight: active ? 700 : 500, cursor: 'pointer', fontFamily: 'inherit', transition: 'all .12s' }}>{p}</button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* From / To */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>From / Sender <span style={{ color: '#ef4444' }}>*</span></label>
                  <input value={form.from} onChange={e => setForm(p => ({ ...p, from: e.target.value }))} placeholder="e.g. Brgy Captain / Purok 3 Leader" style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>To / Recipient</label>
                  <input value={form.to} onChange={e => setForm(p => ({ ...p, to: e.target.value }))} placeholder="e.g. PDRRMO / All Purok Leaders" style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                </div>
              </div>

              {/* Location & Status */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Location / Area</label>
                  <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="e.g. Purok 4 / Barangay Hall" style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Status</label>
                  <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', cursor: 'pointer', outline: 'none', background: '#fff' }}>
                    {DISPATCH_STATUS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Message */}
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Message / Content <span style={{ color: '#ef4444' }}>*</span></label>
                <textarea value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} placeholder="Describe the communication, dispatch order, or situation report…" rows={4} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>

              {/* Action Taken */}
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Action Taken / Response <span style={{ fontSize: 11, fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
                <textarea value={form.actionTaken} onChange={e => setForm(p => ({ ...p, actionTaken: e.target.value }))} placeholder="e.g. Deployed 2 rescue personnel to Sitio 3. Coordinated with BFP." rows={2} style={{ width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ padding: '14px 22px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: 10, justifyContent: 'flex-end', flexShrink: 0 }}>
              <button onClick={() => setShowForm(false)} style={{ padding: '9px 18px', borderRadius: 9, border: '1.5px solid #e2e8f0', background: '#f8fafc', color: '#475569', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button onClick={save} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 20px', borderRadius: 9, border: 'none', background: 'linear-gradient(135deg,#0f172a,#1e3a5f)', color: '#fff', fontSize: 13.5, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', opacity: saving ? 0.7 : 1 }}>
                {saving ? <><Loader size={14} className="animate-spin" />Saving…</> : <><Send size={14} /> Save Log</>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DRRM() {
  const hook = useDRRM();
  const { barangayName, sitiosWithAll, gpsPoints, center, config } = useBarangayConfig();
  const PUROKS = sitiosWithAll.length > 1
    ? sitiosWithAll.filter(s => s !== 'All Areas')
    : ['Purok 1','Purok 2','Purok 3','Purok 4','Purok 5','Purok 6','Purok 7'];

  const alerts      = Array.isArray(hook.alerts)      ? hook.alerts      : [];
  const centers     = Array.isArray(hook.centers)     ? hook.centers     : [];
  const vulnerables = Array.isArray(hook.vulnerables) ? hook.vulnerables : [];
  const damages     = Array.isArray(hook.damages)     ? hook.damages     : [];
  const tasks       = Array.isArray(hook.tasks)       ? hook.tasks       : [];

  const [tab,setTab] = useState('map');
  const [showRoutes, setShowRoutes] = useState(false);

  // Build DRRM map: all sitio/hall/MRF points with flood risk markers
  const drrmMapPoints = useMemo(() => {
    return gpsPoints.map(p => ({ ...p }));
  }, [gpsPoints]);

  // Evacuation routes: each sitio draws a line to the barangay hall
  const allRoutePoints = useMemo(() => {
    const hall = gpsPoints.find(p => p.type === 'hall');
    if (!hall || gpsPoints.length < 2) return [];
    const sitios = gpsPoints.filter(p => p.type === 'sitio' || p.type === 'zone');
    if (!sitios.length) return [];
    // Build one continuous route: hall -> all sitios -> back to hall
    return [
      { lat: hall.lat, lng: hall.lng, label: hall.label },
      ...sitios,
      { lat: hall.lat, lng: hall.lng, label: hall.label + ' (Return)' },
    ];
  }, [gpsPoints]);

  const [showA,setShowA]   = useState(false);
  const [aF,setAF]         = useState({title:'',message:'',level:'warning',audience:'All Residents',location:'',instructions:''});
  const [aErr,setAErr]     = useState('');
  const [aLoad,setALoad]   = useState(false);

  const [showC,setShowC]   = useState(false);
  const [editC,setEditC]   = useState(null);
  const [cF,setCF]         = useState({name:'',location:'',capacity:'',status:'Standby',amenities:''});
  const [cErr,setCErr]     = useState('');
  const [cLoad,setCLoad]   = useState(false);

  const [showO,setShowO]   = useState(false);
  const [oC,setOC]         = useState(null);
  const [oV,setOV]         = useState('0');
  const [oLoad,setOLoad]   = useState(false);

  const [showV,setShowV]   = useState(false);
  const [editV,setEditV]   = useState(null);
  const VULN_EMPTY = {name:'',purok:'',category:'Elderly (60+)',contact:'',notes:'',mobilityAid:'None',medicalEquipment:'None',medications:'',attendingPhysician:'',riskLevel:'Medium',residentId:''};
  const [vF,setVF]         = useState(VULN_EMPTY);
  const [vLoad,setVLoad]   = useState(false);
  const [vSearch,setVSearch] = useState('');
  const [vCatFilter,setVCatFilter] = useState('All');
  const [vRiskFilter,setVRiskFilter] = useState('All');
  // resident search for linkage
  const [resQuery,setResQuery] = useState('');
  const [resResults,setResResults] = useState([]);
  const [resSearching,setResSearching] = useState(false);

  const [showD,setShowD]   = useState(false);
  const [dF,setDF]         = useState({type:'House / Structure',severity:'Minor',location:'',description:'',affectedFamilies:'',estimatedCost:''});
  const [dLoad,setDLoad]   = useState(false);

  const [showT,setShowT]     = useState(false);
  const [editT,setEditT]     = useState(null);
  const TASK_EMPTY = {title:'',assignedTo:'',role:'',purok:'',priority:'High',status:'Pending',category:'General',deadline:'',notes:''};
  const [tF,setTF]           = useState(TASK_EMPTY);
  const [tLoad,setTLoad]     = useState(false);
  const [taskView,setTaskView] = useState('kanban');
  const [taskFilter,setTaskFilter] = useState('All');
  const [fcmToken,setFcmToken]   = useState('');
  const [fcmStatus,setFcmStatus] = useState('idle');
  const [pushSending,setPushSending] = useState(false);

  useEffect(()=>{ if(hook.loadAll) hook.loadAll(); },[]);

  const activeAlerts  = alerts.filter(a=>a&&a.status==='Active').length;
  const totalEvac     = centers.reduce((s,c)=>s+Number((c&&c.occupancy)||0),0);
  const totalCap      = centers.reduce((s,c)=>s+Number((c&&c.capacity)||0),0);

  const saveAlert = async()=>{
    if(!aF.title.trim()||!aF.message.trim()){setAErr('Title and message required.');return;}
    setALoad(true);
    const r = await hook.sendAlert(aF);
    if(r&&r.success){
      // Try FCM push if permission granted
      if(fcmStatus==='granted' && 'Notification' in window){
        try {
          const levelLabel = {advisory:'Advisory',warning:'Warning',critical:'\u26a0\ufe0f CRITICAL'}[aF.level]||aF.level;
          new Notification(`${levelLabel}: ${aF.title}`,{
            body: aF.message,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'drrm-alert',
            requireInteraction: aF.level==='critical',
          });
        } catch(_){}
      }
      setShowA(false);
      setAF({title:'',message:'',level:'warning',audience:'All Residents',location:'',instructions:''});
      setAErr('');
    } else setAErr((r&&r.error)||'Failed.');
    setALoad(false);
  };

  const openAddC  = ()=>{setCF({name:'',location:'',capacity:'',status:'Standby',amenities:''});setEditC(null);setCErr('');setShowC(true);};
  const openEditC = (c)=>{if(!c)return;setCF({name:c.name||'',location:c.location||'',capacity:c.capacity||'',status:c.status||'Standby',amenities:c.amenities||''});setEditC(c);setCErr('');setShowC(true);};
  const saveCenter = async()=>{
    if(!cF.name.trim()||!cF.capacity){setCErr('Name and capacity required.');return;}
    setCLoad(true);
    const r = (editC&&editC.id) ? await hook.editCenter(editC.id,cF) : await hook.addCenter(cF);
    setCLoad(false);
    if(r&&r.success){setShowC(false);setEditC(null);}
    else setCErr((r&&r.error)||'Failed.');
  };

  const openOcc = (c)=>{if(!c)return;setOC(c);setOV(String(c.occupancy||0));setShowO(true);};
  const saveOcc = async()=>{
    if(!oC||!oC.id){setShowO(false);setOC(null);return;}
    setOLoad(true);
    await hook.setOccupancy(oC.id,Number(oV));
    setOLoad(false);
    setShowO(false);
    setOC(null);
  };

  const openAddV = () => { setVF(VULN_EMPTY); setEditV(null); setResQuery(''); setResResults([]); setShowV(true); };
  const openEditV = (v) => {
    setVF({
      name: v.name||'', purok: v.purok||'', category: v.category||'Elderly (60+)',
      contact: v.contact||'', notes: v.notes||'',
      mobilityAid: v.mobilityAid||'None', medicalEquipment: v.medicalEquipment||'None',
      medications: v.medications||'', attendingPhysician: v.attendingPhysician||'',
      riskLevel: v.riskLevel||'Medium', residentId: v.residentId||'',
    });
    setEditV(v);
    setResQuery(v.residentId ? v.name : '');
    setResResults([]);
    setShowV(true);
  };
  const saveVuln = async () => {
    if (!vF.name.trim()) return;
    setVLoad(true);
    if (editV && editV.id) {
      await hook.editVulnerable(editV.id, vF);
    } else {
      await hook.addVulnerable(vF);
    }
    setVLoad(false);
    setVF(VULN_EMPTY);
    setEditV(null);
    setResQuery('');
    setResResults([]);
    setShowV(false);
  };
  const handleResSearch = async (q) => {
    setResQuery(q);
    if (q.length < 2) { setResResults([]); return; }
    setResSearching(true);
    try {
      const r = await searchResidents(q);
      setResResults(r.success ? r.data.slice(0,6) : []);
    } catch(_) { setResResults([]); }
    setResSearching(false);
  };
  const pickResident = (res) => {
    const fullName = `${res.personalInfo?.firstName||''} ${res.personalInfo?.middleName?res.personalInfo.middleName+' ':''} ${res.personalInfo?.lastName||''}`.replace(/\s+/g,' ').trim();
    setVF(p=>({...p,
      name: fullName,
      purok: res.address?.purok||p.purok,
      contact: res.emergencyContact?.contactNumber||res.personalInfo?.mobileNumber||p.contact,
      residentId: res.id,
    }));
    setResQuery(fullName);
    setResResults([]);
  };

  const saveDmg = async()=>{
    if(!dF.location.trim())return;
    setDLoad(true);
    await hook.addDamage(dF);
    setDLoad(false);
    setDF({type:'House / Structure',severity:'Minor',location:'',description:'',affectedFamilies:'',estimatedCost:''});
    setShowD(false);
  };

  const openAddTask = () => { setTF(TASK_EMPTY); setEditT(null); setShowT(true); };
  const openEditTask = (t) => {
    setTF({ title:t.title||'', assignedTo:t.assignedTo||'', role:t.role||'', purok:t.purok||'',
      priority:t.priority||'High', status:t.status||'Pending', category:t.category||'General',
      deadline:t.deadline||'', notes:t.notes||'' });
    setEditT(t); setShowT(true);
  };
  const saveTask = async()=>{
    if(!tF.title.trim())return;
    setTLoad(true);
    if(editT&&editT.id){
      await hook.editTask(editT.id, tF);
    } else {
      await hook.addTask(tF);
    }
    setTLoad(false);
    setTF(TASK_EMPTY);
    setEditT(null);
    setShowT(false);
  };
  const requestFcmPermission = async () => {
    if(!('Notification' in window)){setFcmStatus('unsupported');return;}
    setFcmStatus('requesting');
    try {
      const permission = await Notification.requestPermission();
      if(permission==='granted'){
        setFcmStatus('granted');
        // Token would be fetched from Firebase Messaging here in a full FCM setup
        // For now we store permission state and show in-app notification capability
      } else {
        setFcmStatus('denied');
      }
    } catch(e){ setFcmStatus('denied'); }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Disaster Risk Reduction &amp; Management</h1>
          <p className="page-subtitle">Emergency response, preparedness and recovery</p>
        </div>
        <button className="btn btn-primary btn-md" onClick={()=>{setAErr('');setShowA(true);}}>
          <Bell size={17}/> Send Alert
        </button>
      </div>

      {hook.error&&(
        <div style={{display:'flex',gap:10,alignItems:'center',padding:'11px 16px',background:'#fef2f2',border:'1px solid #fecaca',borderRadius:12,marginBottom:20}}>
          <AlertCircle size={15} color="#dc2626"/>
          <span style={{fontSize:13,color:'#dc2626',flex:1}}>{hook.error}</span>
          <button onClick={()=>hook.clearError&&hook.clearError()} style={{background:'none',border:'none',cursor:'pointer'}}><X size={15} color="#dc2626"/></button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard title="Active Alerts"  value={activeAlerts}       icon={Bell}    iconBg="icon-bg-error"     badge={activeAlerts>0?'Requires action':'All clear'} badgeColor={activeAlerts>0?'badge-error':'badge-success'}/>
        <StatCard title="Total Evacuees" value={totalEvac}          icon={Users}   iconBg="icon-bg-warning"   badge={'of '+totalCap+' capacity'} badgeColor="badge-warning"/>
        <StatCard title="Evac Centers"   value={centers.length}     icon={Home}    iconBg="icon-bg-primary"   badge="Registered" badgeColor="badge-primary"/>
        <StatCard title="Vulnerable"     value={vulnerables.length} icon={Shield}  iconBg="icon-bg-secondary" badge="Profiled"    badgeColor="badge-gray"/>
      </div>

      {activeAlerts>0&&(
        <div style={{display:'flex',alignItems:'center',gap:12,padding:'12px 18px',background:'#fef2f2',border:'1px solid #fca5a5',borderRadius:12,marginBottom:20}}>
          <div style={{width:9,height:9,borderRadius:'50%',background:'#ef4444',flexShrink:0,animation:'drrmPulse 1.5s infinite'}}/>
          <span style={{fontSize:14,fontWeight:700,color:'#991b1b'}}>{activeAlerts} active alert{activeAlerts>1?'s':''}</span>
          <button className="btn btn-secondary btn-sm" style={{marginLeft:'auto'}} onClick={()=>setTab('alerts')}>View</button>
        </div>
      )}

      <div style={{ marginBottom: 20 }}>
        <PageTabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      {/* MAP TAB */}
      {tab==='map'&&(
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14,flexWrap:'wrap',gap:10}}>
            <div>
              <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:'0 0 2px'}}>
                Emergency Map — {barangayName ? `Brgy. ${barangayName}, Cebu City` : 'Cebu City'}
              </h3>
              <p style={{fontSize:12,color:'#64748b',margin:0}}>
                Real GPS locations of sitios, flood-risk areas, MRF, and barangay hall. Click any pin for details.
              </p>
            </div>
            <div style={{display:'flex',gap:8}}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowRoutes(r => !r)}
                style={{background: showRoutes ? '#dbeafe' : undefined, color: showRoutes ? '#1d4ed8' : undefined, borderColor: showRoutes ? '#93c5fd' : undefined}}
              >
                <MapPin size={13}/> {showRoutes ? 'Hide Routes' : 'Show Evacuation Routes'}
              </button>
            </div>
          </div>

          {/* Stat ribbon above map */}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:14}}>
            {[
              {label:'Evacuation Centers', value: centers.length,                                          color:'#3b82f6', bg:'#eff6ff'},
              {label:'Active Alerts',      value: alerts.filter(a=>a&&a.status==='Active').length,         color:'#ef4444', bg:'#fef2f2'},
              {label:'Flood Risk Sitios',  value: gpsPoints.filter(p=>p.floodRisk).length,                color:'#d97706', bg:'#fffbeb'},
              {label:'Vulnerable Mapped',  value: vulnerables.length,                                     color:'#7c3aed', bg:'#f5f3ff'},
            ].map(s=>(
              <div key={s.label} style={{background:s.bg,borderRadius:10,padding:'10px 14px'}}>
                <div style={{fontSize:22,fontWeight:700,color:s.color}}>{s.value}</div>
                <div style={{fontSize:11,color:'#64748b',marginTop:2}}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Real Leaflet map */}
          {gpsPoints.length === 0 ? (
            <div style={{textAlign:'center',padding:'60px 20px',background:'#f8fafc',borderRadius:12,border:'1px solid #e2e8f0'}}>
              <Map size={48} style={{color:'#cbd5e1',display:'block',margin:'0 auto 14px'}}/>
              <h4 style={{fontSize:15,fontWeight:600,color:'#374151',marginBottom:6}}>No barangay selected</h4>
              <p style={{fontSize:13,color:'#94a3b8',maxWidth:320,margin:'0 auto 16px',lineHeight:1.6}}>
                Go to Settings and select your barangay to see the real map with sitio pins, flood zones, and evacuation routes.
              </p>
              <button className="btn btn-primary btn-sm" onClick={()=>window.location.href='/settings'}>
                Go to Settings
              </button>
            </div>
          ) : (
            <BarangayMap
              barangayName={barangayName}
              points={drrmMapPoints}
              center={center}
              mode="drrm"
              height={480}
              showRoute={showRoutes}
              routePoints={showRoutes ? allRoutePoints : []}
            />
          )}

          {/* Flood risk legend + info */}
          {gpsPoints.some(p => p.floodRisk || p.coastal) && (
            <div style={{marginTop:14,display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div style={{background:'#fef2f2',border:'1px solid #fecaca',borderRadius:10,padding:'14px 16px'}}>
                <p style={{fontSize:12,fontWeight:700,color:'#991b1b',marginBottom:8}}>Flood Risk Areas in {barangayName||'Barangay'}</p>
                {gpsPoints.filter(p=>p.floodRisk).map((p,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,fontSize:12,color:'#dc2626',marginBottom:5}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:'#dc2626',flexShrink:0}}/>
                    {p.label} — low-lying, flood-prone
                  </div>
                ))}
                {gpsPoints.filter(p=>p.floodRisk).length === 0 && (
                  <p style={{fontSize:12,color:'#94a3b8'}}>No flood risk areas tagged for this barangay.</p>
                )}
              </div>
              <div style={{background:'#ecfeff',border:'1px solid #a5f3fc',borderRadius:10,padding:'14px 16px'}}>
                <p style={{fontSize:12,fontWeight:700,color:'#0e7490',marginBottom:8}}>Coastal / Storm Surge Areas</p>
                {gpsPoints.filter(p=>p.coastal).map((p,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,fontSize:12,color:'#0891b2',marginBottom:5}}>
                    <div style={{width:8,height:8,borderRadius:'50%',background:'#06b6d4',flexShrink:0}}/>
                    {p.label} — coastal, storm surge risk
                  </div>
                ))}
                {gpsPoints.filter(p=>p.coastal).length === 0 && (
                  <p style={{fontSize:12,color:'#94a3b8'}}>No coastal areas tagged for this barangay.</p>
                )}
              </div>
            </div>
          )}

          {/* Evacuation routes text guide */}
          {showRoutes && allRoutePoints.length > 0 && (
            <div style={{marginTop:14,background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:10,padding:'14px 16px'}}>
              <p style={{fontSize:12,fontWeight:700,color:'#1e40af',marginBottom:10}}>Evacuation Route Plan — {barangayName}</p>
              <p style={{fontSize:12,color:'#374151',marginBottom:8,lineHeight:1.6}}>
                Route shown on map: all sitios proceed to the Barangay Hall assembly point. Flood-risk sitios should use elevated paths when water level rises.
              </p>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {allRoutePoints.filter((_,i)=>i>0&&i<allRoutePoints.length-1).map((p,i)=>(
                  <span key={i} style={{fontSize:11,padding:'3px 10px',borderRadius:20,background:'#dbeafe',color:'#1e40af',fontWeight:500}}>
                    {i+1}. {p.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ALERTS */}
      {tab==='alerts'&&(
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
            <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:0}}>Emergency Alerts</h3>
            <button className="btn btn-primary btn-sm" onClick={()=>{setAErr('');setShowA(true);}}><Plus size={15}/>New Alert</button>
          </div>
          {hook.loading&&alerts.length===0?<div className="empty-state"><Loader size={28} className="animate-spin" style={{color:'#3b82f6'}}/></div>
          :alerts.length===0?<Empty icon={Bell} title="No alerts" desc="Send an alert to notify residents" action={<button className="btn btn-primary btn-sm" onClick={()=>setShowA(true)}><Plus size={14}/>Send Alert</button>}/>
          :<div style={{display:'flex',flexDirection:'column',gap:10}}>
            {alerts.map(a=>{if(!a)return null;const ls=levelSt(a.level);return(
              <div key={a.id||String(Math.random())} style={{background:'#fff',border:'1px solid '+ls.border,borderLeft:'4px solid '+ls.bar,borderRadius:14,padding:'16px 20px'}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start'}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',gap:8,marginBottom:8,flexWrap:'wrap',alignItems:'center'}}>
                      <Bdg label={a.level||'warning'} bg={ls.bg} color={ls.color}/>
                      <Bdg label={a.status||'Active'} bg={a.status==='Active'?'#d1fae5':'#f1f5f9'} color={a.status==='Active'?'#065f46':'#475569'}/>
                      <span style={{fontSize:12,color:'#94a3b8'}}>{fmtTime(a.systemInfo&&a.systemInfo.createdAt)}</span>
                    </div>
                    <h4 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:'0 0 5px'}}>{a.title||'—'}</h4>
                    <p style={{fontSize:13,color:'#374151',margin:'0 0 8px',lineHeight:1.6}}>{a.message||''}</p>
                    <div style={{display:'flex',gap:14,fontSize:12,color:'#64748b',flexWrap:'wrap'}}>
                      {a.audience&&<span>{a.audience}</span>}
                      {a.location&&<span><MapPin size={11} style={{verticalAlign:'middle',marginRight:2}}/>{a.location}</span>}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:6,flexShrink:0}}>
                    {a.status==='Active'&&a.id&&<button className="btn btn-secondary btn-sm" onClick={()=>hook.resolve(a.id)} style={{color:'#059669'}}><CheckCircle size={14}/>Resolve</button>}
                    {a.id&&<button className="btn-icon btn-icon-sm" style={{color:'#ef4444'}} onClick={()=>window.confirm('Delete?')&&hook.removeAlert(a.id)}><Trash2 size={15}/></button>}
                  </div>
                </div>
              </div>
            );})}
          </div>}
        </div>
      )}

      {/* CENTERS */}
      {tab==='centers'&&(
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
            <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:0}}>Evacuation Centers</h3>
            <button className="btn btn-primary btn-sm" onClick={openAddC}><Plus size={15}/>Add Center</button>
          </div>
          {centers.length===0?<Empty icon={Home} title="No centers" desc="Add evacuation centers for emergency use" action={<button className="btn btn-primary btn-sm" onClick={openAddC}><Plus size={14}/>Add Center</button>}/>
          :<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14}}>
            {centers.map(c=>{if(!c)return null;
              const pct=c.capacity>0?Math.min(100,Math.round(((c.occupancy||0)/c.capacity)*100)):0;
              const bClr=pct>=90?'#ef4444':pct>=60?'#f59e0b':'#10b981';
              const ss=statusSt(c.status);
              return(
                <div key={c.id||String(Math.random())} style={{background:'#fff',border:'1px solid #f1f5f9',borderRadius:16,overflow:'hidden'}}>
                  <div style={{padding:'16px 18px 12px'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                      <div><h4 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:'0 0 3px'}}>{c.name}</h4><p style={{fontSize:12,color:'#64748b',margin:0}}>{c.location||'No location'}</p></div>
                      <Bdg label={c.status||'Standby'} bg={ss.bg} color={ss.color}/>
                    </div>
                    <div style={{marginBottom:10}}>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#64748b',marginBottom:5}}>
                        <span>Occupancy</span><span style={{fontWeight:700,color:'#0f172a'}}>{c.occupancy||0} / {c.capacity}</span>
                      </div>
                      <div style={{height:7,background:'#f1f5f9',borderRadius:4,overflow:'hidden'}}>
                        <div style={{height:'100%',width:pct+'%',background:bClr,borderRadius:4,transition:'width .4s'}}/>
                      </div>
                      <span style={{fontSize:11,color:'#94a3b8'}}>{pct}% capacity</span>
                    </div>
                    {c.amenities&&<p style={{fontSize:12,color:'#64748b',margin:'0 0 8px',background:'#f8fafc',padding:'6px 10px',borderRadius:8}}>{c.amenities}</p>}
                  </div>
                  <div style={{padding:'10px 18px',background:'#fafafa',borderTop:'1px solid #f1f5f9',display:'flex',gap:8}}>
                    <button className="btn btn-secondary btn-sm" style={{flex:1}} onClick={()=>openOcc(c)}>Update Occupancy</button>
                    <button className="btn-icon btn-icon-sm" onClick={()=>openEditC(c)}><Edit size={15}/></button>
                    {c.id&&<button className="btn-icon btn-icon-sm" style={{color:'#ef4444'}} onClick={()=>window.confirm('Delete?')&&hook.removeCenter(c.id)}><Trash2 size={15}/></button>}
                  </div>
                </div>
              );
            })}
          </div>}
        </div>
      )}

      {/* EVACUEE CHECK-IN */}
      {tab==='evacuees'&&(
        <EvacueeTab PUROKS={PUROKS} centers={centers}/>
      )}

      {/* RELIEF GOODS */}
      {tab==='relief'&&(
        <ReliefTab centers={centers}/>
      )}

      {/* SKILLS & RESOURCES */}
      {tab==='skills'&&(
        <SkillsTab PUROKS={PUROKS}/>
      )}

      {/* VULNERABLE */}
      {tab==='vuln'&&(()=>{
        const RISK_COLORS = {Low:{bg:'#dcfce7',color:'#166534'},Medium:{bg:'#fef9c3',color:'#854d0e'},High:{bg:'#ffedd5',color:'#9a3412'},Critical:{bg:'#fee2e2',color:'#991b1b'}};
        const filtered = vulnerables.filter(v=>{
          if(!v) return false;
          const matchSearch = !vSearch || v.name?.toLowerCase().includes(vSearch.toLowerCase()) || v.purok?.toLowerCase().includes(vSearch.toLowerCase()) || v.contact?.includes(vSearch);
          const matchCat  = vCatFilter==='All' || v.category===vCatFilter;
          const matchRisk = vRiskFilter==='All' || v.riskLevel===vRiskFilter;
          return matchSearch && matchCat && matchRisk;
        });
        return (
          <div>
            {/* Header */}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
              <div>
                <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:0}}>Vulnerable Residents</h3>
                <p style={{fontSize:12,color:'#64748b',margin:'2px 0 0'}}>Residents requiring special assistance during emergencies</p>
              </div>
              <button className="btn btn-primary btn-sm" onClick={openAddV}><Plus size={15}/>Add Profile</button>
            </div>

            {/* Filters */}
            <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap',alignItems:'center'}}>
              <div style={{position:'relative',flex:'1 1 200px'}}>
                <Search size={14} style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#94a3b8',pointerEvents:'none'}}/>
                <input className="form-input" style={{paddingLeft:32,height:36}} placeholder="Search by name, purok, contact…" value={vSearch} onChange={e=>setVSearch(e.target.value)}/>
              </div>
              <select className="form-select" style={{height:36,flex:'0 0 auto',minWidth:160}} value={vCatFilter} onChange={e=>setVCatFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {VULN_CATS.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
              <select className="form-select" style={{height:36,flex:'0 0 auto',minWidth:130}} value={vRiskFilter} onChange={e=>setVRiskFilter(e.target.value)}>
                <option value="All">All Risk Levels</option>
                {RISK_LEVELS.map(r=><option key={r} value={r}>{r}</option>)}
              </select>
              {(vSearch||vCatFilter!=='All'||vRiskFilter!=='All')&&(
                <button className="btn btn-secondary btn-sm" onClick={()=>{setVSearch('');setVCatFilter('All');setVRiskFilter('All');}}>Clear</button>
              )}
              <span style={{fontSize:12,color:'#64748b',marginLeft:'auto'}}>{filtered.length} of {vulnerables.length} profiles</span>
            </div>

            {/* Summary cards */}
            {vulnerables.length>0&&(
              <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap'}}>
                {RISK_LEVELS.map(r=>{
                  const cnt = vulnerables.filter(v=>v&&v.riskLevel===r).length;
                  const rc = RISK_COLORS[r];
                  return <div key={r} style={{background:rc.bg,border:`1.5px solid ${rc.color}30`,borderRadius:10,padding:'8px 16px',display:'flex',flexDirection:'column',alignItems:'center',minWidth:70}}>
                    <span style={{fontSize:20,fontWeight:800,color:rc.color,lineHeight:1}}>{cnt}</span>
                    <span style={{fontSize:11,color:rc.color,fontWeight:600,marginTop:2}}>{r}</span>
                  </div>;
                })}
              </div>
            )}

            {filtered.length===0
              ? <Empty icon={Users} title={vulnerables.length===0?"No profiles yet":"No matching profiles"} desc={vulnerables.length===0?"Add residents needing special emergency assistance":"Try adjusting your search or filters"} action={vulnerables.length===0?<button className="btn btn-primary btn-sm" onClick={openAddV}><Plus size={14}/>Add Profile</button>:null}/>
              : <div className="data-table-card">
                  <div className="table-container">
                  <table className="data-table">
                    <thead><tr>
                      <th>Name</th><th>Purok</th><th>Category</th>
                      <th>Risk Level</th><th>Contact</th>
                      <th>Mobility Aid</th><th>Medical Equip.</th><th>Medications</th>
                      <th>Physician</th><th>Notes</th><th style={{width:70}}></th>
                    </tr></thead>
                    <tbody>
                      {filtered.map(v=>{
                        if(!v)return null;
                        const rc = RISK_COLORS[v.riskLevel||'Medium'];
                        return(
                        <tr key={v.id||String(Math.random())}>
                          <td style={{fontWeight:600}}>
                            {v.name}
                            {v.residentId&&<span title="Linked to resident database" style={{marginLeft:6,color:'#7c3aed',fontSize:11}}>●</span>}
                          </td>
                          <td className="text-secondary">{v.purok||'—'}</td>
                          <td><Bdg label={v.category} bg="#fef3c7" color="#92400e"/></td>
                          <td><span style={{padding:'2px 10px',borderRadius:20,fontSize:12,fontWeight:600,background:rc.bg,color:rc.color}}>{v.riskLevel||'Medium'}</span></td>
                          <td className="text-secondary">{v.contact||'—'}</td>
                          <td className="text-secondary">{v.mobilityAid&&v.mobilityAid!=='None'?v.mobilityAid:'—'}</td>
                          <td className="text-secondary">{v.medicalEquipment&&v.medicalEquipment!=='None'?v.medicalEquipment:'—'}</td>
                          <td className="text-secondary" style={{maxWidth:120,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{v.medications||'—'}</td>
                          <td className="text-secondary">{v.attendingPhysician||'—'}</td>
                          <td className="text-secondary" style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{v.notes||'—'}</td>
                          <td>
                            <div style={{display:'flex',gap:4}}>
                              {v.id&&<button className="btn-icon btn-icon-sm" style={{color:'#7c3aed'}} onClick={()=>openEditV(v)} title="Edit"><Edit size={14}/></button>}
                              {v.id&&<button className="btn-icon btn-icon-sm" style={{color:'#ef4444'}} onClick={()=>hook.removeVulnerable(v.id)} title="Delete"><Trash2 size={14}/></button>}
                            </div>
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                  </div>
                </div>
            }
          </div>
        );
      })()}

      {/* DAMAGE */}
      {tab==='damage'&&(
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
            <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:0}}>Damage Assessment</h3>
            <button className="btn btn-primary btn-sm" onClick={()=>setShowD(true)}><Plus size={15}/>Report Damage</button>
          </div>
          {damages.length===0?<Empty icon={ClipboardList} title="No damage reports" desc="Log damage reports after a disaster event" action={<button className="btn btn-primary btn-sm" onClick={()=>setShowD(true)}><Plus size={14}/>Log Report</button>}/>
          :<div style={{display:'flex',flexDirection:'column',gap:10}}>
            {damages.map(d=>{if(!d)return null;const c=sevClr(d.severity);return(
              <div key={d.id||String(Math.random())} style={{background:'#fff',border:'1px solid #f1f5f9',borderLeft:'4px solid '+c,borderRadius:14,padding:'14px 18px',display:'flex',justifyContent:'space-between',gap:12,alignItems:'flex-start'}}>
                <div>
                  <div style={{display:'flex',gap:8,marginBottom:6,flexWrap:'wrap',alignItems:'center'}}>
                    <Bdg label={d.type} bg="#f1f5f9" color="#374151"/>
                    <Bdg label={d.severity} bg={c} color="#fff"/>
                  </div>
                  <p style={{fontSize:14,fontWeight:600,margin:'0 0 3px',color:'#0f172a'}}>{d.location}</p>
                  {d.description&&<p style={{fontSize:13,color:'#64748b',margin:'0 0 3px'}}>{d.description}</p>}
                  <div style={{fontSize:12,color:'#94a3b8',display:'flex',gap:12}}>
                    {d.affectedFamilies>0&&<span>Families: {d.affectedFamilies}</span>}
                    {d.estimatedCost>0&&<span>Est: &#8369;{Number(d.estimatedCost).toLocaleString()}</span>}
                  </div>
                </div>
                {d.id&&<button className="btn-icon btn-icon-sm" style={{color:'#ef4444',flexShrink:0}} onClick={()=>hook.removeDamage(d.id)}><Trash2 size={15}/></button>}
              </div>
            );})}
          </div>}
        </div>
      )}

      {/* COMMAND */}
      {tab==='command'&&(()=>{
        const COLS = [
          {id:'Pending',  label:'Pending',     color:'#64748b', bg:'#f8fafc', border:'#e2e8f0'},
          {id:'In Progress', label:'In Progress', color:'#d97706', bg:'#fffbeb', border:'#fde68a'},
          {id:'Done',     label:'Done',         color:'#059669', bg:'#f0fdf4', border:'#bbf7d0'},
        ];
        const PRI = {High:{c:'#dc2626',bg:'#fef2f2'},Medium:{c:'#d97706',bg:'#fffbeb'},Low:{c:'#059669',bg:'#ecfdf5'}};
        const visibleTasks = tasks.filter(t=>t && (taskFilter==='All' || t.priority===taskFilter));
        const pending    = visibleTasks.filter(t=>t.status==='Pending');
        const inProgress = visibleTasks.filter(t=>t.status==='In Progress');
        const done       = visibleTasks.filter(t=>t.status==='Done');
        const colTasks   = {'Pending':pending,'In Progress':inProgress,'Done':done};
        const overdue    = visibleTasks.filter(t=>t.deadline && new Date(t.deadline)<new Date() && t.status!=='Done');

        const TaskCard = ({t}) => {
          if(!t) return null;
          const pri = PRI[t.priority]||PRI.Medium;
          const isOverdue = t.deadline && new Date(t.deadline)<new Date() && t.status!=='Done';
          return (
            <div style={{background:'#fff',borderRadius:12,border:'1px solid #e8edf5',borderLeft:'3px solid '+pri.c,padding:'13px 15px',boxShadow:'0 1px 3px rgba(15,23,42,0.06)',display:'flex',flexDirection:'column',gap:8}}>
              <div style={{display:'flex',alignItems:'flex-start',gap:8}}>
                <div style={{flex:1}}>
                  <p style={{fontSize:13.5,fontWeight:700,color:'#0f172a',margin:'0 0 4px',lineHeight:1.4}}>{t.title}</p>
                  <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
                    <span style={{fontSize:11,fontWeight:700,padding:'2px 7px',borderRadius:999,background:pri.bg,color:pri.c}}>{t.priority}</span>
                    {t.category&&t.category!=='General'&&<span style={{fontSize:11,fontWeight:600,padding:'2px 7px',borderRadius:999,background:'#f1f5f9',color:'#64748b'}}>{t.category}</span>}
                    {isOverdue&&<span style={{fontSize:11,fontWeight:700,padding:'2px 7px',borderRadius:999,background:'#fef2f2',color:'#dc2626'}}>OVERDUE</span>}
                  </div>
                </div>
              </div>
              {(t.assignedTo||t.role)&&(
                <div style={{display:'flex',alignItems:'center',gap:6}}>
                  <div style={{width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#3b82f6,#1d4ed8)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                    <span style={{fontSize:10,fontWeight:800,color:'#fff'}}>{(t.assignedTo||'?')[0].toUpperCase()}</span>
                  </div>
                  <div>
                    <p style={{fontSize:12.5,fontWeight:600,color:'#0f172a',margin:0}}>{t.assignedTo||'Unassigned'}</p>
                    {t.role&&<p style={{fontSize:11,color:'#94a3b8',margin:0}}>{t.role}</p>}
                  </div>
                  {t.purok&&<span style={{marginLeft:'auto',fontSize:11,color:'#64748b',fontWeight:500}}>{t.purok}</span>}
                </div>
              )}
              {t.notes&&<p style={{fontSize:12,color:'#64748b',margin:0,lineHeight:1.5,borderTop:'1px solid #f1f5f9',paddingTop:7}}>{t.notes}</p>}
              {t.deadline&&(
                <div style={{display:'flex',alignItems:'center',gap:5,fontSize:11.5,color:isOverdue?'#dc2626':'#64748b',fontWeight:isOverdue?700:500}}>
                  <Clock size={11}/> Due: {t.deadline}
                </div>
              )}
              <div style={{display:'flex',gap:6,borderTop:'1px solid #f1f5f9',paddingTop:8}}>
                {t.status!=='In Progress'&&t.id&&(
                  <button onClick={()=>hook.updateTaskStatus?hook.updateTaskStatus(t.id,'In Progress'):hook.toggleTask(t.id,t.status)}
                    style={{flex:1,padding:'5px 8px',borderRadius:7,border:'1px solid #fde68a',background:'#fffbeb',color:'#92400e',fontSize:11.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                    Start
                  </button>
                )}
                {t.status!=='Done'&&t.id&&(
                  <button onClick={()=>hook.toggleTask(t.id,t.status)}
                    style={{flex:1,padding:'5px 8px',borderRadius:7,border:'1px solid #bbf7d0',background:'#f0fdf4',color:'#166534',fontSize:11.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                    Done
                  </button>
                )}
                {t.id&&<button onClick={()=>openEditTask(t)} style={{width:28,height:28,borderRadius:7,border:'1px solid #e2e8f0',background:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'#64748b'}}><Edit size={12}/></button>}
                {t.id&&<button onClick={()=>window.confirm('Delete task?')&&hook.removeTask(t.id)} style={{width:28,height:28,borderRadius:7,border:'1px solid #fee2e2',background:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'#ef4444'}}><Trash2 size={12}/></button>}
              </div>
            </div>
          );
        };

        return (
          <div style={{display:'flex',flexDirection:'column',gap:16}}>
            {/* Header row */}
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
              <div>
                <h3 style={{fontSize:16,fontWeight:800,color:'#0f172a',margin:'0 0 3px',display:'flex',alignItems:'center',gap:8}}>
                  <Shield size={17} color="#1d4ed8"/> Incident Command Center
                </h3>
                <p style={{fontSize:12.5,color:'#64748b',margin:0}}>{tasks.length} tasks &bull; {done.length} done &bull; {inProgress.length} in progress &bull; {overdue.length>0?<span style={{color:'#dc2626',fontWeight:700}}>{overdue.length} overdue</span>:''}</p>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
                {['All','High','Medium','Low'].map(f=>(
                  <button key={f} onClick={()=>setTaskFilter(f)} style={{padding:'5px 12px',borderRadius:20,border:'1.5px solid '+(taskFilter===f?'#1d4ed8':'#e2e8f0'),background:taskFilter===f?'#eff6ff':'#fff',color:taskFilter===f?'#1d4ed8':'#64748b',fontSize:12,fontWeight:taskFilter===f?700:500,cursor:'pointer',fontFamily:'inherit'}}>{f}</button>
                ))}
                <button onClick={openAddTask} style={{display:'flex',alignItems:'center',gap:6,padding:'7px 14px',borderRadius:9,border:'none',background:'linear-gradient(135deg,#1e3a8a,#3b82f6)',color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'inherit'}}>
                  <Plus size={14}/> Assign Task
                </button>
              </div>
            </div>

            {/* Overdue banner */}
            {overdue.length>0&&(
              <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 16px',background:'#fef2f2',border:'1px solid #fecaca',borderRadius:10,fontSize:13,color:'#991b1b',fontWeight:600}}>
                <AlertCircle size={15}/> {overdue.length} task{overdue.length>1?'s':''} overdue: {overdue.map(t=>t.assignedTo||t.title).slice(0,3).join(', ')}{overdue.length>3?'...':''}
              </div>
            )}

            {/* Stats strip */}
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10}}>
              {COLS.map(col=>(
                <div key={col.id} style={{background:col.bg,borderRadius:11,border:'1px solid '+col.border,padding:'12px 16px',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                  <div>
                    <p style={{fontSize:22,fontWeight:800,color:col.color,margin:0}}>{(colTasks[col.id]||[]).length}</p>
                    <p style={{fontSize:12,color:'#64748b',margin:'3px 0 0',fontWeight:500}}>{col.label}</p>
                  </div>
                  {col.id==='Done'&&tasks.length>0&&(
                    <div style={{fontSize:13,fontWeight:800,color:col.color}}>{Math.round((done.length/tasks.length)*100)}%</div>
                  )}
                </div>
              ))}
            </div>

            {/* Kanban board */}
            {tasks.length===0?(
              <div style={{background:'#fff',borderRadius:16,border:'1px solid #e8edf5',padding:'56px 24px',textAlign:'center'}}>
                <Shield size={36} style={{margin:'0 auto 12px',display:'block',color:'#cbd5e1'}}/>
                <p style={{fontSize:14,fontWeight:600,color:'#374151',margin:'0 0 4px'}}>No tasks assigned yet</p>
                <p style={{fontSize:13,color:'#94a3b8',margin:'0 0 16px'}}>Use Assign Task to delegate emergency response duties to team members.</p>
                <button onClick={openAddTask} style={{display:'inline-flex',alignItems:'center',gap:7,padding:'9px 18px',borderRadius:9,border:'none',background:'linear-gradient(135deg,#1e3a8a,#3b82f6)',color:'#fff',fontSize:13.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}}>
                  <Plus size={14}/> Assign First Task
                </button>
              </div>
            ):(
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:14,alignItems:'start'}}>
                {COLS.map(col=>(
                  <div key={col.id} style={{display:'flex',flexDirection:'column',gap:0}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 14px',background:col.bg,borderRadius:'10px 10px 0 0',border:'1px solid '+col.border,borderBottom:'none'}}>
                      <div style={{width:8,height:8,borderRadius:'50%',background:col.color,flexShrink:0}}/>
                      <span style={{fontSize:12.5,fontWeight:700,color:col.color,textTransform:'uppercase',letterSpacing:'.05em'}}>{col.label}</span>
                      <span style={{marginLeft:'auto',fontSize:12,fontWeight:700,color:col.color,background:'rgba(255,255,255,0.7)',padding:'1px 8px',borderRadius:999}}>{(colTasks[col.id]||[]).length}</span>
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:8,padding:'10px',background:'#fafbfe',border:'1px solid '+col.border,borderTop:'none',borderRadius:'0 0 10px 10px',minHeight:120}}>
                      {(colTasks[col.id]||[]).length===0?(
                        <div style={{padding:'20px',textAlign:'center',color:'#cbd5e1',fontSize:12.5}}>No tasks</div>
                      ):(colTasks[col.id]||[]).map(t=><TaskCard key={t.id||String(Math.random())} t={t}/>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* HOTLINES */}
      {tab==='hotlines'&&(
        <div>
          <h3 style={{fontSize:15,fontWeight:700,color:'#0f172a',margin:'0 0 16px'}}>Emergency Contact Directory</h3>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:12}}>
            {HOTLINES.map((h,i)=>(
              <div key={i} style={{background:'#fff',border:'1px solid #f1f5f9',borderLeft:'4px solid '+h.color,borderRadius:14,padding:'16px 20px',display:'flex',alignItems:'center',gap:14}}>
                <div style={{width:42,height:42,borderRadius:11,background:h.color+'15',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                  <Phone size={18} color={h.color}/>
                </div>
                <div style={{flex:1}}>
                  <p style={{fontSize:13,fontWeight:600,color:'#374151',margin:'0 0 2px'}}>{h.name}</p>
                  <p style={{fontSize:18,fontWeight:800,color:h.color,margin:0}}>{h.number}</p>
                </div>
                <a href={'tel:'+h.number} style={{width:34,height:34,borderRadius:9,background:h.color+'15',display:'flex',alignItems:'center',justifyContent:'center',color:h.color,textDecoration:'none',flexShrink:0}}>
                  <ChevronRight size={16}/>
                </a>
              </div>
            ))}
          </div>
          <div style={{marginTop:20,padding:'18px 22px',background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:14}}>
            <h4 style={{fontSize:14,fontWeight:700,color:'#1e40af',margin:'0 0 10px',display:'flex',alignItems:'center',gap:8}}><MapPin size={16}/>Evacuation Routes</h4>
            <p style={{fontSize:13,color:'#374151',margin:'0 0 12px',lineHeight:1.6}}>View real GPS evacuation routes on the interactive Emergency Map. Shows flood-risk zones and the route to the assembly point.</p>
            <button className="btn btn-primary btn-sm" onClick={()=>setTab('map')}><Map size={14}/> Open Emergency Map</button>
          </div>
        </div>
      )}

      {/* ── MODAL: Send Alert ── */}
      {showA&&(
        <ModalCard
          title="Send Emergency Alert"
          subtitle="Notify residents of an emergency situation"
          icon={Bell}
          headerGradient="linear-gradient(135deg, #991B1B 0%, #EF4444 100%)"
          onClose={()=>setShowA(false)}
          maxWidth={560}
        >
          {aErr&&<div style={{display:'flex',alignItems:'center',gap:9,padding:'10px 14px',background:'#FEF2F2',border:'1.5px solid #FECACA',borderRadius:10,fontSize:13,color:'#DC2626',fontWeight:500}}><AlertCircle size={14}/>{aErr}</div>}

          {/* Alert level selector — visual cards */}
          <div>
            <label className="form-label">Alert Level <span style={{color:'#EF4444'}}>*</span></label>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>
              {[
                {val:'advisory', label:'Advisory',   desc:'Precautionary info',  bg:'#EFF6FF', color:'#1D4ED8', border:'#BFDBFE'},
                {val:'warning',  label:'Warning',    desc:'Moderate risk',        bg:'#FFFBEB', color:'#92400E', border:'#FDE68A'},
                {val:'critical', label:'Critical',   desc:'Immediate danger',     bg:'#FEF2F2', color:'#991B1B', border:'#FECACA'},
              ].map(l=>(
                <button key={l.val} type="button"
                  onClick={()=>setAF(p=>({...p,level:l.val}))}
                  style={{padding:'10px 10px',borderRadius:11,border:'2px solid '+(aF.level===l.val?l.color:l.border),background:aF.level===l.val?l.bg:'#fff',cursor:'pointer',textAlign:'center',transition:'all 0.15s',boxShadow:aF.level===l.val?`0 0 0 3px ${l.color}22`:'none'}}>
                  <div style={{fontSize:13,fontWeight:700,color:aF.level===l.val?l.color:'#374151',marginBottom:2}}>{l.label}</div>
                  <div style={{fontSize:11,color:'#94A3B8'}}>{l.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <FG label="Title" required>
            <input className="form-input" value={aF.title} onChange={e=>setAF(p=>({...p,title:e.target.value}))} placeholder="e.g. Typhoon Odette Warning"/>
          </FG>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Audience" hint="Who should receive this alert">
              <input className="form-input" value={aF.audience} onChange={e=>setAF(p=>({...p,audience:e.target.value}))} placeholder="All Residents"/>
            </FG>
            <FG label="Affected Area">
              <input className="form-input" value={aF.location} onChange={e=>setAF(p=>({...p,location:e.target.value}))} placeholder="e.g. Purok 3, Riverside"/>
            </FG>
          </div>
          <FG label="Message" required hint="Describe the emergency clearly and concisely">
            <textarea className="form-textarea" rows={4} value={aF.message} onChange={e=>setAF(p=>({...p,message:e.target.value}))} placeholder="Explain the emergency situation, what happened, and the current status..."/>
          </FG>
          <FG label="Safety Instructions" hint="What should residents do right now?">
            <textarea className="form-textarea" rows={2} value={aF.instructions} onChange={e=>setAF(p=>({...p,instructions:e.target.value}))} placeholder="e.g. Evacuate immediately to the nearest evacuation center. Bring essential items only."/>
          </FG>

          {/* FCM Push Notification Panel */}
          <div style={{background:'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)',borderRadius:14,padding:'16px 18px',marginBottom:14,display:'flex',flexDirection:'column',gap:10}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:36,height:36,borderRadius:9,background:'rgba(255,255,255,0.12)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <Bell size={17} color="#fff"/>
              </div>
              <div style={{flex:1}}>
                <p style={{fontSize:13.5,fontWeight:700,color:'#fff',margin:0}}>Push Notification</p>
                <p style={{fontSize:11.5,color:'rgba(255,255,255,0.6)',margin:'2px 0 0'}}>Send browser push alerts to subscribed devices</p>
              </div>
              {fcmStatus==='idle'&&<button onClick={requestFcmPermission} style={{display:'flex',alignItems:'center',gap:6,padding:'7px 14px',borderRadius:8,border:'1.5px solid rgba(255,255,255,0.25)',background:'rgba(255,255,255,0.1)',color:'#fff',fontSize:12.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit',whiteSpace:'nowrap'}}>Enable Push</button>}
              {fcmStatus==='requesting'&&<span style={{fontSize:12,color:'rgba(255,255,255,0.7)',display:'flex',alignItems:'center',gap:5}}><Loader size={13} className="animate-spin"/> Requesting...</span>}
              {fcmStatus==='granted'&&<span style={{display:'flex',alignItems:'center',gap:6,fontSize:12.5,fontWeight:700,color:'#4ade80',padding:'5px 12px',borderRadius:999,background:'rgba(74,222,128,0.15)'}}><CheckCircle size={13}/> Push Active</span>}
              {fcmStatus==='denied'&&<span style={{display:'flex',alignItems:'center',gap:6,fontSize:12.5,color:'#fca5a5'}}><X size={12}/> Blocked in browser settings</span>}
            </div>
            {fcmStatus==='granted'&&<div style={{display:'flex',alignItems:'flex-start',gap:8,padding:'10px 14px',background:'rgba(74,222,128,0.1)',border:'1px solid rgba(74,222,128,0.2)',borderRadius:10}}>
              <CheckCircle size={14} color="#4ade80" style={{flexShrink:0,marginTop:2}}/>
              <p style={{fontSize:12,color:'rgba(255,255,255,0.8)',margin:0,lineHeight:1.5}}>Browser push enabled. Sending this alert will also trigger a browser notification. For full FCM to all devices, add your VAPID key in <code style={{background:'rgba(255,255,255,0.1)',padding:'1px 5px',borderRadius:4,fontSize:11}}>firebase.js</code>.</p>
            </div>}
            {fcmStatus==='denied'&&<p style={{fontSize:12,color:'rgba(255,255,255,0.5)',margin:0}}>Notifications blocked. Enable them in browser site settings and refresh.</p>}
            {fcmStatus==='idle'&&<p style={{fontSize:12,color:'rgba(255,255,255,0.45)',margin:0}}>Enable push to send browser notifications when this alert is sent.</p>}
          </div>
          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>setShowA(false)} disabled={aLoad}>Cancel</button>
            <button className="btn btn-md" onClick={saveAlert} disabled={aLoad}
              style={{background:'linear-gradient(135deg,#DC2626,#EF4444)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer',boxShadow:'0 2px 10px rgba(220,38,38,0.30)'}}>
              {aLoad?<><Loader size={14} className="animate-spin"/>Sending...</>:(fcmStatus==='granted'?<><Bell size={14}/>Send Alert + Push</>:<><Bell size={14}/>Send Alert</>)}
            </button>
          </div>
        </ModalCard>
      )}

      {/* ── MODAL: Evacuation Center ── */}
      {showC&&(
        <ModalCard
          title={editC ? 'Edit Evacuation Center' : 'Add Evacuation Center'}
          subtitle={editC ? 'Update center details and capacity' : 'Register a new emergency evacuation center'}
          icon={Home}
          headerGradient="linear-gradient(135deg, #065F46 0%, #10B981 100%)"
          onClose={()=>{setShowC(false);setEditC(null);}}
          maxWidth={500}
        >
          {cErr&&<div style={{display:'flex',alignItems:'center',gap:9,padding:'10px 14px',background:'#FEF2F2',border:'1.5px solid #FECACA',borderRadius:10,fontSize:13,color:'#DC2626',fontWeight:500}}><AlertCircle size={14}/>{cErr}</div>}

          <FG label="Center Name" required hint="Official name of the evacuation center">
            <input className="form-input" value={cF.name} onChange={e=>setCF(p=>({...p,name:e.target.value}))} placeholder="e.g. Barangay Hall Evacuation Center"/>
          </FG>
          <FG label="Location / Address" hint="Street, landmark, or purok">
            <input className="form-input" value={cF.location} onChange={e=>setCF(p=>({...p,location:e.target.value}))} placeholder="e.g. Main Road, Purok 1 near the chapel"/>
          </FG>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Max Capacity" required hint="Maximum number of evacuees">
              <input type="number" className="form-input" value={cF.capacity} onChange={e=>setCF(p=>({...p,capacity:e.target.value}))} min="1" placeholder="e.g. 200"/>
            </FG>
            <div>
              <label className="form-label">Status</label>
              <div style={{display:'flex',flexDirection:'column',gap:6,marginTop:2}}>
                {CENTER_STATUSES.map(s=>{
                  const colors={Standby:{bg:'#F1F5F9',color:'#475569',border:'#CBD5E1'},Active:{bg:'#D1FAE5',color:'#065F46',border:'#6EE7B7'},Full:{bg:'#FEE2E2',color:'#991B1B',border:'#FCA5A5'},Closed:{bg:'#F3F4F6',color:'#6B7280',border:'#D1D5DB'}}[s];
                  return(
                    <button key={s} type="button" onClick={()=>setCF(p=>({...p,status:s}))}
                      style={{padding:'7px 12px',borderRadius:9,border:'2px solid '+(cF.status===s?colors.color:colors.border),background:cF.status===s?colors.bg:'#fff',color:cF.status===s?colors.color:'#64748B',fontSize:12.5,fontWeight:cF.status===s?700:500,cursor:'pointer',textAlign:'left',transition:'all 0.12s'}}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <FG label="Amenities Available" hint="Comma-separated list of available facilities">
            <input className="form-input" value={cF.amenities} onChange={e=>setCF(p=>({...p,amenities:e.target.value}))} placeholder="e.g. Running water, CR, Electricity, Medical area"/>
          </FG>

          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>{setShowC(false);setEditC(null);}} disabled={cLoad}>Cancel</button>
            <button className="btn btn-md" onClick={saveCenter} disabled={cLoad}
              style={{background:'linear-gradient(135deg,#059669,#10B981)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer',boxShadow:'0 2px 10px rgba(5,150,105,0.28)'}}>
              {cLoad?<><Loader size={14} className="animate-spin"/>Saving...</>:<><Save size={14}/>{editC?'Update Center':'Add Center'}</>}
            </button>
          </div>
        </ModalCard>
      )}

      {/* ── MODAL: Update Occupancy ── */}
      {showO&&oC&&(
        <ModalCard
          title="Update Occupancy"
          subtitle={`${oC.name || 'Evacuation Center'}`}
          icon={Users}
          headerGradient="linear-gradient(135deg, #0369A1 0%, #0EA5E9 100%)"
          onClose={()=>{setShowO(false);setOC(null);}}
          maxWidth={380}
        >
          <div style={{background:'#F8FAFC',border:'1.5px solid #F0F4F8',borderRadius:12,padding:'16px 18px'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
              <span style={{fontSize:13,fontWeight:600,color:'#374151'}}>Current capacity</span>
              <span style={{fontSize:13,fontWeight:700,color:'#0F172A'}}>{Number(oV)||0} / {oC.capacity||0}</span>
            </div>
            {(()=>{
              const pct=oC.capacity>0?Math.min(100,Math.round(((Number(oV)||0)/oC.capacity)*100)):0;
              const barClr=pct>=90?'#EF4444':pct>=60?'#F59E0B':'#10B981';
              return(<><div style={{height:10,background:'#E2E8F0',borderRadius:100,overflow:'hidden',marginBottom:6}}><div style={{height:'100%',width:pct+'%',background:barClr,borderRadius:100,transition:'width 0.4s'}}/></div><div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#94A3B8'}}><span>{pct}% full</span><span style={{color:barClr,fontWeight:700}}>{pct>=90?'FULL / CRITICAL':pct>=60?'High occupancy':'Available'}</span></div></>);
            })()}
          </div>
          <FG label={`Number of Evacuees (max ${oC.capacity||0})`} required hint="Current number of people inside the center">
            <input type="number" className="form-input" value={oV} onChange={e=>setOV(e.target.value)} min="0" max={oC.capacity||undefined} style={{fontSize:18,fontWeight:700,textAlign:'center'}}/>
          </FG>
          {Number(oV)>Number(oC.capacity||0)&&(
            <div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 13px',background:'#FEF2F2',border:'1.5px solid #FECACA',borderRadius:10,fontSize:13,color:'#DC2626',fontWeight:600}}>
              <AlertTriangle size={14}/> Exceeds maximum capacity of {oC.capacity}
            </div>
          )}
          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>{setShowO(false);setOC(null);}}>Cancel</button>
            <button className="btn btn-md" onClick={saveOcc} disabled={oLoad} style={{background:'linear-gradient(135deg,#0369A1,#0EA5E9)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer'}}>
              {oLoad?<><Loader size={14} className="animate-spin"/>Saving...</>:<><Save size={14}/>Update</>}
            </button>
          </div>
        </ModalCard>
      )}

      {/* ── MODAL: Vulnerable Resident ── */}
      {showV&&(
        <ModalCard
          title={editV ? "Edit Vulnerable Resident" : "Add Vulnerable Resident"}
          subtitle={editV ? "Update emergency profile" : "Register a resident needing special emergency assistance"}
          icon={Users}
          headerGradient="linear-gradient(135deg, #5B21B6 0%, #8B5CF6 100%)"
          onClose={()=>{setShowV(false);setEditV(null);setResQuery('');setResResults([]);}}
          maxWidth={560}
        >
          {/* ── Resident Linkage Search ── */}
          <div style={{background:'#F5F3FF',border:'1.5px solid #DDD6FE',borderRadius:10,padding:'10px 14px',marginBottom:4}}>
            <div style={{fontSize:12,fontWeight:700,color:'#5B21B6',marginBottom:6,display:'flex',alignItems:'center',gap:6}}>
              <Search size={13}/> Link to Resident Database (optional)
            </div>
            <div style={{position:'relative'}}>
              <input
                className="form-input"
                value={resQuery}
                onChange={e=>handleResSearch(e.target.value)}
                placeholder="Type name to search residents…"
                style={{paddingRight:resSearching?36:12}}
              />
              {resSearching&&<Loader size={14} className="animate-spin" style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',color:'#7c3aed'}}/>}
              {vF.residentId&&!resResults.length&&(
                <div style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',display:'flex',alignItems:'center',gap:4}}>
                  <CheckCircle size={14} color="#059669"/>
                  <span style={{fontSize:11,color:'#059669',fontWeight:600}}>Linked</span>
                  <button style={{background:'none',border:'none',cursor:'pointer',padding:0,marginLeft:2,color:'#94a3b8'}} onClick={()=>{setVF(p=>({...p,residentId:''}));setResQuery('');}} title="Unlink"><X size={12}/></button>
                </div>
              )}
              {resResults.length>0&&(
                <div style={{position:'absolute',top:'100%',left:0,right:0,background:'#fff',border:'1.5px solid #DDD6FE',borderRadius:8,boxShadow:'0 4px 16px rgba(91,33,182,0.12)',zIndex:100,maxHeight:180,overflowY:'auto'}}>
                  {resResults.map(r=>{
                    const fn = `${r.personalInfo?.firstName||''} ${r.personalInfo?.middleName?r.personalInfo.middleName+' ':''} ${r.personalInfo?.lastName||''}`.replace(/\s+/g,' ').trim();
                    return(
                      <div key={r.id} style={{padding:'8px 14px',cursor:'pointer',borderBottom:'1px solid #f1f5f9',display:'flex',justifyContent:'space-between',alignItems:'center'}}
                        onMouseDown={()=>pickResident(r)}>
                        <div>
                          <div style={{fontWeight:600,fontSize:13,color:'#0f172a'}}>{fn}</div>
                          <div style={{fontSize:11,color:'#64748b'}}>{r.address?.purok||''} {r.address?.fullAddress?'· '+r.address.fullAddress:''}</div>
                        </div>
                        <ChevronRight size={13} color="#94a3b8"/>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div style={{fontSize:11,color:'#7c3aed',marginTop:4}}>Linking auto-fills name, purok, and contact from the resident record.</div>
          </div>

          {/* ── Basic Info ── */}
          <FG label="Full Name" required hint="Resident's complete name">
            <input className="form-input" value={vF.name} onChange={e=>setVF(p=>({...p,name:e.target.value,residentId:p.residentId}))} placeholder="e.g. Maria Santos"/>
          </FG>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Purok / Sitio">
              <select className="form-select" value={vF.purok} onChange={e=>setVF(p=>({...p,purok:e.target.value}))}>
                <option value="">Select purok</option>
                {PUROKS.map(p=><option key={p} value={p}>{p}</option>)}
              </select>
            </FG>
            <FG label="Vulnerability Category">
              <select className="form-select" value={vF.category} onChange={e=>setVF(p=>({...p,category:e.target.value}))}>
                {VULN_CATS.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </FG>
          </div>

          {/* Risk Level */}
          <FG label="Risk Level" hint="Overall emergency risk assessment for this resident">
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {RISK_LEVELS.map(r=>{
                const colors={Low:'#166534',Medium:'#854d0e',High:'#9a3412',Critical:'#991b1b'};
                const bgs={Low:'#dcfce7',Medium:'#fef9c3',High:'#ffedd5',Critical:'#fee2e2'};
                const sel = vF.riskLevel===r;
                return <button key={r} type="button"
                  onClick={()=>setVF(p=>({...p,riskLevel:r}))}
                  style={{padding:'5px 14px',borderRadius:20,fontSize:12,fontWeight:600,cursor:'pointer',
                    background:sel?bgs[r]:'#f8fafc',color:sel?colors[r]:'#64748b',
                    border:`1.5px solid ${sel?colors[r]+'60':'#e2e8f0'}`,transition:'all .15s'}}>
                  {r}
                </button>;
              })}
            </div>
          </FG>

          <FG label="Emergency Contact Number" hint="Mobile number for emergency coordination">
            <input className="form-input" value={vF.contact} onChange={e=>setVF(p=>({...p,contact:e.target.value}))} placeholder="09XX XXX XXXX"/>
          </FG>

          {/* ── Medical / Needs Section ── */}
          <div style={{background:'#fef2f2',border:'1.5px solid #fecaca',borderRadius:10,padding:'12px 14px',marginTop:4}}>
            <div style={{fontSize:12,fontWeight:700,color:'#991b1b',marginBottom:10,display:'flex',alignItems:'center',gap:6}}>
              <AlertTriangle size={13}/> Medical & Special Needs
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <FG label="Mobility Aid">
                <select className="form-select" value={vF.mobilityAid||'None'} onChange={e=>setVF(p=>({...p,mobilityAid:e.target.value}))}>
                  {MOBILITY_AIDS.map(m=><option key={m} value={m}>{m}</option>)}
                </select>
              </FG>
              <FG label="Medical Equipment Dependency">
                <select className="form-select" value={vF.medicalEquipment||'None'} onChange={e=>setVF(p=>({...p,medicalEquipment:e.target.value}))}>
                  {MED_EQUIP.map(m=><option key={m} value={m}>{m}</option>)}
                </select>
              </FG>
            </div>
            <FG label="Current Medications" hint="List medications if any (separate with commas)">
              <input className="form-input" value={vF.medications||''} onChange={e=>setVF(p=>({...p,medications:e.target.value}))} placeholder="e.g. Metformin, Amlodipine, Insulin"/>
            </FG>
            <FG label="Attending Physician / Health Facility" hint="For coordination during evacuation">
              <input className="form-input" value={vF.attendingPhysician||''} onChange={e=>setVF(p=>({...p,attendingPhysician:e.target.value}))} placeholder="e.g. Dr. Reyes – Davao City Health Center"/>
            </FG>
          </div>

          <FG label="Additional Notes" hint="Mobility issues, required assistance, hazards near residence, etc.">
            <textarea className="form-textarea" rows={3} value={vF.notes} onChange={e=>setVF(p=>({...p,notes:e.target.value}))} placeholder="e.g. Lives alone on 2nd floor, no caregiver, needs help during evacuation…"/>
          </FG>

          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>{setShowV(false);setEditV(null);setResQuery('');setResResults([]);}} disabled={vLoad}>Cancel</button>
            <button className="btn btn-md" onClick={saveVuln} disabled={vLoad||!vF.name.trim()}
              style={{background:'linear-gradient(135deg,#5B21B6,#8B5CF6)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer',boxShadow:'0 2px 10px rgba(91,33,182,0.25)',opacity:!vF.name.trim()?0.5:1}}>
              {vLoad?<><Loader size={14} className="animate-spin"/>Saving...</>:<><Save size={14}/>{editV?'Update Profile':'Save Profile'}</>}
            </button>
          </div>
        </ModalCard>
      )}

      {/* ── MODAL: Damage Report ── */}
      {showD&&(
        <ModalCard
          title="Log Damage Report"
          subtitle="Record infrastructure or property damage after a disaster"
          icon={ClipboardList}
          headerGradient="linear-gradient(135deg, #92400E 0%, #F59E0B 100%)"
          onClose={()=>setShowD(false)}
          maxWidth={520}
        >
          {/* Severity visual selector */}
          <div>
            <label className="form-label">Severity <span style={{color:'#EF4444'}}>*</span></label>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8}}>
              {[
                {val:'Minor',      label:'Minor',      desc:'Repairable',   color:'#2563EB', bg:'#EFF6FF', border:'#BFDBFE'},
                {val:'Moderate',   label:'Moderate',   desc:'Significant',  color:'#D97706', bg:'#FFFBEB', border:'#FDE68A'},
                {val:'Severe',     label:'Severe',     desc:'Major damage', color:'#DC2626', bg:'#FEF2F2', border:'#FECACA'},
                {val:'Total Loss', label:'Total Loss', desc:'Destroyed',    color:'#7C3AED', bg:'#F5F3FF', border:'#DDD6FE'},
              ].map(s=>(
                <button key={s.val} type="button" onClick={()=>setDF(p=>({...p,severity:s.val}))}
                  style={{padding:'9px 6px',borderRadius:10,border:'2px solid '+(dF.severity===s.val?s.color:s.border),background:dF.severity===s.val?s.bg:'#fff',cursor:'pointer',textAlign:'center',transition:'all 0.15s',boxShadow:dF.severity===s.val?`0 0 0 3px ${s.color}22`:'none'}}>
                  <div style={{fontSize:12,fontWeight:700,color:dF.severity===s.val?s.color:'#374151',marginBottom:2}}>{s.label}</div>
                  <div style={{fontSize:10.5,color:'#94A3B8'}}>{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Damage Type" required>
              <select className="form-select" value={dF.type} onChange={e=>setDF(p=>({...p,type:e.target.value}))}>
                {DAMAGE_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </FG>
            <FG label="Exact Location" required hint="Street, purok, landmark">
              <input className="form-input" value={dF.location} onChange={e=>setDF(p=>({...p,location:e.target.value}))} placeholder="e.g. Purok 3, near the bridge"/>
            </FG>
          </div>
          <FG label="Description" hint="Describe the extent and nature of the damage">
            <textarea className="form-textarea" rows={3} value={dF.description} onChange={e=>setDF(p=>({...p,description:e.target.value}))} placeholder="Describe what was damaged, how it happened, and current condition..."/>
          </FG>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Affected Families" hint="Number of families impacted">
              <input type="number" className="form-input" value={dF.affectedFamilies} onChange={e=>setDF(p=>({...p,affectedFamilies:e.target.value}))} min="0" placeholder="0"/>
            </FG>
            <FG label="Estimated Cost (₱)" hint="Rough repair/replacement cost">
              <input type="number" className="form-input" value={dF.estimatedCost} onChange={e=>setDF(p=>({...p,estimatedCost:e.target.value}))} min="0" placeholder="0"/>
            </FG>
          </div>
          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>setShowD(false)} disabled={dLoad}>Cancel</button>
            <button className="btn btn-md" onClick={saveDmg} disabled={dLoad||!dF.location.trim()}
              style={{background:'linear-gradient(135deg,#92400E,#F59E0B)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer',boxShadow:'0 2px 10px rgba(217,119,6,0.28)',opacity:!dF.location.trim()?0.5:1}}>
              {dLoad?<><Loader size={14} className="animate-spin"/>Saving...</>:<><FileText size={14}/>Submit Report</>}
            </button>
          </div>
        </ModalCard>
      )}

      {/* ── MODAL: Incident Task ── */}
      {showT&&(
        <ModalCard
          title={editT ? 'Edit Task' : 'Assign Emergency Task'}
          subtitle={editT ? 'Update task details and reassign' : 'Delegate a response task to a team member'}
          icon={Shield}
          headerGradient="linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%)"
          onClose={()=>{setShowT(false);setEditT(null);}}
          maxWidth={540}
        >
          <FG label="Task Description" required hint="Be specific about what needs to be done">
            <input className="form-input" value={tF.title} onChange={e=>setTF(p=>({...p,title:e.target.value}))} placeholder="e.g. Distribute relief goods to Purok 3"/>
          </FG>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Assigned To" hint="Person responsible">
              <input className="form-input" value={tF.assignedTo} onChange={e=>setTF(p=>({...p,assignedTo:e.target.value}))} placeholder="e.g. Kagawad Santos"/>
            </FG>
            <FG label="Role / Position">
              <input className="form-input" value={tF.role||''} onChange={e=>setTF(p=>({...p,role:e.target.value}))} placeholder="e.g. Purok Leader, BHW"/>
            </FG>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <FG label="Purok / Area">
              <select className="form-select" value={tF.purok||''} onChange={e=>setTF(p=>({...p,purok:e.target.value}))}>
                <option value="">Select area...</option>
                {PUROKS.map(p=><option key={p}>{p}</option>)}
              </select>
            </FG>
            <FG label="Category">
              <select className="form-select" value={tF.category||'General'} onChange={e=>setTF(p=>({...p,category:e.target.value}))}>
                {['General','Medical','Search & Rescue','Logistics','Security','Communication','Construction'].map(c=><option key={c}>{c}</option>)}
              </select>
            </FG>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div>
              <label className="form-label">Priority</label>
              <div style={{display:'flex',gap:6,marginTop:2}}>
                {[
                  {val:'High',color:'#DC2626',bg:'#FEF2F2',border:'#FECACA'},
                  {val:'Medium',color:'#D97706',bg:'#FFFBEB',border:'#FDE68A'},
                  {val:'Low',color:'#059669',bg:'#ECFDF5',border:'#A7F3D0'},
                ].map(p=>(
                  <button key={p.val} type="button" onClick={()=>setTF(f=>({...f,priority:p.val}))}
                    style={{flex:1,padding:'8px 4px',borderRadius:9,border:'2px solid '+(tF.priority===p.val?p.color:p.border),background:tF.priority===p.val?p.bg:'#fff',color:tF.priority===p.val?p.color:'#64748B',fontSize:12,fontWeight:tF.priority===p.val?700:500,cursor:'pointer',transition:'all 0.12s'}}>
                    {p.val}
                  </button>
                ))}
              </div>
            </div>
            <FG label="Status">
              <select className="form-select" value={tF.status||'Pending'} onChange={e=>setTF(p=>({...p,status:e.target.value}))}>
                {['Pending','In Progress','Done'].map(s=><option key={s}>{s}</option>)}
              </select>
            </FG>
          </div>
          <FG label="Deadline" hint="Optional">
            <input type="date" className="form-input" value={tF.deadline||''} onChange={e=>setTF(p=>({...p,deadline:e.target.value}))}/>
          </FG>
          <FG label="Instructions / Notes" hint="Step-by-step directions, contacts, resources needed">
            <textarea className="form-textarea" rows={3} value={tF.notes} onChange={e=>setTF(p=>({...p,notes:e.target.value}))} placeholder="e.g. Coordinate with Purok Leader Reyes. Bring the manifold form."/>
          </FG>
          <div style={{display:'flex',justifyContent:'flex-end',gap:10,paddingTop:4,borderTop:'1.5px solid #F0F4F8',marginTop:4}}>
            <button className="btn btn-secondary btn-md" onClick={()=>{setShowT(false);setEditT(null);}} disabled={tLoad}>Cancel</button>
            <button className="btn btn-md" onClick={saveTask} disabled={tLoad||!tF.title.trim()}
              style={{background:'linear-gradient(135deg,#1E3A8A,#3B82F6)',color:'#fff',border:'none',display:'flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,fontSize:14,fontWeight:600,cursor:'pointer',opacity:!tF.title.trim()?0.5:1}}>
              {tLoad?<><Loader size={14} className="animate-spin"/>{editT?'Updating...':'Assigning...'}</>:<><ChevronRight size={14}/>{editT?'Update Task':'Assign Task'}</>}
            </button>
          </div>
        </ModalCard>
      )}

      {/* REHAB */}
      {tab==='receipt'  && <AlertReceiptTab alerts={alerts} PUROKS={PUROKS} />}
      {tab==='dispatch' && <DispatchLogTab PUROKS={PUROKS} />}
      {tab==='rehab'&&(<RehabTab/>)}

      <style>{`@keyframes drrmPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(1.4)}}`}</style>
    </div>
  );
          {/* FCM Push Notification Panel */}
          <div style={{background:'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)',borderRadius:14,padding:'16px 18px',display:'flex',flexDirection:'column',gap:10}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:36,height:36,borderRadius:9,background:'rgba(255,255,255,0.12)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <Bell size={17} color="#fff"/>
              </div>
              <div style={{flex:1}}>
                <p style={{fontSize:13.5,fontWeight:700,color:'#fff',margin:0}}>Push Notification</p>
                <p style={{fontSize:11.5,color:'rgba(255,255,255,0.6)',margin:'2px 0 0'}}>Send browser push alerts to subscribed devices</p>
              </div>
              {fcmStatus==='idle'&&<button onClick={requestFcmPermission} style={{display:'flex',alignItems:'center',gap:6,padding:'7px 14px',borderRadius:8,border:'1.5px solid rgba(255,255,255,0.25)',background:'rgba(255,255,255,0.1)',color:'#fff',fontSize:12.5,fontWeight:600,cursor:'pointer',fontFamily:'inherit',whiteSpace:'nowrap'}}>Enable Push</button>}
              {fcmStatus==='requesting'&&<span style={{fontSize:12,color:'rgba(255,255,255,0.7)',display:'flex',alignItems:'center',gap:5}}><Loader size={13} className="animate-spin"/> Requesting...</span>}
              {fcmStatus==='granted'&&<span style={{display:'flex',alignItems:'center',gap:6,fontSize:12.5,fontWeight:700,color:'#4ade80',padding:'5px 12px',borderRadius:999,background:'rgba(74,222,128,0.15)'}}><CheckCircle size={13}/> Push Active</span>}
              {fcmStatus==='denied'&&<span style={{display:'flex',alignItems:'center',gap:6,fontSize:12.5,color:'#fca5a5',padding:'5px 10px',borderRadius:999,background:'rgba(252,165,165,0.1)'}}><X size={12}/> Blocked in browser</span>}
              {fcmStatus==='unsupported'&&<span style={{fontSize:12,color:'rgba(255,255,255,0.5)'}}>Not supported</span>}
            </div>
            {fcmStatus==='granted'&&<div style={{display:'flex',alignItems:'flex-start',gap:8,padding:'10px 14px',background:'rgba(74,222,128,0.1)',border:'1px solid rgba(74,222,128,0.2)',borderRadius:10}}>
              <CheckCircle size={14} color="#4ade80" style={{flexShrink:0,marginTop:2}}/>
              <p style={{fontSize:12,color:'rgba(255,255,255,0.8)',margin:0,lineHeight:1.55}}>Browser push enabled on this device. Clicking <strong style={{color:'#fff'}}>Send Alert</strong> will trigger an immediate browser notification. For server-wide FCM push to all residents, configure your VAPID key in <code style={{background:'rgba(255,255,255,0.1)',padding:'1px 6px',borderRadius:4,fontSize:11}}>firebase.js</code>.</p>
            </div>}
            {fcmStatus==='denied'&&<p style={{fontSize:12,color:'rgba(255,255,255,0.55)',margin:0}}>Notifications are blocked. Enable them in browser site settings, then refresh the page.</p>}
            {fcmStatus==='idle'&&<p style={{fontSize:12,color:'rgba(255,255,255,0.45)',margin:0}}>Click "Enable Push" to allow browser notifications when this alert is sent.</p>}
          </div>
}