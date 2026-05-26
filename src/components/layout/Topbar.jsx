// src/components/layout/Topbar.jsx
import '../../styles/Topbar.css';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Bell, Settings, HelpCircle, ChevronDown,
  LogOut, User as UserIcon, X, Users, FileText,
  AlertTriangle, CheckCircle, Clock, Info,
  Loader2, Command, Menu, BookOpen, Keyboard,
  Phone, MapPin, LayoutDashboard, Megaphone,
  Calendar, Heart, HandHeart, Recycle,
  DollarSign, Shield
} from 'lucide-react';

import { db } from '../../services/firebase';
import {
  collection, query, orderBy, limit,
  onSnapshot, where, Timestamp
} from 'firebase/firestore';

import { searchResidents } from '../../services/residentsService';
import { searchDocuments }  from '../../services/documentsService';
import { searchIncidents }  from '../../services/incidentsService';

/* ─── tiny debounce ──────────────────────────────── */
function useDebounce(value, delay) {
  const [dv, setDv] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDv(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return dv;
}

/* ─── nav quick links ────────────────────────────── */
const NAV_LINKS = [
  { label: 'Dashboard',       path: '/dashboard',       icon: LayoutDashboard },
  { label: 'Residents',       path: '/residents',       icon: Users           },
  { label: 'Documents',       path: '/documents',       icon: FileText        },
  { label: 'Incidents',       path: '/incidents',       icon: AlertTriangle   },
  { label: 'Announcements',   path: '/announcements',   icon: Megaphone       },
  { label: 'Events',          path: '/events',          icon: Calendar        },
  { label: 'Health Services', path: '/health-services', icon: Heart           },
  { label: 'Social Welfare',  path: '/social-welfare',  icon: HandHeart       },
  { label: 'Waste Management',path: '/waste-management',icon: Recycle         },
  { label: 'Finance',         path: '/finance',         icon: DollarSign      },
  { label: 'DRRM',            path: '/drrm',            icon: Shield          },
  { label: 'Settings',        path: '/settings',        icon: Settings        },
];

const NOTIF_ICONS = {
  info:    <Info    size={14} />,
  warning: <AlertTriangle size={14} />,
  success: <CheckCircle   size={14} />,
  error:   <X       size={14} />,
};
const NOTIF_COLORS = {
  info:    '#2563EB',
  warning: '#D97706',
  success: '#059669',
  error:   '#DC2626',
};

/* ─── Format Firestore timestamp ─────────────────── */
function formatTime(ts) {
  if (!ts) return '';
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60)   return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/* ─── Map Firestore docs to notification objects ─── */
function mapDocumentToNotif(doc, type) {
  const d = doc.data();
  switch (type) {
    case 'document':
      return {
        id: `doc-${doc.id}`,
        type: 'info',
        title: `Document Request: ${d.documentType || 'Clearance'}`,
        body:  `${d.requester?.name || 'A resident'} requested a document.`,
        time:  formatTime(d.systemInfo?.createdAt || d.createdAt),
        ts:    (d.systemInfo?.createdAt || d.createdAt)?.toMillis?.() || 0,
        path:  '/documents',
        read:  false,
      };
    case 'incident':
      return {
        id: `inc-${doc.id}`,
        type: 'warning',
        title: `Incident: ${d.category || d.type || 'Report'}`,
        body:  d.narrative || d.description || `Case ${d.caseNumber || ''}`,
        time:  formatTime(d.systemInfo?.createdAt || d.createdAt),
        ts:    (d.systemInfo?.createdAt || d.createdAt)?.toMillis?.() || 0,
        path:  '/incidents',
        read:  false,
      };
    case 'resident':
      return {
        id: `res-${doc.id}`,
        type: 'success',
        title: 'New Resident Registered',
        body:  `${d.personalInfo?.firstName || ''} ${d.personalInfo?.lastName || ''} was added.`,
        time:  formatTime(d.systemInfo?.createdAt || d.createdAt),
        ts:    (d.systemInfo?.createdAt || d.createdAt)?.toMillis?.() || 0,
        path:  '/residents',
        read:  false,
      };
    default: return null;
  }
}

/* ─── useRealNotifications hook ──────────────────── */
function useRealNotifications() {
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const readSet = useRef(new Set(JSON.parse(localStorage.getItem('tb-read-notifs') || '[]')));

  useEffect(() => {
    const sinceMs  = Date.now() - 7 * 24 * 60 * 60 * 1000; // last 7 days
    const since    = Timestamp.fromMillis(sinceMs);
    const combined = {};

    const markMerge = (items, type) => {
      items.forEach(item => {
        const n = mapDocumentToNotif(item, type);
        if (n) {
          n.read = readSet.current.has(n.id);
          combined[n.id] = n;
        }
      });
      const sorted = Object.values(combined).sort((a, b) => b.ts - a.ts).slice(0, 12);
      setNotifs(sorted);
      setLoading(false);
    };

    const unsubs = [];

    // Documents — last 7 days
    try {
      const q1 = query(collection(db, 'documents'), orderBy('systemInfo.createdAt', 'desc'), limit(5));
      unsubs.push(onSnapshot(q1, snap => markMerge(snap.docs, 'document'), () => {}));
    } catch (_) {}

    // Incidents
    try {
      const q2 = query(collection(db, 'incidents'), orderBy('systemInfo.createdAt', 'desc'), limit(5));
      unsubs.push(onSnapshot(q2, snap => markMerge(snap.docs, 'incident'), () => {}));
    } catch (_) {}

    // Residents — newly registered
    try {
      const q3 = query(collection(db, 'residents'), orderBy('systemInfo.createdAt', 'desc'), limit(4));
      unsubs.push(onSnapshot(q3, snap => markMerge(snap.docs, 'resident'), () => {}));
    } catch (_) {}

    return () => unsubs.forEach(u => u());
  }, []);

  const markRead = useCallback((id) => {
    readSet.current.add(id);
    localStorage.setItem('tb-read-notifs', JSON.stringify([...readSet.current]));
    setNotifs(ns => ns.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifs(ns => {
      ns.forEach(n => readSet.current.add(n.id));
      localStorage.setItem('tb-read-notifs', JSON.stringify([...readSet.current]));
      return ns.map(n => ({ ...n, read: true }));
    });
  }, []);

  const dismiss = useCallback((id) => {
    readSet.current.add(id);
    localStorage.setItem('tb-read-notifs', JSON.stringify([...readSet.current]));
    setNotifs(ns => ns.filter(n => n.id !== id));
  }, []);

  return { notifs, loading, markRead, markAllRead, dismiss };
}

/* ─── Result row ──────────────────────────────────── */
function ResultRow({ icon, label, sublabel, onClick }) {
  return (
    <button className="tb-result-row" onClick={onClick}>
      <span className="tb-result-icon">{icon}</span>
      <span className="tb-result-text">
        <span className="tb-result-label">{label}</span>
        {sublabel && <span className="tb-result-sub">{sublabel}</span>}
      </span>
    </button>
  );
}

/* ══════════════════════════════════════════════════
   GLOBAL SEARCH PALETTE
══════════════════════════════════════════════════ */
function GlobalSearch({ onClose }) {
  const navigate = useNavigate();
  const [query,   setQuery]   = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ residents: [], documents: [], incidents: [] });
  const debouncedQ = useDebounce(query, 340);
  const inputRef   = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (!debouncedQ.trim()) {
      setResults({ residents: [], documents: [], incidents: [] });
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([
      searchResidents(debouncedQ).catch(() => ({ success: false })),
      searchDocuments(debouncedQ).catch(() => ({ success: false })),
      searchIncidents(debouncedQ).catch(() => ({ success: false })),
    ]).then(([r, d, i]) => {
      if (cancelled) return;
      setResults({
        residents: r.success ? r.data.slice(0, 5) : [],
        documents: d.success ? d.data.slice(0, 5) : [],
        incidents: i.success ? i.data.slice(0, 5) : [],
      });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [debouncedQ]);

  const go = (path) => { navigate(path); onClose(); };
  const totalResults = results.residents.length + results.documents.length + results.incidents.length;
  const hasQuery = debouncedQ.trim().length > 0;

  return (
    <div className="tb-palette-backdrop" onClick={onClose}>
      <div className="tb-palette" onClick={e => e.stopPropagation()}>
        <div className="tb-palette-header">
          <Search size={18} className="tb-palette-search-icon" />
          <input
            ref={inputRef}
            className="tb-palette-input"
            placeholder="Search residents, documents, incidents, pages…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && onClose()}
          />
          {loading && <Loader2 size={16} className="tb-palette-loader" />}
          {!loading && query && (
            <button className="tb-palette-clear" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
          <kbd className="tb-palette-esc">Esc</kbd>
        </div>

        <div className="tb-palette-body">
          {!hasQuery && (
            <div className="tb-palette-section">
              <p className="tb-palette-section-label">Quick Navigation</p>
              <div className="tb-palette-grid">
                {NAV_LINKS.map(l => {
                  const Icon = l.icon;
                  return (
                  <button key={l.path} className="tb-palette-nav-item" onClick={() => go(l.path)}>
                    <Icon size={15} className="tb-nav-icon" />
                    <span>{l.label}</span>
                  </button>
                  );
                })}
              </div>
            </div>
          )}

          {hasQuery && !loading && totalResults === 0 && (
            <div className="tb-palette-empty">
              <Search size={28} />
              <p>No results for <strong>"{debouncedQ}"</strong></p>
              <span>Try different keywords or browse pages above</span>
            </div>
          )}

          {hasQuery && results.residents.length > 0 && (
            <div className="tb-palette-section">
              <p className="tb-palette-section-label"><Users size={12} /> Residents ({results.residents.length})</p>
              {results.residents.map(r => (
                <ResultRow
                  key={r.id}
                  icon={<Users size={14} />}
                  label={`${r.personalInfo?.firstName || ''} ${r.personalInfo?.lastName || ''}`}
                  sublabel={r.address?.purok ? `Purok ${r.address.purok}` : r.address?.fullAddress}
                  onClick={() => go('/residents')}
                />
              ))}
            </div>
          )}

          {hasQuery && results.documents.length > 0 && (
            <div className="tb-palette-section">
              <p className="tb-palette-section-label"><FileText size={12} /> Documents ({results.documents.length})</p>
              {results.documents.map(d => (
                <ResultRow
                  key={d.id}
                  icon={<FileText size={14} />}
                  label={d.documentType || d.requestId || 'Document'}
                  sublabel={d.requester?.name || d.status}
                  onClick={() => go('/documents')}
                />
              ))}
            </div>
          )}

          {hasQuery && results.incidents.length > 0 && (
            <div className="tb-palette-section">
              <p className="tb-palette-section-label"><AlertTriangle size={12} /> Incidents ({results.incidents.length})</p>
              {results.incidents.map(i => (
                <ResultRow
                  key={i.id}
                  icon={<AlertTriangle size={14} />}
                  label={i.caseNumber || i.category || 'Incident'}
                  sublabel={i.complainant?.name || i.location}
                  onClick={() => go('/incidents')}
                />
              ))}
            </div>
          )}
        </div>

        <div className="tb-palette-footer">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   NOTIFICATIONS PANEL — real Firebase data
══════════════════════════════════════════════════ */
function NotifPanel({ onClose }) {
  const navigate = useNavigate();
  const { notifs, loading, markRead, markAllRead, dismiss } = useRealNotifications();
  const unread = notifs.filter(n => !n.read).length;

  const handleClick = (n) => {
    markRead(n.id);
    navigate(n.path || '/dashboard');
    onClose();
  };

  return (
    <>
      <div className="tb-notif-backdrop" onClick={onClose} />
      <div className="tb-notif-panel">
        <div className="tb-notif-header">
          <div>
            <h3 className="tb-notif-title">Notifications</h3>
            {unread > 0 && <span className="tb-notif-count">{unread} unread</span>}
          </div>
          {unread > 0 && (
            <button className="tb-notif-mark-all" onClick={markAllRead}>
              <CheckCircle size={13} /> Mark all read
            </button>
          )}
        </div>

        <div className="tb-notif-list">
          {loading && (
            <div className="tb-notif-empty">
              <Loader2 size={22} style={{ animation: 'spin 0.8s linear infinite' }} />
              <p style={{ marginTop: 8 }}>Loading…</p>
            </div>
          )}
          {!loading && notifs.length === 0 && (
            <div className="tb-notif-empty">
              <Bell size={28} />
              <p>All caught up!</p>
            </div>
          )}
          {!loading && notifs.map(n => (
            <div
              key={n.id}
              className={`tb-notif-item ${n.read ? '' : 'unread'}`}
              onClick={() => handleClick(n)}
            >
              <span className="tb-notif-dot" style={{ background: NOTIF_COLORS[n.type] }}>
                {NOTIF_ICONS[n.type]}
              </span>
              <div className="tb-notif-content">
                <p className="tb-notif-item-title">{n.title}</p>
                <p className="tb-notif-item-body">{n.body}</p>
                <p className="tb-notif-item-time"><Clock size={10} /> {n.time}</p>
              </div>
              <button
                className="tb-notif-dismiss"
                onClick={e => { e.stopPropagation(); dismiss(n.id); }}
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════
   HELP PANEL — functional links
══════════════════════════════════════════════════ */
function HelpPanel({ onClose }) {
  const navigate = useNavigate();

  const helpItems = [
    {
      icon: <BookOpen size={16} />,
      title: 'User Guide',
      desc: 'Step-by-step instructions for all modules',
      action: null,
      tag: null,
    },
    {
      icon: <Keyboard size={16} />,
      title: 'Keyboard Shortcuts',
      desc: (
        <span>
          <kbd style={{ background:'#f1f5f9', border:'1px solid #e2e8f0', borderRadius:4, padding:'1px 5px', fontSize:11 }}>Ctrl K</kbd>
          {' '}Global Search &nbsp;·&nbsp;
          <kbd style={{ background:'#f1f5f9', border:'1px solid #e2e8f0', borderRadius:4, padding:'1px 5px', fontSize:11 }}>Esc</kbd>
          {' '}Close
        </span>
      ),
      action: null,
      tag: null,
    },
    {
      icon: <Users size={16} />,
      title: 'Manage Residents',
      desc: 'Add, edit, and view resident records',
      action: () => { navigate('/residents'); onClose(); },
      tag: 'Go',
    },
    {
      icon: <FileText size={16} />,
      title: 'Process Documents',
      desc: 'Issue barangay clearances & certificates',
      action: () => { navigate('/documents'); onClose(); },
      tag: 'Go',
    },
    {
      icon: <AlertTriangle size={16} />,
      title: 'Incident Reports',
      desc: 'View and manage filed incident cases',
      action: () => { navigate('/incidents'); onClose(); },
      tag: 'Go',
    },
    {
      icon: <MapPin size={16} />,
      title: 'Barangay Map',
      desc: 'View purok boundaries and landmarks',
      action: () => { navigate('/dashboard'); onClose(); },
      tag: 'Go',
    },
    {
      icon: <Phone size={16} />,
      title: 'Contact Support',
      desc: 'support@ebarangay.gov.ph · (082) 000-0000',
      action: () => window.open('mailto:support@ebarangay.gov.ph'),
      tag: null,
    },
  ];

  return (
    <>
      <div className="tb-notif-backdrop" onClick={onClose} />
      <div className="tb-notif-panel tb-help-panel">
        <div className="tb-notif-header">
          <h3 className="tb-notif-title">Help & Support</h3>
          <button className="tb-icon-close" onClick={onClose}><X size={15} /></button>
        </div>
        <div className="tb-notif-list">
          {helpItems.map((item, i) => (
            <div
              key={i}
              className={`tb-help-item ${item.action ? 'clickable' : ''}`}
              onClick={item.action || undefined}
            >
              <span className="tb-help-icon">{item.icon}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="tb-notif-item-title">{item.title}</p>
                <p className="tb-notif-item-body">{item.desc}</p>
              </div>
              {item.tag && (
                <span style={{
                  padding: '2px 8px',
                  background: '#eff6ff',
                  color: '#2563eb',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  flexShrink: 0,
                }}>
                  {item.tag}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════
   MAIN TOPBAR EXPORT
══════════════════════════════════════════════════ */
export default function Topbar({ currentUser, logout, onMobileMenuOpen }) {
  const navigate = useNavigate();

  const [showSearch,   setShowSearch]   = useState(false);
  const [showNotif,    setShowNotif]    = useState(false);
  const [showHelp,     setShowHelp]     = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Use a separate lightweight unread count (from localStorage cache)
  const [liveUnread, setLiveUnread] = useState(0);

  // Lightweight listener just for badge count
  useEffect(() => {
    const readSet = new Set(JSON.parse(localStorage.getItem('tb-read-notifs') || '[]'));
    let count = 0;
    const unsubs = [];

    const tryListen = (col) => {
      try {
        const q = query(collection(db, col), orderBy('systemInfo.createdAt', 'desc'), limit(5));
        unsubs.push(onSnapshot(q, snap => {
          count = 0;
          snap.docs.forEach(d => {
            const id = `${col.slice(0,3)}-${d.id}`;
            if (!readSet.has(id)) count++;
          });
          setLiveUnread(count);
        }, () => {}));
      } catch (_) {}
    };

    tryListen('documents');
    tryListen('incidents');
    return () => unsubs.forEach(u => u());
  }, []);

  /* Ctrl+K / ⌘K shortcut */
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(s => !s);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const getUserInitials = () => {
    if (currentUser?.profile?.name) {
      return currentUser.profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return currentUser?.email?.slice(0, 2).toUpperCase() || 'AU';
  };

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); }
    catch (e) { console.error(e); }
  };

  const toggleNotif = () => { setShowNotif(s => !s); setShowHelp(false); setShowUserMenu(false); };
  const toggleHelp  = () => { setShowHelp(s => !s);  setShowNotif(false); setShowUserMenu(false); };
  const toggleUser  = () => { setShowUserMenu(s => !s); setShowNotif(false); setShowHelp(false); };

  const displayUnread = liveUnread > 9 ? '9+' : liveUnread || 0;

  return (
    <>
      <header className="tb-bar">
        {/* Mobile menu open */}
        <button
          className="tb-mobile-menu-btn"
          onClick={onMobileMenuOpen}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        {/* Left: search trigger */}
        <div className="tb-left">
          <button
            className="tb-search-trigger"
            onClick={() => setShowSearch(true)}
            aria-label="Open search"
          >
            <Search size={15} className="tb-search-trigger-icon" />
            <span className="tb-search-trigger-text">
              Search residents, documents, incidents…
            </span>
            <kbd className="tb-search-kbd">
              <Command size={10} />K
            </kbd>
          </button>
        </div>

        {/* Right: actions */}
        <div className="tb-right">
          {/* Help */}
          <div className="tb-panel-anchor">
            <button
              className={`tb-icon-btn ${showHelp ? 'active' : ''}`}
              onClick={toggleHelp}
              title="Help & Support"
            >
              <HelpCircle size={18} />
            </button>
            {showHelp && <HelpPanel onClose={() => setShowHelp(false)} />}
          </div>

          {/* Settings */}
          <button
            className="tb-icon-btn"
            onClick={() => navigate('/settings')}
            title="Settings"
          >
            <Settings size={18} />
          </button>

          {/* Notifications */}
          <div className="tb-panel-anchor">
            <button
              className={`tb-icon-btn tb-notif-btn ${showNotif ? 'active' : ''}`}
              onClick={toggleNotif}
              title="Notifications"
            >
              <Bell size={18} />
              {displayUnread > 0 && (
                <span className="tb-badge">{displayUnread}</span>
              )}
            </button>
            {showNotif && <NotifPanel onClose={() => setShowNotif(false)} />}
          </div>

          <div className="tb-divider" />

          {/* User menu */}
          <div className="tb-panel-anchor">
            <button className="tb-user-btn" onClick={toggleUser}>
              <div className="tb-avatar">{getUserInitials()}</div>
              <div className="tb-user-info">
                <span className="tb-user-name">
                  {currentUser?.profile?.name || 'Admin User'}
                </span>
                <span className="tb-user-role">
                  {currentUser?.profile?.role || 'Staff'}
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`tb-chevron ${showUserMenu ? 'rotated' : ''}`}
              />
            </button>

            {showUserMenu && (
              <>
                <div className="tb-notif-backdrop" onClick={() => setShowUserMenu(false)} />
                <div className="tb-user-dropdown">
                  <div className="tb-dropdown-header">
                    <div className="tb-avatar lg">{getUserInitials()}</div>
                    <div>
                      <p className="tb-dropdown-name">
                        {currentUser?.profile?.name || 'Admin User'}
                      </p>
                      <p className="tb-dropdown-email">
                        {currentUser?.email || 'admin@barangay.com'}
                      </p>
                      <span className="tb-dropdown-role-badge">
                        {currentUser?.profile?.role || 'Staff'}
                      </span>
                    </div>
                  </div>
                  <div className="tb-dropdown-items">
                    <button
                      className="tb-dropdown-item"
                      onClick={() => { setShowUserMenu(false); navigate('/settings'); }}
                    >
                      <UserIcon size={15} /> Profile Settings
                    </button>
                    <button
                      className="tb-dropdown-item"
                      onClick={() => { setShowUserMenu(false); navigate('/settings'); }}
                    >
                      <Settings size={15} /> Account Settings
                    </button>
                  </div>
                  <div className="tb-dropdown-divider" />
                  <div className="tb-dropdown-items">
                    <button className="tb-dropdown-item danger" onClick={handleLogout}>
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Palette */}
      {showSearch && <GlobalSearch onClose={() => setShowSearch(false)} />}
    </>
  );
}