// src/pages/Residents.jsx
// ── COMPLETED: Filter modal ✅ | Household wired ✅ | Analytics tab ✅
//              Status change modal ✅ | Purok breakdown ✅ | All filters live ✅
import React, { useState, useEffect, useRef } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import ResidentFormModal from '../components/residents/ResidentFormModal';
import ResidentViewModal from '../components/residents/ResidentViewModal';
import HouseholdModal from '../components/residents/HouseholdModal';
import { exportResidentsToCSV, parseResidentsCSV } from '../utils/csvExport';
import { addResident } from '../services/residentsService';
import { useAuth } from '../hooks/useAuth';
import {
  Users, UserCheck, Vote, Plus, Filter, Download, Upload,
  ChevronRight, Loader, AlertCircle, X, Eye, Edit,
  Trash2, Home, CheckCircle, FileText, BarChart2,
  RefreshCw, MapPin, Briefcase, Activity,
} from 'lucide-react';
import { useResidents } from '../hooks/useResidents';

// ── helpers ───────────────────────────────────────────────────────────────────
const statusStyle = (s) => ({
  Active:     { bg: '#d1fae5', color: '#065f46' },
  Inactive:   { bg: '#f3f4f6', color: '#374151' },
  Deceased:   { bg: '#fee2e2', color: '#991b1b' },
  'Moved Out':{ bg: '#fef3c7', color: '#92400e' },
}[s] || { bg: '#d1fae5', color: '#065f46' });

const PUROKS = [
  'Purok 1','Purok 2','Purok 3','Purok 4','Purok 5',
  'Purok 6','Purok 7','Purok 8','Purok 9','Purok 10',
];

