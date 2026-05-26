// src/pages/Events.jsx
import React, { useState, useEffect } from 'react';
import StatCard from '../components/layout/common/StatCard';
import SearchBar from '../components/layout/common/SearchBar';
import { useEvents } from '../hooks/useEvents';
import { checkAndSendEventReminders } from '../services/eventsService';
import {
  Calendar, UserCheck, CheckCircle, TrendingUp, List, CalendarCheck,
  Users, Plus, Edit, Trash2, MapPin, User, Clock, Search, X, Save, Loader,
  Bell, Link, AlertCircle, ChevronLeft, ChevronRight, LayoutGrid, LayoutList, Download,
} from 'lucide-react';

const CATEGORIES  = ['MEETING', 'COMMUNITY', 'FESTIVAL', 'TRAINING', 'DRRM', 'GENERAL'];
const MODULE_LINKS = ['None', 'DRRM', 'Health Services', 'Social Welfare', 'Waste Management', 'Documents'];

const emptyForm = {
  title: '', description: '', category: 'GENERAL',
  date: '', time: '', location: '', organizer: '',
  reminderDays: 1, linkedModule: 'None',
};

// ── .ics calendar export helper ──────────────────────────────
const downloadICS = (event) => {
  const pad = (n) => String(n).padStart(2, '0');
  const toICSDate = (dateStr, timeStr) => {
    const d = new Date(dateStr + (timeStr ? 'T' + timeStr : 'T00:00'));
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
      'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  };

  const start = toICSDate(event.date, event.time);
  const end   = toICSDate(event.date, event.time);
  const uid   = event.id + '@ebarangay.local';

  const safeStr = (str) => (str || '').split('\n').join('\\n').split(',').join('\\,');

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//eBrgy//Events//EN',
    'BEGIN:VEVENT',
    'UID:' + uid,
    'DTSTAMP:' + start,
    'DTSTART:' + start,
    'DTEND:' + end,
    'SUMMARY:' + safeStr(event.title),
    'DESCRIPTION:' + safeStr(event.description),
    'LOCATION:' + safeStr(event.location),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const ics = icsLines.join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = (event.title || 'event').split(' ').join('_') + '.ics';
  a.click();
  URL.revokeObjectURL(url);
};


const Events = () => {
  const { events, loading, error, stats, loadEvents, loadStats, create, update, rsvp, remove, clearError } = useEvents();

  // Run reminder check once on page load (simulates scheduled function)
  useEffect(() => { checkAndSendEventReminders(); }, []);

  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery]   = useState('');
  const [showModal, setShowModal]       = useState(false);
  const [editingItem, setEditingItem]   = useState(null);
  const [form, setForm]                 = useState(emptyForm);
  const [saving, setSaving]             = useState(false);
  const [formError, setFormError]       = useState('');

  // Calendar view state
  const [viewMode, setViewMode]         = useState('month'); // 'month' | 'week' | 'day' | 'list'
  const [currentDate, setCurrentDate]   = useState(new Date());
  const [selectedDay, setSelectedDay]   = useState(null);

  useEffect(() => { loadEvents(); loadStats(); }, []);

  const getCategoryColor = (cat) => ({
    meeting: 'primary', community: 'success', festival: 'warning',
    training: 'secondary', drrm: 'error', general: 'primary',
  })[cat?.toLowerCase()] || 'primary';

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  };

  const getDayMonth = (dateStr) => {
    if (!dateStr) return { day: '—', month: '—' };
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return {
        day: d.getDate().toString().padStart(2, '0'),
        month: d.toLocaleString('en', { month: 'short' }).toUpperCase(),
      };
    } catch { return { day: '—', month: '—' }; }
  };

  const filtered = events.filter(e => {
    const matchSearch =
      e.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.location?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchFilter = activeFilter === 'all' || e.categoryType === activeFilter;
    return matchSearch && matchFilter;
  });

  const openCreate = () => { setForm(emptyForm); setEditingItem(null); setFormError(''); setShowModal(true); };

  // ── Calendar helpers ──
  const getEventsForDate = (dateStr) => events.filter(e => e.date === dateStr);

  const getEventsForMonth = (year, month) =>
    events.filter(e => {
      if (!e.date) return false;
      const d = new Date(e.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === month;
    });

  const getEventsForWeek = (startOfWeek) => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d.toISOString().split('T')[0];
    });
    return events.filter(e => days.includes(e.date));
  };

  const toDateStr = (d) => d.toISOString().split('T')[0];

  const getMonthDays = (year, month) => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    // Leading blanks
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(new Date(year, month, d));
    return days;
  };

  const getWeekStart = (date) => {
    const d = new Date(date);
    d.setDate(d.getDate() - d.getDay());
    return d;
  };

  const navigate = (dir) => {
    setCurrentDate(prev => {
      const d = new Date(prev);
      if (viewMode === 'month') d.setMonth(d.getMonth() + dir);
      else if (viewMode === 'week') d.setDate(d.getDate() + dir * 7);
      else if (viewMode === 'day') d.setDate(d.getDate() + dir);
      return d;
    });
  };

  const goToToday = () => setCurrentDate(new Date());

  const catColor = (cat) => ({
    meeting: '#3b82f6', community: '#10b981', festival: '#f59e0b',
    training: '#8b5cf6', drrm: '#ef4444', general: '#64748b',
  })[cat?.toLowerCase()] || '#3b82f6';

  const catBg = (cat) => ({
    meeting: '#dbeafe', community: '#d1fae5', festival: '#fef3c7',
    training: '#ede9fe', drrm: '#fee2e2', general: '#f1f5f9',
  })[cat?.toLowerCase()] || '#dbeafe';

  const fmtHeader = () => {
    if (viewMode === 'month') return currentDate.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
    if (viewMode === 'week') {
      const ws = getWeekStart(currentDate);
      const we = new Date(ws); we.setDate(we.getDate() + 6);
      return `${ws.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })} – ${we.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return currentDate.toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };
  const openEdit   = (item) => {
    setForm({
      title:        item.title,
      description:  item.description || '',
      category:     item.category,
      date:         item.date,
      time:         item.time || '',
      location:     item.location || '',
      organizer:    item.organizer || '',
      reminderDays: item.reminderDays ?? 1,
      linkedModule: item.linkedModule || 'None',
    });
    setEditingItem(item); setFormError(''); setShowModal(true);
  };
  const closeModal = () => { setShowModal(false); setEditingItem(null); };

  const handleSave = async () => {
    if (!form.title.trim() || !form.date) {
      setFormError('Title and date are required.'); return;
    }
    setSaving(true);
    const payload = { ...form, categoryType: form.category.toLowerCase() };
    const result = editingItem
      ? await update(editingItem.id, payload)
      : await create(payload);
    setSaving(false);
    if (result.success) { closeModal(); loadStats(); }
    else setFormError(result.error || 'Something went wrong.');
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete event "${item.title}"?`)) return;
    await remove(item.id);
  };

  const handleRSVP = async (item) => { await rsvp(item.id); };

  const filterButtons = [
    { id: 'all',       label: 'All Events',  icon: List         },
    { id: 'meeting',   label: 'Meetings',    icon: Users        },
    { id: 'community', label: 'Community',   icon: UserCheck    },
    { id: 'festival',  label: 'Festivals',   icon: CalendarCheck},
    { id: 'training',  label: 'Training',    icon: TrendingUp   },
    { id: 'drrm',      label: 'DRRM',        icon: CheckCircle  },
  ];

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-content">
          <h1 className="page-title">Events Calendar</h1>
          <p className="page-subtitle">Manage barangay events and track attendance</p>
        </div>
        <button className="btn btn-primary btn-md" onClick={openCreate}>
          <Plus size={18} /> Create Event
        </button>
      </div>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 12, padding: 16, marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: '#991b1b', fontWeight: 500 }}>{error}</span>
          <button onClick={clearError} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} color="#dc2626" /></button>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <StatCard title="Total Events"  value={stats?.total      || events.length} icon={Calendar}     iconBg="icon-bg-primary"   badge="All time"    badgeColor="badge-primary" />
        <StatCard title="Upcoming"      value={stats?.upcoming   || 0}             icon={CalendarCheck} iconBg="icon-bg-warning"   badge="Scheduled"   badgeColor="badge-warning" />
        <StatCard title="Total RSVPs"   value={stats?.totalRsvps || 0}             icon={UserCheck}     iconBg="icon-bg-success"   badge="Confirmed"   badgeColor="badge-success" />
        <StatCard title="This Month"    value={getEventsForMonth(currentDate.getFullYear(), currentDate.getMonth()).length} icon={TrendingUp} iconBg="icon-bg-secondary" badge="Current month" badgeColor="badge-gray" />
      </div>

      {/* ── Calendar toolbar ── */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, gap:12, flexWrap:'wrap' }}>
        {/* Navigation */}
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" style={{ padding:'6px 10px' }}><ChevronLeft size={16}/></button>
          <button onClick={goToToday} className="btn btn-secondary btn-sm">Today</button>
          <button onClick={() => navigate(1)} className="btn btn-secondary btn-sm" style={{ padding:'6px 10px' }}><ChevronRight size={16}/></button>
          <span style={{ fontSize:16, fontWeight:700, color:'#0f172a', marginLeft:8 }}>{fmtHeader()}</span>
        </div>

        {/* View mode toggle */}
        <div style={{ display:'flex', gap:4, background:'#f1f5f9', borderRadius:10, padding:4 }}>
          {[
            { id:'month', label:'Month' },
            { id:'week',  label:'Week'  },
            { id:'day',   label:'Day'   },
            { id:'list',  label:'List'  },
          ].map(v => (
            <button key={v.id} onClick={() => setViewMode(v.id)}
              style={{ padding:'5px 14px', borderRadius:7, border:'none', cursor:'pointer', fontSize:13, fontWeight:600, background: viewMode===v.id ? '#fff' : 'transparent', color: viewMode===v.id ? '#1d4ed8' : '#64748b', boxShadow: viewMode===v.id ? '0 1px 4px rgba(0,0,0,0.10)' : 'none', transition:'all .15s' }}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════
           MONTH VIEW
      ══════════════════════════════════════ */}
      {viewMode === 'month' && (() => {
        const year  = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const days  = getMonthDays(year, month);
        const todayStr = toDateStr(new Date());
        const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        return (
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            {/* Day headers */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', background:'#f8fafc', borderBottom:'1px solid #e2e8f0' }}>
              {DAYS.map(d => (
                <div key={d} style={{ padding:'10px 0', textAlign:'center', fontSize:12, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.05em' }}>{d}</div>
              ))}
            </div>
            {/* Day cells */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
              {days.map((day, idx) => {
                if (!day) return <div key={`blank-${idx}`} style={{ minHeight:100, borderRight:'1px solid #f1f5f9', borderBottom:'1px solid #f1f5f9', background:'#fafbfc' }} />;
                const ds = toDateStr(day);
                const dayEvts = getEventsForDate(ds);
                const isToday = ds === todayStr;
                const isSelected = selectedDay === ds;
                return (
                  <div key={ds} onClick={() => { setSelectedDay(isSelected ? null : ds); setViewMode('day'); setCurrentDate(day); }}
                    style={{ minHeight:100, borderRight:'1px solid #f1f5f9', borderBottom:'1px solid #f1f5f9', padding:'6px 6px 4px', cursor:'pointer', background: isSelected ? '#eff6ff' : '#fff', transition:'background .15s',
                      ':hover': { background:'#f8fafc' } }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:4 }}>
                      <span style={{ fontSize:13, fontWeight: isToday ? 800 : 500, color: isToday ? '#fff' : day.getMonth()===month ? '#0f172a' : '#cbd5e1', background: isToday ? '#2563eb' : 'transparent', width:24, height:24, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                        {day.getDate()}
                      </span>
                      {dayEvts.length > 0 && <span style={{ fontSize:10, fontWeight:700, background:'#dbeafe', color:'#1d4ed8', borderRadius:999, padding:'1px 6px' }}>{dayEvts.length}</span>}
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                      {dayEvts.slice(0,3).map(e => (
                        <div key={e.id} onClick={ev => { ev.stopPropagation(); openEdit(e); }}
                          style={{ fontSize:11, fontWeight:600, padding:'2px 5px', borderRadius:4, background: catBg(e.categoryType), color: catColor(e.categoryType), overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', cursor:'pointer' }}>
                          {e.title}
                        </div>
                      ))}
                      {dayEvts.length > 3 && <div style={{ fontSize:10, color:'#94a3b8', paddingLeft:4 }}>+{dayEvts.length-3} more</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════════════════════
           WEEK VIEW
      ══════════════════════════════════════ */}
      {viewMode === 'week' && (() => {
        const ws = getWeekStart(currentDate);
        const weekDays = Array.from({ length:7 }, (_, i) => { const d = new Date(ws); d.setDate(d.getDate()+i); return d; });
        const todayStr = toDateStr(new Date());
        return (
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid #e2e8f0' }}>
              {weekDays.map(day => {
                const ds = toDateStr(day);
                const dayEvts = getEventsForDate(ds);
                const isToday = ds === todayStr;
                return (
                  <div key={ds} style={{ borderRight:'1px solid #f1f5f9', minHeight:180 }}>
                    <div style={{ padding:'10px 8px 8px', background: isToday ? '#eff6ff' : '#f8fafc', borderBottom:'1px solid #f1f5f9', textAlign:'center' }}>
                      <div style={{ fontSize:11, fontWeight:600, color:'#64748b', textTransform:'uppercase' }}>
                        {day.toLocaleDateString('en',{weekday:'short'})}
                      </div>
                      <div style={{ fontSize:20, fontWeight:800, color: isToday ? '#2563eb' : '#0f172a', lineHeight:1.2 }}>
                        {day.getDate()}
                      </div>
                    </div>
                    <div style={{ padding:'6px 4px', display:'flex', flexDirection:'column', gap:3 }}>
                      {dayEvts.map(e => (
                        <div key={e.id} onClick={() => openEdit(e)}
                          style={{ fontSize:11, fontWeight:600, padding:'4px 6px', borderRadius:6, background: catBg(e.categoryType), color: catColor(e.categoryType), cursor:'pointer', borderLeft:`3px solid ${catColor(e.categoryType)}` }}>
                          {e.time && <div style={{ fontSize:10, opacity:.75 }}>{e.time}</div>}
                          <div style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.title}</div>
                        </div>
                      ))}
                      {dayEvts.length === 0 && <div style={{ fontSize:11, color:'#cbd5e1', padding:'4px 6px', textAlign:'center' }}>—</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════════════════════
           DAY VIEW
      ══════════════════════════════════════ */}
      {viewMode === 'day' && (() => {
        const ds = toDateStr(currentDate);
        const dayEvts = getEventsForDate(ds);
        return (
          <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, overflow:'hidden' }}>
            <div style={{ padding:'16px 20px', borderBottom:'1px solid #e2e8f0', background:'#f8fafc' }}>
              <div style={{ fontSize:13, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                {currentDate.toLocaleDateString('en-PH', { weekday:'long' })}
              </div>
              <div style={{ fontSize:28, fontWeight:800, color:'#0f172a' }}>
                {currentDate.toLocaleDateString('en-PH', { month:'long', day:'numeric', year:'numeric' })}
              </div>
            </div>
            <div style={{ padding:20, display:'flex', flexDirection:'column', gap:12 }}>
              {dayEvts.length === 0 ? (
                <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>
                  <Calendar size={36} style={{ margin:'0 auto 10px', display:'block', opacity:.4 }} />
                  <p style={{ fontSize:14, margin:0 }}>No events on this day</p>
                  <button className="btn btn-primary btn-sm" style={{ marginTop:12 }} onClick={() => { setForm({...emptyForm, date:ds}); setEditingItem(null); setFormError(''); setShowModal(true); }}>
                    <Plus size={13}/> Add Event
                  </button>
                </div>
              ) : dayEvts.map(e => (
                <div key={e.id} style={{ display:'flex', gap:14, padding:'14px 16px', borderRadius:12, background: catBg(e.categoryType), border:`1px solid ${catColor(e.categoryType)}30` }}>
                  <div style={{ width:4, borderRadius:999, background: catColor(e.categoryType), flexShrink:0 }} />
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                      <span style={{ fontSize:13, fontWeight:800, color:'#0f172a' }}>{e.title}</span>
                      <span style={{ fontSize:11, padding:'1px 8px', borderRadius:999, background: catColor(e.categoryType)+'20', color: catColor(e.categoryType), fontWeight:700 }}>{e.category}</span>
                    </div>
                    {e.description && <p style={{ fontSize:13, color:'#374151', margin:'0 0 6px', lineHeight:1.5 }}>{e.description}</p>}
                    <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
                      {e.time     && <span style={{ fontSize:12, color:'#64748b', display:'flex', alignItems:'center', gap:3 }}><Clock   size={12}/>{e.time}</span>}
                      {e.location && <span style={{ fontSize:12, color:'#64748b', display:'flex', alignItems:'center', gap:3 }}><MapPin  size={12}/>{e.location}</span>}
                      {e.organizer&& <span style={{ fontSize:12, color:'#64748b', display:'flex', alignItems:'center', gap:3 }}><User    size={12}/>{e.organizer}</span>}
                      <span style={{ fontSize:12, color:'#64748b', display:'flex', alignItems:'center', gap:3 }}><UserCheck size={12}/>{e.rsvps||0} RSVPs</span>
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => handleRSVP(e)}><UserCheck size={13}/> RSVP</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => downloadICS(e)} title="Add to phone calendar"><Download size={13}/> .ics</button>
                    <button className="btn-icon" onClick={() => openEdit(e)}><Edit size={15}/></button>
                    <button className="btn-icon" onClick={() => handleDelete(e)} style={{ color:'#ef4444' }}><Trash2 size={15}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ══════════════════════════════════════
           LIST VIEW
      ══════════════════════════════════════ */}
      {viewMode === 'list' && (<>
        <div className="filters-section">
          <div className="filter-buttons-group">
            {filterButtons.map(btn => {
              const Icon = btn.icon;
              return (
                <button key={btn.id} onClick={() => setActiveFilter(btn.id)}
                  className={`filter-btn ${activeFilter === btn.id ? 'active' : ''}`}>
                  <Icon size={16} /> {btn.label}
                </button>
              );
            })}
          </div>
          <div className="action-buttons-group">
            <SearchBar value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onClear={() => setSearchQuery('')} placeholder="Search events…" style={{ minWidth: 260 }} />
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><Loader size={32} className="animate-spin" style={{ color:'#3b82f6' }}/></div>
        ) : filtered.length > 0 ? (
          <div className="list-container">
            {filtered.map(evt => {
              const { day, month } = getDayMonth(evt.date);
              const color = getCategoryColor(evt.categoryType);
              return (
                <div key={evt.id} className={`list-card list-card-${color}`}>
                  <div className="list-card-content">
                    <div style={{ width:56, flexShrink:0, textAlign:'center', background:`var(--color-${color}-light,#eff6ff)`, borderRadius:10, padding:'8px 4px' }}>
                      <div style={{ fontSize:22, fontWeight:700, lineHeight:1, color:`var(--color-${color},#2563eb)` }}>{day}</div>
                      <div style={{ fontSize:11, fontWeight:600, color:`var(--color-${color},#2563eb)`, marginTop:2 }}>{month}</div>
                    </div>
                    <div className="list-card-body">
                      <div className="list-card-header">
                        <span className={`badge badge-${color}`}>{evt.category}</span>
                        {evt.linkedModule && evt.linkedModule !== 'None' && (
                          <span style={{ fontSize:11, background:'#f1f5f9', color:'#475569', padding:'2px 8px', borderRadius:6, display:'flex', alignItems:'center', gap:4 }}><Link size={10}/>{evt.linkedModule}</span>
                        )}
                      </div>
                      <h3 className="list-card-title">{evt.title}</h3>
                      {evt.description && <p className="list-card-description">{evt.description}</p>}
                      <div className="list-card-meta">
                        {evt.time       && <span className="list-card-meta-item"><Clock     size={13}/>{evt.time}</span>}
                        {evt.location   && <span className="list-card-meta-item"><MapPin    size={13}/>{evt.location}</span>}
                        {evt.organizer  && <span className="list-card-meta-item"><User      size={13}/>{evt.organizer}</span>}
                        <span className="list-card-meta-item"><UserCheck size={13}/>{evt.rsvps||0} RSVPs</span>
                        {evt.reminderDays > 0 && <span className="list-card-meta-item"><Bell size={13}/>{evt.reminderDays}d reminder</span>}
                      </div>
                    </div>
                    <div className="list-card-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => handleRSVP(evt)}><UserCheck size={14}/> RSVP</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => downloadICS(evt)} title="Add to phone calendar"><Download size={14}/> .ics</button>
                      <button className="btn-icon" onClick={() => openEdit(evt)}><Edit size={17}/></button>
                      <button className="btn-icon" onClick={() => handleDelete(evt)} style={{ color:'var(--color-error)' }}><Trash2 size={17}/></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <Calendar size={40} style={{ color:'#cbd5e1', display:'block', margin:'0 auto 12px' }}/>
            <h3 className="empty-state-title">No events found</h3>
            <p className="empty-state-description">{searchQuery ? 'Try a different search' : 'Click "Create Event" to add the first event'}</p>
            <button className="btn btn-primary btn-md" style={{ marginTop:16 }} onClick={openCreate}><Plus size={16}/> Create First Event</button>
          </div>
        )}
      </>)}

      {/* ══ CREATE / EDIT EVENT MODAL ══ */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal} style={{ backdropFilter:'blur(8px)', background:'rgba(15,23,42,0.50)' }}>
          <div onClick={e => e.stopPropagation()} style={{ background:'#fff', borderRadius:22, width:'100%', maxWidth:580, maxHeight:'92vh', display:'flex', flexDirection:'column', boxShadow:'0 24px 64px rgba(15,23,42,0.20), 0 0 0 1.5px rgba(240,244,248,1)', overflow:'hidden', animation:'slideInUp 0.22s cubic-bezier(0.34,1.15,0.64,1)' }}>

            {/* Header */}
            <div style={{ background: form.category === 'DRRM' ? 'linear-gradient(135deg,#DC2626,#EF4444)' : form.category === 'FESTIVAL' ? 'linear-gradient(135deg,#D97706,#F59E0B)' : form.category === 'TRAINING' ? 'linear-gradient(135deg,#5B21B6,#8B5CF6)' : form.category === 'COMMUNITY' ? 'linear-gradient(135deg,#065F46,#10B981)' : 'linear-gradient(135deg,#1D4ED8,#3B82F6)', padding:'20px 24px 0', flexShrink:0, position:'relative', overflow:'hidden' }}>
              <div style={{ position:'absolute', right:-20, top:-20, width:90, height:90, borderRadius:'50%', background:'rgba(255,255,255,0.08)', pointerEvents:'none' }} />
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, position:'relative' }}>
                <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{ width:42, height:42, borderRadius:12, background:'rgba(255,255,255,0.18)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <Calendar size={20} color="#fff" />
                  </div>
                  <div>
                    <h2 style={{ fontSize:17, fontWeight:800, color:'#fff', margin:0, letterSpacing:'-0.025em' }}>{editingItem ? 'Edit Event' : 'Create Event'}</h2>
                    <p style={{ fontSize:12.5, color:'rgba(255,255,255,0.72)', margin:'2px 0 0' }}>Schedule a barangay event</p>
                  </div>
                </div>
                <button onClick={closeModal} style={{ width:30, height:30, borderRadius:8, background:'rgba(255,255,255,0.15)', border:'none', cursor:'pointer', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' }}
                  onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.28)'} onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,0.15)'}>
                  <X size={16}/>
                </button>
              </div>
              {/* Category pills */}
              <div style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:16, msOverflowStyle:'none', scrollbarWidth:'none' }}>
                {CATEGORIES.map(c => {
                  const active = form.category === c;
                  return (
                    <button key={c} type="button" onClick={() => setForm(p=>({...p, category:c}))}
                      style={{ padding:'5px 13px', borderRadius:100, fontSize:11.5, fontWeight:700, border:'none', cursor:'pointer', whiteSpace:'nowrap', transition:'all 0.15s', background: active ? '#fff' : 'rgba(255,255,255,0.15)', color: active ? '#1D4ED8' : 'rgba(255,255,255,0.9)', boxShadow: active ? '0 2px 8px rgba(0,0,0,0.15)' : 'none', letterSpacing:'0.04em' }}>
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div style={{ flex:1, overflowY:'auto', padding:'22px 24px', display:'flex', flexDirection:'column', gap:16 }}>
              {formError && <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'#FEF2F2', border:'1.5px solid #FECACA', borderRadius:10, fontSize:13, color:'#DC2626', fontWeight:500 }}><AlertCircle size={14}/>{formError}</div>}

              <div className="form-group">
                <label className="form-label">Event Title <span style={{color:'#EF4444'}}>*</span></label>
                <input className="form-input" value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} placeholder="e.g. Barangay Assembly Meeting" style={{fontSize:15,fontWeight:500}}/>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div className="form-group">
                  <label className="form-label">Date <span style={{color:'#EF4444'}}>*</span></label>
                  <input type="date" className="form-input" value={form.date} onChange={e=>setForm(p=>({...p,date:e.target.value}))} min={new Date().toISOString().split('T')[0]}/>
                  {form.date && <span style={{fontSize:11.5,color:'#64748b',marginTop:3,display:'block'}}>{new Date(form.date+'T00:00:00').toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Time <span style={{fontSize:11,color:'#94a3b8'}}>(use time picker or type)</span></label>
                  <input type="time" className="form-input" value={form.timeRaw || ''} onChange={e=>{const t=e.target.value;const[h,m]=t.split(':');const hr=parseInt(h);const ampm=hr>=12?'PM':'AM';const h12=hr%12||12;setForm(p=>({...p,timeRaw:t,time:`${h12}:${m} ${ampm}`}));}} style={{marginBottom:4}}/>
                  {form.time && <span style={{fontSize:11.5,color:'#2563eb',marginTop:2,display:'block',fontWeight:600}}>🕐 {form.time}</span>}
                </div>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div className="form-group">
                  <label className="form-label"><MapPin size={12} style={{verticalAlign:'middle',marginRight:4}}/>Location</label>
                  <input className="form-input" value={form.location} onChange={e=>setForm(p=>({...p,location:e.target.value}))} placeholder="e.g. Barangay Hall" list="location-suggestions"/>
                  <datalist id="location-suggestions">
                    <option value="Barangay Hall"/>
                    <option value="Barangay Health Center"/>
                    <option value="Covered Court"/>
                    <option value="Multi-Purpose Hall"/>
                    <option value="Chapel / Church"/>
                    <option value="Elementary School"/>
                    <option value="Purok 1 Area"/>
                    <option value="Purok 2 Area"/>
                    <option value="Purok 3 Area"/>
                  </datalist>
                  <span style={{fontSize:11.5,color:'#94a3b8',marginTop:3,display:'block'}}>Type or pick a common barangay location</span>
                </div>
                <div className="form-group">
                  <label className="form-label"><User size={12} style={{verticalAlign:'middle',marginRight:4}}/>Organizer</label>
                  <input className="form-input" value={form.organizer} onChange={e=>setForm(p=>({...p,organizer:e.target.value}))} placeholder="e.g. Barangay Captain"/>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" rows={3} value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} placeholder="Event details, agenda, or what residents should bring..."/>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div className="form-group">
                  <label className="form-label"><Bell size={12} style={{verticalAlign:'middle',marginRight:4}}/>SMS Reminder (days before)</label>
                  <input type="number" className="form-input" min={0} max={30} value={form.reminderDays} onChange={e=>setForm(p=>({...p,reminderDays:Number(e.target.value)}))}/>
                  <span style={{fontSize:11.5,color:'#94A3B8',display:'block',marginTop:4}}>Set 0 to disable SMS reminder</span>
                </div>
                <div className="form-group">
                  <label className="form-label"><Link size={12} style={{verticalAlign:'middle',marginRight:4}}/>Linked Module</label>
                  <select className="form-select" value={form.linkedModule} onChange={e=>setForm(p=>({...p,linkedModule:e.target.value}))}>
                    {MODULE_LINKS.map(m=><option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              {/* Preview */}
              {form.title && form.date && (
                <div style={{ background:'#F8FAFC', border:'1.5px solid #F0F4F8', borderRadius:14, padding:'13px 15px' }}>
                  <p style={{ fontSize:10.5, fontWeight:700, color:'#94A3B8', textTransform:'uppercase', letterSpacing:'.08em', margin:'0 0 8px' }}>Preview</p>
                  <div style={{ display:'flex', gap:12, alignItems:'center' }}>
                    {(() => { const d = new Date(form.date+'T00:00:00'); return (
                      <div style={{ width:48, height:54, borderRadius:11, background:'linear-gradient(135deg,#1D4ED8,#3B82F6)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:'0 3px 10px rgba(37,99,235,0.28)' }}>
                        <span style={{ fontSize:9, fontWeight:700, color:'rgba(255,255,255,0.85)', textTransform:'uppercase', letterSpacing:'.08em' }}>{d.toLocaleString('en',{month:'short'})}</span>
                        <span style={{ fontSize:20, fontWeight:800, color:'#fff', lineHeight:1.1 }}>{d.getDate()}</span>
                      </div>
                    ); })()}
                    <div>
                      <p style={{ fontSize:14, fontWeight:700, color:'#0F172A', margin:'0 0 3px' }}>{form.title}</p>
                      <p style={{ fontSize:12, color:'#64748B', margin:0 }}>
                        {form.time && <span><Clock size={11} style={{verticalAlign:'middle',marginRight:3}}/>{form.time} · </span>}
                        {form.location && <span><MapPin size={11} style={{verticalAlign:'middle',marginRight:3}}/>{form.location}</span>}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding:'14px 24px', borderTop:'1.5px solid #F0F4F8', display:'flex', justifyContent:'flex-end', background:'#FAFBFE', flexShrink:0, gap:10 }}>
              <button className="btn btn-secondary btn-md" onClick={closeModal} disabled={saving}>Cancel</button>
              <button className="btn btn-primary btn-md" onClick={handleSave} disabled={saving} style={{ minWidth:130 }}>
                {saving ? <><Loader size={15} className="animate-spin"/>Saving…</> : <><Save size={15}/>{editingItem ? 'Update Event' : 'Create Event'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Events;