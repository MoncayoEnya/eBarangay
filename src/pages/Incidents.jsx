// src/pages/Incidents.jsx
import React, { useState, useEffect } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import PageTabs from '../components/layout/common/PageTabs';
import IncidentFormModal from '../components/incidents/IncidentFormModal';
import IncidentViewModal from '../components/incidents/IncidentViewModal';
import {
  AlertCircle, Scale, CheckCircle, Timer, Eye, Send, MoreVertical,
  Download, Upload, Plus, FileText, List, Lock, Volume2, Home, AlertTriangle,
  Search, MapPin, Loader, X, Edit, Users, Calendar, ClipboardList,
  BookOpen, Gavel, UserCheck, Clock, CheckSquare, Save
} from 'lucide-react';
import { useIncidents } from '../hooks/useIncidents';
import { scheduleMediation, addNote, updateIncidentStatus } from '../services/incidentsService';
import { collection, getDocs, query, where, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';

const Incidents = () => {
  const { currentUser } = useAuth();
  const {
    incidents, loading, error, stats, hasMore,
    loadIncidents, loadMore, search, loadByStatus, loadStatistics, clearError
  } = useIncidents();

  const [mainTab, setMainTab]             = useState('blotter');
  const [activeFilter, setActiveFilter]   = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All categories');
  const [searchQuery, setSearchQuery]     = useState('');

  // ── Lupon state ──
  const [lupons, setLupons]               = useState([]);
  const [luponLoading, setLuponLoading]   = useState(false);
  const [showLuponModal, setShowLuponModal] = useState(false);
  const [luponIncident, setLuponIncident] = useState(null);
  const [luponForm, setLuponForm]         = useState({ scheduledDate: '', scheduledTime: '', venue: '', lupongMembers: '', notes: '' });
  const [luponSaving, setLuponSaving]     = useState(false);
  const [luponErr, setLuponErr]           = useState('');
  const [showHearingModal, setShowHearingModal] = useState(false);
  const [hearingSession, setHearingSession] = useState(null);
  const [hearingForm, setHearingForm]     = useState({ outcome: 'Ongoing', summary: '', nextDate: '', resolution: '' });
  const [hearingSaving, setHearingSaving] = useState(false);
  const [showFormModal, setShowFormModal]     = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [showViewModal, setShowViewModal]     = useState(false);
  const [viewingIncident, setViewingIncident] = useState(null);

  // CSV Import
  const [importing, setImporting]             = useState(false);
  const [importResult, setImportResult]       = useState(null);
  const importFileRef                         = React.useRef(null);

  useEffect(() => {
    loadIncidents(50, true);
    loadStatistics();
    loadLuponSessions();
  }, []);

  const loadLuponSessions = async () => {
    setLuponLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'lupon_sessions'), orderBy('scheduledDate', 'desc')));
      setLupons(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (_) {}
    setLuponLoading(false);
  };

  const openScheduleMediation = (incident) => {
    setLuponIncident(incident);
    setLuponForm({ scheduledDate: '', scheduledTime: '', venue: 'Barangay Hall', lupongMembers: '', notes: '' });
    setLuponErr('');
    setShowLuponModal(true);
  };

  const handleScheduleMediation = async () => {
    if (!luponForm.scheduledDate || !luponForm.venue) { setLuponErr('Date and venue are required.'); return; }
    setLuponSaving(true);
    try {
      await addDoc(collection(db, 'lupon_sessions'), {
        incidentId: luponIncident.id,
        caseNumber: luponIncident.caseNumber,
        complainant: luponIncident.complainant?.name || '',
        respondent: luponIncident.respondent?.name || '',
        scheduledDate: luponForm.scheduledDate,
        scheduledTime: luponForm.scheduledTime,
        venue: luponForm.venue,
        lupongMembers: luponForm.lupongMembers.split(',').map(s => s.trim()).filter(Boolean),
        notes: luponForm.notes,
        status: 'Scheduled',
        createdAt: serverTimestamp(),
      });
      await updateIncidentStatus(luponIncident.id, 'Under Mediation', currentUser?.uid);
      setShowLuponModal(false);
      loadLuponSessions();
      loadIncidents(50, true);
      loadStatistics();
    } catch (e) { setLuponErr(e.message); }
    setLuponSaving(false);
  };

  const openHearing = (session) => {
    setHearingSession(session);
    setHearingForm({ outcome: 'Ongoing', summary: '', nextDate: '', resolution: '' });
    setShowHearingModal(true);
  };

  const handleSaveHearing = async () => {
    setHearingSaving(true);
    try {
      await updateDoc(doc(db, 'lupon_sessions', hearingSession.id), {
        status: hearingForm.outcome === 'Resolved' ? 'Resolved' : hearingForm.outcome === 'Referred' ? 'Referred to PNP/Court' : 'In Progress',
        lastOutcome: hearingForm.outcome,
        lastSummary: hearingForm.summary,
        resolution: hearingForm.resolution,
        nextHearingDate: hearingForm.nextDate,
        updatedAt: serverTimestamp(),
      });
      if (hearingForm.outcome === 'Resolved') {
        await updateIncidentStatus(hearingSession.incidentId, 'Resolved', currentUser?.uid);
      }
      setShowHearingModal(false);
      loadLuponSessions();
      loadStatistics();
    } catch (e) { alert(e.message); }
    setHearingSaving(false);
  };

  const luponStatusColor = (s) => {
    if (s === 'Resolved') return { bg: '#dcfce7', color: '#166534' };
    if (s === 'Referred to PNP/Court') return { bg: '#fee2e2', color: '#991b1b' };
    if (s === 'In Progress') return { bg: '#dbeafe', color: '#1e40af' };
    return { bg: '#fef9c3', color: '#854d0e' };
  };

  const fmtDate = (v) => {
    if (!v) return '—';
    return new Date(v).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const filterButtons = [
    { id: 'all',              label: 'All Cases',  icon: List        },
    { id: 'Open',             label: 'Open',       icon: FileText    },
    { id: 'Under Mediation',  label: 'Mediation',  icon: Scale       },
    { id: 'Resolved',         label: 'Resolved',   icon: CheckCircle },
  ];

  const handleFilterChange = async (filterId) => {
    setActiveFilter(filterId);
    if (filterId === 'all') await loadIncidents(50, true);
    else await loadByStatus(filterId);
  };

  const handleSearch = async (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (value.trim() === '') {
      await loadIncidents(50, true);
    } else {
      clearTimeout(window.searchTimeout);
      window.searchTimeout = setTimeout(async () => {
        await search(value, {
          status:   activeFilter !== 'all'            ? activeFilter      : undefined,
          category: selectedCategory !== 'All categories' ? selectedCategory : undefined,
        });
      }, 500);
    }
  };

  const handleCategoryChange = async (e) => {
    const category = e.target.value;
    setSelectedCategory(category);
    if (searchQuery.trim() !== '') {
      await search(searchQuery, {
        status:   activeFilter !== 'all'      ? activeFilter : undefined,
        category: category !== 'All categories' ? category   : undefined,
      });
    } else if (activeFilter !== 'all') {
      await loadByStatus(activeFilter);
    } else {
      await loadIncidents(50, true);
    }
  };

  const handleView = (incident) => {
    setViewingIncident(incident);
    setShowViewModal(true);
  };

  const handleEdit = (incident) => {
    setEditingIncident(incident);
    setShowFormModal(true);
  };

  const handleSendSummon = (incident) => {
    alert(`Sending summon for case ${incident.caseNumber} to ${incident.complainant.name}`);
  };

  const handleMore = (incident) => {
    alert(`More options for case ${incident.caseNumber}`);
  };

  const handleNewIncident = () => {
    setEditingIncident(null);
    setShowFormModal(true);
  };

  const handleFormSuccess = () => {
    loadIncidents(50, true);
    loadStatistics();
  };

  const handleFormClose = () => {
    setShowFormModal(false);
    setEditingIncident(null);
  };

  const handleViewClose = () => {
    setShowViewModal(false);
    setViewingIncident(null);
  };

  const handleViewSuccess = () => {
    loadIncidents(50, true);
    loadStatistics();
  };

  const getCategoryIcon = (categoryType) => {
    switch (categoryType) {
      case 'dispute':  return Scale;
      case 'theft':    return Lock;
      case 'noise':    return Volume2;
      case 'property': return Home;
      default:         return AlertTriangle;
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    let date;
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const getAvatarBg = (color) => {
    const colors = {
      primary:   '#3b82f6',
      error:     '#ef4444',
      secondary: '#8b5cf6',
      warning:   '#f59e0b',
      success:   '#10b981',
    };
    return colors[color] || colors.primary;
  };

  // ── CSV Import ──────────────────────────────────────────────
  const VALID_CATEGORIES = ['Dispute','Theft','Noise Complaint','Property Issue',
    'Physical Assault','Trespassing','Domestic Violence','Vandalism','Drug-Related','Others'];

  const parseIncidentsCSV = (csvText) => {
    const lines   = csvText.trim().split('\n');
    if (lines.length < 2) return { data: [], errors: ['CSV file is empty or has no data rows.'] };
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const errors  = [];
    const data    = [];

    lines.slice(1).forEach((line, i) => {
      if (!line.trim()) return;
      const fields = [];
      let current = '', inQuotes = false;
      for (const ch of line) {
        if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === ',' && !inQuotes) { fields.push(current.trim()); current = ''; }
        else { current += ch; }
      }
      fields.push(current.trim());
      const row = {};
      headers.forEach((h, idx) => { row[h] = (fields[idx] || '').replace(/^"|"$/g, ''); });

      if (!row['Complainant Name']) {
        errors.push(`Row ${i + 2}: Missing complainant name — skipped.`);
        return;
      }
      if (!row['Category'] || !VALID_CATEGORIES.includes(row['Category'])) {
        errors.push(`Row ${i + 2}: Invalid category "${row['Category']}" — skipped.`);
        return;
      }
      if (!row['Location'] || !row['Description']) {
        errors.push(`Row ${i + 2}: Missing location or description — skipped.`);
        return;
      }
      data.push({
        category:               row['Category']          || '',
        complainantName:        row['Complainant Name']  || '',
        complainantPurok:       row['Complainant Purok'] || '',
        complainantResidentId:  row['Complainant ID']    || null,
        respondentName:         row['Respondent Name']   || '',
        respondentPurok:        row['Respondent Purok']  || '',
        respondentResidentId:   row['Respondent ID']     || null,
        location:               row['Location']          || '',
        description:            row['Description']       || '',
        incidentDate:           row['Incident Date']     || '',
        incidentTime:           row['Incident Time']     || '',
      });
    });
    return { data, errors };
  };

  const handleImportFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);
    const text = await file.text();
    const { data, errors } = parseIncidentsCSV(text);
    let imported = 0;
    const { createIncident } = await import('../services/incidentsService');
    const { auth } = await import('../services/firebase');
    const userId = auth.currentUser?.uid || null;
    for (const row of data) {
      try {
        const result = await createIncident(row, userId);
        if (result.success) imported++;
        else errors.push(`Failed: ${row.complainantName}: ${result.error}`);
      } catch (err) {
        errors.push(`Failed: ${row.complainantName}: ${err.message}`);
      }
    }
    setImportResult({ imported, errors });
    setImporting(false);
    importFileRef.current.value = '';
    loadIncidents(50, true);
  };

  return (
    <div className="page-container">

      {/* Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Incident & Blotter Management</h1>
          <p className="page-subtitle">Track and manage barangay incidents and disputes</p>
        </div>
        {mainTab === 'blotter'
          ? <button className="btn btn-primary btn-md" onClick={handleNewIncident}><Plus size={18} /> New Incident Report</button>
          : <button className="btn btn-primary btn-md" onClick={() => { setLuponIncident(null); setShowLuponModal(true); setLuponForm({ scheduledDate:'', scheduledTime:'', venue:'Barangay Hall', lupongMembers:'', notes:'' }); setLuponErr(''); }}><Plus size={18} /> Schedule Mediation</button>
        }
      </div>

      {/* Main tabs */}
      <div style={{ marginBottom: 20 }}>
        <PageTabs
          tabs={[
            { id: 'blotter', label: 'Blotter / Cases',      icon: ClipboardList },
            { id: 'lupon',   label: 'Lupon Tagapamayapa',   icon: Gavel         },
          ]}
          active={mainTab}
          onChange={setMainTab}
        />
      </div>

      {/* ══ BLOTTER TAB ══ */}
      {mainTab === 'blotter' && (<>

        {error && (
          <div className="card" style={{ background:'var(--color-error-light)', border:'1px solid var(--color-error)', marginBottom:'var(--space-6)' }}>
            <div className="card-body">
              <div className="d-flex align-center justify-between">
                <div className="d-flex align-center gap-3">
                  <AlertCircle size={24} style={{ color:'var(--color-error)' }} />
                  <div><h4 className="fw-semibold" style={{ color:'var(--color-error)' }}>Error</h4><p className="text-secondary">{error}</p></div>
                </div>
                <button className="btn-icon" onClick={clearError}><X size={20} /></button>
              </div>
            </div>
          </div>
        )}

        <div className="stats-grid">
          <StatCard title="Open Cases"        value={stats?.open?.toLocaleString()           || '0'} icon={AlertCircle} iconBg="icon-bg-error"     badge="Requires attention" badgeColor="badge-error"   />
          <StatCard title="Under Mediation"   value={stats?.underMediation?.toLocaleString()  || '0'} icon={Scale}       iconBg="icon-bg-primary"   badge="Lupon processing"   badgeColor="badge-primary" />
          <StatCard title="Resolved (Month)"  value={stats?.resolved?.toLocaleString()        || '0'} icon={CheckCircle} iconBg="icon-bg-success"   badge="↑ This month"       badgeColor="badge-success" />
          <StatCard title="Total Cases"       value={stats?.total?.toLocaleString()           || '0'} icon={Timer}       iconBg="icon-bg-secondary" badge="All time"            badgeColor="badge-gray"    />
        </div>

        <div className="filters-section">
          <div className="filter-buttons-group">
            {filterButtons.map(btn => {
              const Icon = btn.icon;
              return (
                <button key={btn.id} onClick={() => handleFilterChange(btn.id)} disabled={loading}
                  className={`filter-btn ${activeFilter === btn.id ? 'active' : ''}`}>
                  <Icon size={18} strokeWidth={1.5} />{btn.label}
                </button>
              );
            })}
          </div>
          <div className="action-buttons-group">
            <SearchBar
              value={searchQuery}
              onChange={handleSearch}
              onClear={() => { setSearchQuery(''); loadIncidents(50, true); }}
              placeholder="Search cases…"
              disabled={loading}
              style={{ minWidth: 220 }}
            />
            <select value={selectedCategory} onChange={handleCategoryChange} disabled={loading} className="form-select" style={{ minWidth:'150px' }}>
              <option>All categories</option><option>Dispute</option><option>Theft</option><option>Noise Complaint</option><option>Property Issue</option><option>Others</option>
            </select>
            <button className="btn btn-secondary btn-md" disabled={loading}><Download size={18} /> Export</button>
            <button className="btn btn-secondary btn-md" disabled={loading || importing}
              onClick={() => importFileRef.current?.click()}>
              {importing ? <Loader size={16} className="animate-spin" /> : <Upload size={16} />}
              {importing ? 'Importing…' : 'Import CSV'}
            </button>
            <input ref={importFileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleImportFile} />
          </div>
        </div>

        {/* Import result banner */}
        {importResult && (
          <div style={{
            marginBottom: 12, padding: '10px 16px', borderRadius: 10, fontSize: 13,
            background: importResult.errors.length > 0 ? '#fffbeb' : '#f0fdf4',
            border: `1px solid ${importResult.errors.length > 0 ? '#fde68a' : '#bbf7d0'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: importResult.errors.length > 0 ? 6 : 0 }}>
              {importResult.errors.length === 0
                ? <CheckCircle size={15} color="#16a34a" />
                : <AlertCircle size={15} color="#d97706" />}
              <span style={{ fontWeight: 600 }}>
                {importResult.imported} incident{importResult.imported !== 1 ? 's' : ''} imported successfully.
              </span>
              <button onClick={() => setImportResult(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={14} />
              </button>
            </div>
            {importResult.errors.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 20, color: '#b45309' }}>
                {importResult.errors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            )}
          </div>
        )}

        <div className="data-table-card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr><th>Case #</th><th>Category</th><th>Complainant</th><th>Location</th><th>Date Filed</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {loading && incidents.length === 0 ? (
                  <tr><td colSpan="7"><div className="empty-state"><Loader className="empty-state-icon animate-spin" /><h3 className="empty-state-title">Loading incidents...</h3></div></td></tr>
                ) : incidents.length > 0 ? (
                  incidents.map((incident) => {
                    const CategoryIcon = getCategoryIcon(incident.categoryType);
                    return (
                      <tr key={incident.id}>
                        <td><span className="fw-semibold text-primary">{incident.caseNumber}</span></td>
                        <td>
                          <div className="d-flex align-center gap-2">
                            <div style={{ width:32, height:32, borderRadius:'var(--radius-md)', background:'var(--color-bg-tertiary)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--color-text-secondary)' }}><CategoryIcon size={16} /></div>
                            <span className="badge badge-gray">{incident.category}</span>
                          </div>
                        </td>
                        <td>
                          <div className="user-info-cell">
                            <div style={{ width:40, height:40, borderRadius:'var(--radius-full)', background:getAvatarBg(incident.complainant?.color), color:'white', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:600, fontSize:'var(--font-size-sm)' }}>{incident.complainant?.initial}</div>
                            <div className="user-details"><span className="user-name">{incident.complainant?.name}</span><span className="user-meta">{incident.complainant?.purok}</span></div>
                          </div>
                        </td>
                        <td><div className="d-flex align-center gap-1 text-secondary"><MapPin size={14} /><span style={{ fontSize:'var(--font-size-sm)' }}>{incident.location}</span></div></td>
                        <td className="text-secondary">{formatDate(incident.systemInfo?.dateFiled)}</td>
                        <td><span className={`status-badge status-${incident.status?.toLowerCase().replace(' ', '-')}`}>{incident.status}</span></td>
                        <td>
                          <div className="d-flex align-center gap-2">
                            <button className="btn-icon btn-icon-sm" onClick={() => handleView(incident)} title="View"><Eye size={16} /></button>
                            <button className="btn-icon btn-icon-sm" onClick={() => handleEdit(incident)} title="Edit"><Edit size={16} /></button>
                            <button className="btn-icon btn-icon-sm" onClick={() => openScheduleMediation(incident)} title="Schedule Lupon Mediation" style={{ color:'#7c3aed' }}><Gavel size={16} /></button>
                            <button className="btn-icon btn-icon-sm" onClick={() => handleSendSummon(incident)} title="Send Summon" style={{ color:'var(--color-secondary)' }}><Send size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr><td colSpan="7"><div className="empty-state"><AlertCircle className="empty-state-icon" /><h3 className="empty-state-title">No incidents found</h3><p className="empty-state-description">{searchQuery ? 'Try adjusting your search' : 'Click "New Incident Report" to get started'}</p></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
          {incidents.length > 0 && (
            <div className="pagination-container">
              <p className="pagination-info">Showing {incidents.length}{stats?.total ? ` of ${stats.total} total` : ''}</p>
              {hasMore && <button className="btn btn-secondary btn-sm" onClick={loadMore} disabled={loading}>{loading ? <><Loader size={16} className="animate-spin"/>Loading...</> : 'Load More'}</button>}
            </div>
          )}
        </div>
      </>)}

      {/* ══ LUPON TAGAPAMAYAPA TAB ══ */}
      {mainTab === 'lupon' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

          {/* Info banner */}
          <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:12, padding:'14px 18px', display:'flex', alignItems:'center', gap:12 }}>
            <BookOpen size={20} color="#2563eb" style={{ flexShrink:0 }} />
            <div>
              <p style={{ margin:0, fontWeight:600, fontSize:13, color:'#1e40af' }}>Lupon Tagapamayapa — Mediation & Conciliation</p>
              <p style={{ margin:0, fontSize:12, color:'#3b82f6' }}>Schedule hearings, track mediation outcomes, and refer unresolved cases to PNP/Court as needed.</p>
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12 }}>
            {[
              { label:'Total Sessions',   value: lupons.length,                                                         color:'#2563eb', bg:'#eff6ff' },
              { label:'Scheduled',        value: lupons.filter(l=>l.status==='Scheduled').length,                       color:'#d97706', bg:'#fef9c3' },
              { label:'In Progress',      value: lupons.filter(l=>l.status==='In Progress').length,                     color:'#7c3aed', bg:'#f5f3ff' },
              { label:'Resolved',         value: lupons.filter(l=>l.status==='Resolved').length,                        color:'#059669', bg:'#dcfce7' },
              { label:'Referred to PNP',  value: lupons.filter(l=>l.status==='Referred to PNP/Court').length,           color:'#dc2626', bg:'#fee2e2' },
            ].map(s => (
              <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:'12px 14px' }}>
                <p style={{ margin:0, fontSize:11, color:s.color, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.04em' }}>{s.label}</p>
                <p style={{ margin:'4px 0 0', fontSize:22, fontWeight:700, color:s.color }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Sessions table */}
          <div className="data-table-card">
            <div className="card-header" style={{ padding:'14px 18px', borderBottom:'1px solid var(--color-border-primary)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <h3 className="table-title" style={{ margin:0 }}>Mediation Sessions</h3>
              {luponLoading && <Loader size={16} className="animate-spin" style={{ color:'#94a3b8' }} />}
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr><th>Case #</th><th>Complainant</th><th>Respondent</th><th>Scheduled Date</th><th>Venue</th><th>Lupong Members</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {lupons.length === 0 ? (
                    <tr><td colSpan="8"><div className="empty-state"><Gavel className="empty-state-icon" /><h3 className="empty-state-title">No mediation sessions yet</h3><p className="empty-state-description">Schedule a mediation from the Blotter tab or click "Schedule Mediation" above</p></div></td></tr>
                  ) : lupons.map(l => {
                    const sc = luponStatusColor(l.status);
                    return (
                      <tr key={l.id}>
                        <td><span className="fw-semibold text-primary">{l.caseNumber}</span></td>
                        <td>{l.complainant || '—'}</td>
                        <td>{l.respondent  || '—'}</td>
                        <td>
                          <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                            <Calendar size={13} color="#64748b" />
                            <span style={{ fontSize:13 }}>{fmtDate(l.scheduledDate)}</span>
                            {l.scheduledTime && <span style={{ fontSize:11, color:'#94a3b8' }}>{l.scheduledTime}</span>}
                          </div>
                        </td>
                        <td style={{ fontSize:13 }}>{l.venue || '—'}</td>
                        <td>
                          {(l.lupongMembers||[]).length > 0
                            ? <div style={{ display:'flex', flexWrap:'wrap', gap:4 }}>{l.lupongMembers.map((m,i) => <span key={i} style={{ fontSize:11, padding:'2px 8px', borderRadius:20, background:'#f1f5f9', color:'#475569' }}>{m}</span>)}</div>
                            : <span style={{ fontSize:12, color:'#94a3b8' }}>Not assigned</span>
                          }
                        </td>
                        <td><span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, fontWeight:600, background:sc.bg, color:sc.color }}>{l.status}</span></td>
                        <td>
                          <div className="d-flex align-center gap-2">
                            <button className="btn btn-secondary btn-sm" onClick={() => openHearing(l)} title="Record hearing outcome"><ClipboardList size={13}/> Update</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODALS ══ */}
      <IncidentFormModal isOpen={showFormModal} onClose={handleFormClose} incident={editingIncident} onSuccess={handleFormSuccess} />
      <IncidentViewModal isOpen={showViewModal} onClose={handleViewClose} incident={viewingIncident} onEdit={(inc) => { handleViewClose(); handleEdit(inc); }} onSuccess={handleViewSuccess} />

      {/* Schedule Mediation Modal */}
      {showLuponModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#ffffff', borderRadius:16, width:'100%', maxWidth:480, maxHeight:'90vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ background:'linear-gradient(135deg,#5b21b6,#7c3aed)', borderRadius:'16px 16px 0 0', padding:'18px 22px', display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
              <Gavel size={20} color="#fff" />
              <div style={{ flex:1 }}>
                <p style={{ margin:0, fontWeight:700, fontSize:14, color:'#fff' }}>Schedule Lupon Mediation</p>
                {luponIncident && <p style={{ margin:0, fontSize:12, color:'rgba(255,255,255,0.75)' }}>Case {luponIncident.caseNumber} · {luponIncident.complainant?.name}</p>}
              </div>
              <button onClick={() => setShowLuponModal(false)} style={{ background:'rgba(255,255,255,0.15)', border:'none', borderRadius:8, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}><X size={16}/></button>
            </div>
            <div style={{ padding:22, display:'flex', flexDirection:'column', gap:14, overflowY:'auto', flex:1, background:'#ffffff' }}>
              {luponErr && <div style={{ background:'#fee2e2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#dc2626' }}>{luponErr}</div>}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Date <span style={{ color:'#ef4444' }}>*</span></label>
                  <input type="date" className="form-input" value={luponForm.scheduledDate} onChange={e => setLuponForm(p => ({...p, scheduledDate:e.target.value}))} />
                </div>
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Time</label>
                  <input type="time" className="form-input" value={luponForm.scheduledTime} onChange={e => setLuponForm(p => ({...p, scheduledTime:e.target.value}))} />
                </div>
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Venue <span style={{ color:'#ef4444' }}>*</span></label>
                <input className="form-input" value={luponForm.venue} onChange={e => setLuponForm(p => ({...p, venue:e.target.value}))} placeholder="e.g. Barangay Hall, Session Room" />
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Lupong Members <span style={{ fontSize:11, color:'#94a3b8' }}>(comma-separated)</span></label>
                <input className="form-input" value={luponForm.lupongMembers} onChange={e => setLuponForm(p => ({...p, lupongMembers:e.target.value}))} placeholder="e.g. Kagawad Santos, Kagawad Reyes" />
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={3} value={luponForm.notes} onChange={e => setLuponForm(p => ({...p, notes:e.target.value}))} placeholder="Additional notes or instructions..." style={{ resize:'vertical' }} />
              </div>
            </div>
            <div style={{ padding:'14px 22px', borderTop:'1px solid #e2e8f0', display:'flex', justifyContent:'flex-end', gap:10, flexShrink:0, background:'#ffffff', borderRadius:'0 0 16px 16px' }}>
              <button className="btn btn-secondary btn-md" onClick={() => setShowLuponModal(false)}>Cancel</button>
              <button className="btn btn-primary btn-md" onClick={handleScheduleMediation} disabled={luponSaving} style={{ background:'linear-gradient(135deg,#5b21b6,#7c3aed)', border:'none' }}>
                {luponSaving ? <><Loader size={15} className="animate-spin"/>Saving...</> : <><Save size={15}/> Schedule</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Hearing Outcome Modal */}
      {showHearingModal && hearingSession && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:9000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'var(--color-background-primary)', borderRadius:16, width:'100%', maxWidth:460, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', borderRadius:'16px 16px 0 0', padding:'18px 22px', display:'flex', alignItems:'center', gap:12 }}>
              <ClipboardList size={20} color="#fff" />
              <div style={{ flex:1 }}>
                <p style={{ margin:0, fontWeight:700, fontSize:14, color:'#fff' }}>Record Hearing Outcome</p>
                <p style={{ margin:0, fontSize:12, color:'rgba(255,255,255,0.75)' }}>Case {hearingSession.caseNumber}</p>
              </div>
              <button onClick={() => setShowHearingModal(false)} style={{ background:'rgba(255,255,255,0.15)', border:'none', borderRadius:8, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#fff' }}><X size={16}/></button>
            </div>
            <div style={{ padding:22, display:'flex', flexDirection:'column', gap:14 }}>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Outcome</label>
                <select className="form-select" value={hearingForm.outcome} onChange={e => setHearingForm(p => ({...p, outcome:e.target.value}))}>
                  <option value="Ongoing">Ongoing — next hearing needed</option>
                  <option value="Resolved">Resolved — parties agreed</option>
                  <option value="Referred">Referred to PNP/Court</option>
                </select>
              </div>
              <div className="form-group" style={{ margin:0 }}>
                <label className="form-label">Session Summary</label>
                <textarea className="form-input" rows={3} value={hearingForm.summary} onChange={e => setHearingForm(p => ({...p, summary:e.target.value}))} placeholder="What happened during this hearing..." style={{ resize:'vertical' }} />
              </div>
              {hearingForm.outcome === 'Resolved' && (
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Resolution / Agreement</label>
                  <textarea className="form-input" rows={2} value={hearingForm.resolution} onChange={e => setHearingForm(p => ({...p, resolution:e.target.value}))} placeholder="Terms of settlement agreed upon..." style={{ resize:'vertical' }} />
                </div>
              )}
              {hearingForm.outcome === 'Ongoing' && (
                <div className="form-group" style={{ margin:0 }}>
                  <label className="form-label">Next Hearing Date</label>
                  <input type="date" className="form-input" value={hearingForm.nextDate} onChange={e => setHearingForm(p => ({...p, nextDate:e.target.value}))} />
                </div>
              )}
            </div>
            <div style={{ padding:'0 22px 20px', display:'flex', justifyContent:'flex-end', gap:10 }}>
              <button className="btn btn-secondary btn-md" onClick={() => setShowHearingModal(false)}>Cancel</button>
              <button className="btn btn-primary btn-md" onClick={handleSaveHearing} disabled={hearingSaving}>
                {hearingSaving ? <><Loader size={15} className="animate-spin"/>Saving...</> : <><CheckSquare size={15}/> Save Outcome</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Incidents;