// ── FILTER MODAL ──────────────────────────────────────────────────────────────
const FilterModal = ({ open, onClose, onApply, initial }) => {
  const [f, setF] = useState(initial || {
    purok: '', gender: '', civilStatus: '', employmentStatus: '',
    ageMin: '', ageMax: '', isVoter: false, isPWD: false,
    isSeniorCitizen: false, is4Ps: false, isIndigent: false, isOFW: false,
    status: '',
  });

  if (!open) return null;

  const clearAll = () => {
    const empty = {
      purok: '', gender: '', civilStatus: '', employmentStatus: '',
      ageMin: '', ageMax: '', isVoter: false, isPWD: false,
      isSeniorCitizen: false, is4Ps: false, isIndigent: false, isOFW: false,
      status: '',
    };
    setF(empty);
    onApply(empty);
    onClose();
  };

  const flagChk = (name, label) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '8px 12px', borderRadius: 8, background: f[name] ? '#eff6ff' : '#f8fafc', border: `1.5px solid ${f[name] ? '#bfdbfe' : '#e2e8f0'}`, fontSize: 13, fontWeight: f[name] ? 600 : 400, color: f[name] ? '#1d4ed8' : '#374151' }}>
      <input type="checkbox" checked={f[name]} onChange={e => setF(p => ({ ...p, [name]: e.target.checked }))} style={{ width: 14, height: 14 }} />
      {label}
    </label>
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title"><Filter size={18} style={{ marginRight: 8 }} />Filter Residents</h3>
          <button className="btn-icon" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Location */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Purok</label>
            <select className="form-select" value={f.purok} onChange={e => setF(p => ({ ...p, purok: e.target.value }))}>
              <option value="">All Puroks</option>
              {PUROKS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Demographics */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Gender</label>
              <select className="form-select" value={f.gender} onChange={e => setF(p => ({ ...p, gender: e.target.value }))}>
                <option value="">All</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Civil Status</label>
              <select className="form-select" value={f.civilStatus} onChange={e => setF(p => ({ ...p, civilStatus: e.target.value }))}>
                <option value="">All</option>
                {['Single','Married','Widowed','Separated','Annulled'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Age range */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Min Age</label>
              <input type="number" className="form-input" value={f.ageMin} min={0} max={120}
                onChange={e => setF(p => ({ ...p, ageMin: e.target.value }))} placeholder="e.g. 18" />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Max Age</label>
              <input type="number" className="form-input" value={f.ageMax} min={0} max={120}
                onChange={e => setF(p => ({ ...p, ageMax: e.target.value }))} placeholder="e.g. 60" />
            </div>
          </div>

          {/* Employment */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Employment Status</label>
            <select className="form-select" value={f.employmentStatus} onChange={e => setF(p => ({ ...p, employmentStatus: e.target.value }))}>
              <option value="">All</option>
              {['Employed','Unemployed','Self-employed','Student','Retired','OFW'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Record Status */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Record Status</label>
            <select className="form-select" value={f.status} onChange={e => setF(p => ({ ...p, status: e.target.value }))}>
              <option value="">All Statuses</option>
              {['Active','Inactive','Deceased','Moved Out'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Special flags */}
          <div>
            <label className="form-label" style={{ marginBottom: 8 }}>Special Status</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {flagChk('isVoter',        'Registered Voter')}
              {flagChk('isPWD',          'PWD')}
              {flagChk('isSeniorCitizen','Senior Citizen')}
              {flagChk('is4Ps',          '4Ps Beneficiary')}
              {flagChk('isIndigent',     'Indigent')}
              {flagChk('isOFW',          'OFW')}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={clearAll}>Clear All</button>
          <button className="btn btn-primary" onClick={() => { onApply(f); onClose(); }}>Apply Filters</button>
        </div>
      </div>
    </div>
  );
};

// ── STATUS CHANGE MODAL ───────────────────────────────────────────────────────
const StatusModal = ({ resident, open, onClose, onConfirm, loading }) => {
  const [status, setStatus] = useState('');
  useEffect(() => { if (open) setStatus(resident?.systemInfo?.status || 'Active'); }, [open, resident]);
  if (!open || !resident) return null;
  const name = `${resident.personalInfo.firstName} ${resident.personalInfo.lastName}`;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title"><Activity size={18} style={{ marginRight: 8 }} />Change Status</h3>
          <button className="btn-icon" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <p style={{ margin: '0 0 14px', fontSize: 14, color: '#374151' }}>
            Changing status for <strong>{name}</strong>
          </p>
          <div className="form-group">
            <label className="form-label">New Status</label>
            <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
              {['Active','Inactive','Deceased','Moved Out'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onConfirm(status)} disabled={loading}>
            {loading ? <><Loader size={14} className="animate-spin" />Saving…</> : 'Save Status'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── ANALYTICS TAB ─────────────────────────────────────────────────────────────
const AnalyticsTab = ({ stats }) => {
  if (!stats) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
      <BarChart2 size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
      <p>Loading analytics…</p>
    </div>
  );

  const puroks = Object.entries(stats.byPurok || {}).sort((a, b) => b[1] - a[1]);
  const civil  = Object.entries(stats.byCivilStatus || {}).sort((a, b) => b[1] - a[1]);
  const employ = Object.entries(stats.byEmploymentStatus || {}).sort((a, b) => b[1] - a[1]);
  const maxPurok = Math.max(...puroks.map(([,v]) => v), 1);

  const Bar = ({ label, value, max, color = '#3b82f6' }) => (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: '#374151', fontWeight: 500 }}>{label}</span>
        <span style={{ color: '#64748b' }}>{value}</span>
      </div>
      <div style={{ height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${(value / max) * 100}%`, background: color, borderRadius: 4, transition: 'width 0.5s' }} />
      </div>
    </div>
  );

  const Pill = ({ label, value, bg, color }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 10px', background: bg, borderRadius: 12, border: `1px solid ${color}22` }}>
      <span style={{ fontSize: 22, fontWeight: 800, color }}>{value?.toLocaleString() || 0}</span>
      <span style={{ fontSize: 11, color, fontWeight: 600, textAlign: 'center', marginTop: 2 }}>{label}</span>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Summary pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Pill label="Total Residents" value={stats.total}        bg="#eff6ff" color="#2563eb" />
        <Pill label="Male"            value={stats.male}         bg="#f0fdf4" color="#16a34a" />
        <Pill label="Female"          value={stats.female}       bg="#fdf4ff" color="#9333ea" />
        <Pill label="Voters"          value={stats.voters}       bg="#fef3c7" color="#d97706" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Pill label="Senior Citizens" value={stats.seniorCitizens} bg="#ede9fe" color="#7c3aed" />
        <Pill label="PWD"             value={stats.pwd}            bg="#fff7ed" color="#ea580c" />
        <Pill label="4Ps"             value={stats.fourPs}         bg="#f0fdf4" color="#15803d" />
        <Pill label="Indigent"        value={stats.indigent}       bg="#fffbeb" color="#92400e" />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>

        {/* By Purok */}
        <div style={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: 14, padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <MapPin size={15} color="#3b82f6" />
            <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>By Purok</span>
          </div>
          {puroks.length === 0 ? <p style={{ fontSize: 12, color: '#94a3b8' }}>No data</p>
            : puroks.map(([label, val]) => (
              <Bar key={label} label={label} value={val} max={maxPurok} color="#3b82f6" />
            ))}
        </div>

        {/* By Civil Status */}
        <div style={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: 14, padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Users size={15} color="#8b5cf6" />
            <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>Civil Status</span>
          </div>
          {civil.length === 0 ? <p style={{ fontSize: 12, color: '#94a3b8' }}>No data</p>
            : civil.map(([label, val]) => {
              const max = Math.max(...civil.map(([,v]) => v), 1);
              return <Bar key={label} label={label} value={val} max={max} color="#8b5cf6" />;
            })}
        </div>

        {/* By Employment */}
        <div style={{ background: '#fff', border: '1px solid #f1f5f9', borderRadius: 14, padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Briefcase size={15} color="#10b981" />
            <span style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>Employment</span>
          </div>
          {employ.length === 0 ? <p style={{ fontSize: 12, color: '#94a3b8' }}>No data</p>
            : employ.map(([label, val]) => {
              const max = Math.max(...employ.map(([,v]) => v), 1);
              return <Bar key={label} label={label} value={val} max={max} color="#10b981" />;
            })}
        </div>
      </div>
    </div>
  );
};

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
const Residents = () => {
  const {
    residents, loading, error, stats, hasMore,
    loadResidents, loadMore, search, loadByCategory,
    loadStatistics, remove, changeStatus, clearError,
  } = useResidents();

  const { currentUser } = useAuth();
  const fileInputRef = useRef();

  const [activeSection, setActiveSection]   = useState('residents');
  const [searchQuery, setSearchQuery]       = useState('');
  const [activeFilter, setActiveFilter]     = useState('all');
  const [filterParams, setFilterParams]     = useState({});
  const [showAddModal, setShowAddModal]     = useState(false);
  const [showViewModal, setShowViewModal]   = useState(false);
  const [showHouseholdModal, setShowHouseholdModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [viewingResident, setViewingResident] = useState(null);
  const [statusTarget, setStatusTarget]     = useState(null);
  const [statusLoading, setStatusLoading]   = useState(false);

  // Import state
  const [importing, setImporting]     = useState(false);
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    loadResidents(15, true);
    loadStatistics();
  }, []);

  const filterButtons = [
    { id: 'all',    label: 'All Residents',   icon: Users     },
    { id: 'senior', label: 'Senior Citizens', icon: UserCheck },
    { id: 'pwd',    label: 'PWD',             icon: Users     },
    { id: 'voters', label: 'Voters',          icon: Vote      },
  ];

  const handleFilterChange = async (filterId) => {
    setActiveFilter(filterId);
    if (filterId === 'all') await loadResidents(15, true);
    else await loadByCategory(filterId);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    clearTimeout(window.searchTimeout);
    if (!value.trim()) loadResidents(15, true);
    else window.searchTimeout = setTimeout(() => search(value), 400);
  };

  // ── Apply advanced filters (client-side post-fetch) ──────────
  const applyFilters = async (f) => {
    setFilterParams(f);
    await loadResidents(200, true);
  };

  // ── FIX: filter(Boolean) guards against null entries in the array ──
  const clientFilter = (list) => {
    let r = list.filter(Boolean);
    if (filterParams.purok)            r = r.filter(x => x.address?.purok === filterParams.purok);
    if (filterParams.gender)           r = r.filter(x => x.personalInfo?.gender === filterParams.gender);
    if (filterParams.civilStatus)      r = r.filter(x => x.personalInfo?.civilStatus === filterParams.civilStatus);
    if (filterParams.employmentStatus) r = r.filter(x => x.employment?.status === filterParams.employmentStatus);
    if (filterParams.status)           r = r.filter(x => x.systemInfo?.status === filterParams.status);
    if (filterParams.ageMin)           r = r.filter(x => (x.personalInfo?.age || 0) >= Number(filterParams.ageMin));
    if (filterParams.ageMax)           r = r.filter(x => (x.personalInfo?.age || 0) <= Number(filterParams.ageMax));
    if (filterParams.isVoter)          r = r.filter(x => x.statusFlags?.isVoter);
    if (filterParams.isPWD)            r = r.filter(x => x.statusFlags?.isPWD);
    if (filterParams.isSeniorCitizen)  r = r.filter(x => x.statusFlags?.isSeniorCitizen);
    if (filterParams.is4Ps)            r = r.filter(x => x.statusFlags?.is4Ps);
    if (filterParams.isIndigent)       r = r.filter(x => x.statusFlags?.isIndigent);
    if (filterParams.isOFW)            r = r.filter(x => x.statusFlags?.isOFW);
    return r;
  };

  const displayedResidents = clientFilter(residents);
  const hasActiveFilter    = Object.values(filterParams).some(v => v !== '' && v !== false);

  const handleView = (r) => { setViewingResident(r); setShowViewModal(true); };
  const handleEdit = (r) => { setEditingResident(r); setShowAddModal(true); };

  const handleDelete = async (r) => {
    const name = `${r.personalInfo.firstName} ${r.personalInfo.lastName}`;
    if (window.confirm(`Deactivate ${name}? They will be marked as Inactive.`)) {
      const result = await remove(r.id);
      if (result.success) loadStatistics();
      else alert('Failed: ' + result.error);
    }
  };

  const handleStatusChange = (r) => { setStatusTarget(r); setShowStatusModal(true); };

  const handleStatusConfirm = async (newStatus) => {
    if (!statusTarget) return;
    setStatusLoading(true);
    const result = await changeStatus(statusTarget.id, newStatus);
    setStatusLoading(false);
    if (result.success) { setShowStatusModal(false); setStatusTarget(null); loadStatistics(); }
    else alert('Error: ' + result.error);
  };

  const handleModalClose   = () => { setShowAddModal(false); setEditingResident(null); };
  const handleModalSuccess = () => { handleModalClose(); loadResidents(15, true); loadStatistics(); };

  // ── CSV Export ──
  const handleExport = () => {
    if (displayedResidents.length === 0) { alert('No residents to export.'); return; }
    exportResidentsToCSV(displayedResidents);
  };

  // ── CSV Import ──
  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true); setImportResult(null);
    const text = await file.text();
    const { data, errors } = parseResidentsCSV(text);
    let imported = 0;
    const userId = currentUser?.uid || null;
    for (const row of data) {
      const flat = {
        // Personal
        ...row.personalInfo,
        // Contact
        ...row.contactInfo,
        // Address
        ...row.address,
        latitude:  row.address?.coordinates?.latitude  || null,
        longitude: row.address?.coordinates?.longitude || null,
        // Status flags
        ...row.statusFlags,
        // Employment
        employmentStatus: row.employment?.employmentStatus || '',
        occupation:       row.employment?.occupation       || '',
        employer:         row.employment?.employer         || '',
        monthlyIncome:    row.employment?.monthlyIncome    || 0,
        // Emergency contact
        emergencyContactName:         row.emergencyContact?.name          || '',
        emergencyContactRelationship: row.emergencyContact?.relationship  || '',
        emergencyContactNumber:       row.emergencyContact?.contactNumber || '',
        // System
        status: row.systemInfo?.status || 'Active',
      };
      const result = await addResident(flat, userId);
      if (result.success) imported++;
      else errors.push(`Failed: ${row.personalInfo?.firstName} ${row.personalInfo?.lastName}: ${result.error}`);
    }
    setImportResult({ imported, errors });
    setImporting(false);
    fileInputRef.current.value = '';
    loadResidents(15, true);
    loadStatistics();
  };

  const getFullName = (p) =>
    `${p.firstName}${p.middleName ? ' ' + p.middleName : ''} ${p.lastName}${p.suffix ? ' ' + p.suffix : ''}`.trim();

  // ── FIX: safe access on firstName/lastName in case they are null/undefined ──
  const getAvatar = (r) => {
    if (r.documents?.profilePhoto) return r.documents.profilePhoto;
    const first = r.personalInfo?.firstName?.[0] || '?';
    const last  = r.personalInfo?.lastName?.[0]  || '?';
    return `https://ui-avatars.com/api/?name=${first}${last}&background=3b82f6&color=fff&size=80`;
  };

  const removePill = (key) => {
    const next = { ...filterParams, [key]: typeof filterParams[key] === 'boolean' ? false : '' };
    setFilterParams(next);
  };

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Residents &amp; Households</h1>
          <p className="page-subtitle">Manage all resident records and household units</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-md" onClick={() => setShowHouseholdModal(true)}>
            <Home size={18} /> Households
          </button>
          <button className="btn btn-primary btn-md" onClick={() => { setEditingResident(null); setShowAddModal(true); }}>
            <Plus size={18} /> Add Resident
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 12, padding: 16, marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertCircle size={20} color="#dc2626" />
            <span style={{ color: '#991b1b', fontWeight: 500 }}>{error}</span>
          </div>
          <button onClick={clearError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}><X size={18} /></button>
        </div>
      )}

      {/* Import result */}
      {importResult && (
        <div style={{
          background: importResult.errors.length > 0 ? '#fffbeb' : '#f0fdf4',
          border: `1px solid ${importResult.errors.length > 0 ? '#fde68a' : '#bbf7d0'}`,
          borderRadius: 12, padding: '14px 18px', marginBottom: 20,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: importResult.errors.length > 0 ? 8 : 0 }}>
            <CheckCircle size={16} color={importResult.errors.length > 0 ? '#d97706' : '#16a34a'} />
            <span style={{ fontWeight: 600, fontSize: 14, color: importResult.errors.length > 0 ? '#92400e' : '#166534' }}>
              Imported {importResult.imported} resident{importResult.imported !== 1 ? 's' : ''} successfully
              {importResult.errors.length > 0 ? `, ${importResult.errors.length} skipped` : ''}
            </span>
            <button onClick={() => setImportResult(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}><X size={15} /></button>
          </div>
          {importResult.errors.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12, color: '#92400e' }}>
              {importResult.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
              {importResult.errors.length > 5 && <li>…and {importResult.errors.length - 5} more</li>}
            </ul>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <StatCard title="Total Residents"   value={stats?.total?.toLocaleString()          || '0'} icon={Users}     iconBg="icon-bg-primary"
          badge={stats ? `${stats.male || 0} Male / ${stats.female || 0} Female` : 'Loading…'} badgeColor="badge-success" />
        <StatCard title="Senior Citizens"   value={stats?.seniorCitizens?.toLocaleString() || '0'} icon={UserCheck} iconBg="icon-bg-secondary"
          badge={stats?.total ? `${((stats.seniorCitizens/stats.total)*100).toFixed(1)}% of total` : '0%'} badgeColor="badge-gray" />
        <StatCard title="PWD Residents"     value={stats?.pwd?.toLocaleString()            || '0'} icon={Users}     iconBg="icon-bg-warning"
          badge={stats?.total ? `${((stats.pwd/stats.total)*100).toFixed(1)}% of total` : '0%'} badgeColor="badge-gray" />
        <StatCard title="Registered Voters" value={stats?.voters?.toLocaleString()         || '0'} icon={Vote}      iconBg="icon-bg-success"
          badge={stats?.total ? `${((stats.voters/stats.total)*100).toFixed(1)}% of total` : '0%'} badgeColor="badge-gray" />
      </div>

      {/* Section toggle */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: '#f1f5f9', borderRadius: 12, padding: 4, width: 'fit-content' }}>
        {[
          { id: 'residents', label: 'Resident Records', icon: Users },
          { id: 'analytics', label: 'Analytics',        icon: BarChart2 },
        ].map(s => {
          const Icon = s.icon;
          return (
            <button key={s.id} onClick={() => setActiveSection(s.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: activeSection === s.id ? '#fff' : 'transparent', color: activeSection === s.id ? '#0f172a' : '#64748b', boxShadow: activeSection === s.id ? '0 1px 4px rgba(0,0,0,.08)' : 'none', transition: 'all .15s' }}>
              <Icon size={15} />{s.label}
            </button>
          );
        })}
      </div>

      {/* ── ANALYTICS TAB ── */}
      {activeSection === 'analytics' && (
        <div className="data-table-card" style={{ padding: 24 }}>
          <AnalyticsTab stats={stats} />
        </div>
      )}

      {/* ── RESIDENTS TAB ── */}
      {activeSection === 'residents' && (
        <>
          {/* Filters bar */}
          <div className="filters-section">
            <div className="filter-buttons-group">
              {filterButtons.map(btn => {
                const Icon = btn.icon;
                return (
                  <button key={btn.id} onClick={() => handleFilterChange(btn.id)} disabled={loading}
                    className={`filter-btn ${activeFilter === btn.id ? 'active' : ''}`}>
                    <Icon size={16} strokeWidth={1.5} />{btn.label}
                  </button>
                );
              })}
            </div>
            <div className="action-buttons-group">
              <SearchBar
                value={searchQuery}
                onChange={handleSearch}
                onClear={() => { setSearchQuery(''); loadResidents(15, true); }}
                placeholder="Search name, address, contact…"
                disabled={loading}
                style={{ minWidth: 280 }}
              />

              <button className="btn btn-secondary btn-md" disabled={loading}
                onClick={() => setShowFilterModal(true)} style={{ position: 'relative' }}>
                <Filter size={16} />Filter
                {hasActiveFilter && (
                  <span style={{ position: 'absolute', top: -4, right: -4, width: 10, height: 10, background: '#3b82f6', borderRadius: '50%', border: '2px solid #fff' }} />
                )}
              </button>

              <button className="btn btn-secondary btn-md" disabled={importing}
                onClick={() => fileInputRef.current?.click()}>
                {importing ? <><Loader size={15} className="animate-spin" />Importing…</> : <><Upload size={15} />Import CSV</>}
              </button>
              <input ref={fileInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImportFile} />

              <button className="btn btn-secondary btn-md" disabled={loading || displayedResidents.length === 0}
                onClick={handleExport}>
                <Download size={16} />Export CSV
              </button>
            </div>
          </div>

          {/* Active filter pills */}
          {hasActiveFilter && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              {filterParams.purok            && <FilterPill label={filterParams.purok}            onRemove={() => removePill('purok')} />}
              {filterParams.gender           && <FilterPill label={filterParams.gender}           onRemove={() => removePill('gender')} />}
              {filterParams.civilStatus      && <FilterPill label={filterParams.civilStatus}      onRemove={() => removePill('civilStatus')} />}
              {filterParams.employmentStatus && <FilterPill label={filterParams.employmentStatus} onRemove={() => removePill('employmentStatus')} />}
              {filterParams.status           && <FilterPill label={filterParams.status}           onRemove={() => removePill('status')} />}
              {filterParams.ageMin           && <FilterPill label={`Age ≥ ${filterParams.ageMin}`} onRemove={() => removePill('ageMin')} />}
              {filterParams.ageMax           && <FilterPill label={`Age ≤ ${filterParams.ageMax}`} onRemove={() => removePill('ageMax')} />}
              {filterParams.isVoter          && <FilterPill label="Voter"          onRemove={() => removePill('isVoter')} />}
              {filterParams.isPWD            && <FilterPill label="PWD"            onRemove={() => removePill('isPWD')} />}
              {filterParams.isSeniorCitizen  && <FilterPill label="Senior"         onRemove={() => removePill('isSeniorCitizen')} />}
              {filterParams.is4Ps            && <FilterPill label="4Ps"            onRemove={() => removePill('is4Ps')} />}
              {filterParams.isIndigent       && <FilterPill label="Indigent"       onRemove={() => removePill('isIndigent')} />}
              {filterParams.isOFW            && <FilterPill label="OFW"            onRemove={() => removePill('isOFW')} />}
              <button onClick={() => setFilterParams({})}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', background: 'none', border: '1px dashed #cbd5e1', borderRadius: 20, fontSize: 12, cursor: 'pointer', color: '#64748b' }}>
                <RefreshCw size={11} />Clear all
              </button>
            </div>
          )}

          {/* Import tip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontSize: 12, color: '#94a3b8' }}>
            <FileText size={12} />
            <span>Import tip: Export a sample first to see the expected CSV format, then fill in your data.</span>
          </div>

          {/* Table */}
          <div className="data-table-card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Resident</th>
                    <th>Address</th>
                    <th>Contact</th>
                    <th>Age</th>
                    <th>Employment</th>
                    <th>Status / Tags</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && residents.length === 0 ? (
                    <tr><td colSpan="7">
                      <div className="empty-state">
                        <Loader size={32} className="animate-spin" style={{ color: '#3b82f6' }} />
                        <p style={{ marginTop: 12, color: '#64748b' }}>Loading residents…</p>
                      </div>
                    </td></tr>
                  ) : displayedResidents.length > 0 ? displayedResidents.map(r => {
                    const st = statusStyle(r.systemInfo?.status);
                    return (
                      <tr key={r.id}>
                        <td>
                          <div className="user-info-cell">
                            <img src={getAvatar(r)} alt="" className="avatar" />
                            <div className="user-details">
                              <span className="user-name">{getFullName(r.personalInfo)}</span>
                              <span className="user-meta">{r.personalInfo?.gender} · {r.personalInfo?.civilStatus}</span>
                            </div>
                          </div>
                        </td>
                        <td className="text-secondary" style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.address?.fullAddress || r.address?.purok || '—'}
                        </td>
                        <td className="text-secondary">{r.contactInfo?.mobileNumber || '—'}</td>
                        <td className="text-secondary">{r.personalInfo?.age || '—'}</td>
                        <td className="text-secondary" style={{ fontSize: 12 }}>{r.employment?.status || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color, cursor: 'pointer' }}
                              onClick={() => handleStatusChange(r)}
                              title="Click to change status">
                              {r.systemInfo?.status}
                            </span>
                            {r.statusFlags?.isSeniorCitizen && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#ede9fe', color: '#6d28d9' }}>Senior</span>}
                            {r.statusFlags?.isPWD           && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#ffedd5', color: '#c2410c' }}>PWD</span>}
                            {r.statusFlags?.isVoter         && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#1d4ed8' }}>Voter</span>}
                            {r.statusFlags?.is4Ps           && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#dcfce7', color: '#166534' }}>4Ps</span>}
                            {r.statusFlags?.isIndigent      && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>Indigent</span>}
                            {r.statusFlags?.isOFW           && <span style={{ padding: '3px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: '#f0fdf4', color: '#15803d' }}>OFW</span>}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn-icon btn-icon-sm" onClick={() => handleView(r)} title="View Profile"><Eye size={15} /></button>
                            <button className="btn-icon btn-icon-sm" onClick={() => handleEdit(r)} title="Edit"><Edit size={15} /></button>
                            <button className="btn-icon btn-icon-sm" onClick={() => handleDelete(r)} title="Deactivate"
                              style={{ color: '#ef4444' }}
                              onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
                              onMouseLeave={e => e.currentTarget.style.background = ''}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="7">
                      <div className="empty-state">
                        <Users size={40} style={{ color: '#cbd5e1', display: 'block', margin: '0 auto 12px' }} />
                        <h3 className="empty-state-title">No residents found</h3>
                        <p className="empty-state-description">
                          {searchQuery ? 'Try a different search term' : hasActiveFilter ? 'No residents match the current filters' : 'Click "Add Resident" or "Import CSV" to get started'}
                        </p>
                      </div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {residents.length > 0 && (
              <div className="pagination-container">
                <p className="pagination-info">
                  Showing {displayedResidents.length}{hasActiveFilter ? ` filtered` : ''}{stats?.total ? ` of ${stats.total} total` : ''} residents
                </p>
                {hasMore && !hasActiveFilter && (
                  <button className="btn btn-secondary btn-sm" onClick={loadMore} disabled={loading}>
                    {loading ? <><Loader size={14} className="animate-spin" />Loading…</> : <>Load More <ChevronRight size={14} /></>}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* ══ MODALS ══ */}
      <ResidentFormModal isOpen={showAddModal} onClose={handleModalClose} resident={editingResident} onSuccess={handleModalSuccess} />
      <ResidentViewModal isOpen={showViewModal} onClose={() => { setShowViewModal(false); setViewingResident(null); }} resident={viewingResident}
        onEdit={(r) => { setShowViewModal(false); handleEdit(r); }} />
      <HouseholdModal isOpen={showHouseholdModal} onClose={() => setShowHouseholdModal(false)}
        onSuccess={() => { setShowHouseholdModal(false); loadResidents(15, true); }} />
      <FilterModal open={showFilterModal} onClose={() => setShowFilterModal(false)} onApply={applyFilters} initial={filterParams} />
      <StatusModal resident={statusTarget} open={showStatusModal} onClose={() => { setShowStatusModal(false); setStatusTarget(null); }}
        onConfirm={handleStatusConfirm} loading={statusLoading} />
    </div>
  );
};

// ── Tiny pill sub-component ──────────────────────────────────────────────────
const FilterPill = ({ label, onRemove }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
    {label}
    <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 1, color: '#1e40af' }}><X size={12} /></button>
  </span>
);

export default Residents;