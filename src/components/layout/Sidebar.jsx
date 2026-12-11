// src/components/layout/Sidebar.jsx
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { X, HelpCircle, LogOut } from 'lucide-react';
import { sidebarNav } from '../../data/sidebarNav.js';
import { useAuth, usePermission } from '../../hooks/useAuth';
import logoImage from '../../assets/images/barangay_logo.jpg';
import '../../styles/Sidebar.css';

const PATH_MODULE = {
  '/dashboard':       'dashboard',
  '/residents':       'residents',
  '/documents':       'documents',
  '/incidents':       'incidents',
  '/announcements':   'announcements',
  '/events':          'events',
  '/engagement':      'announcements',
  '/drrm':            'drrm',
  '/waste-management':'waste',
  '/social-welfare':  'welfare',
  '/health-services': 'health',
  '/finance':         'finance',
  '/settings':        'settings',
};

function NavLink({ item, onClick }) {
  const module  = PATH_MODULE[item.path];
  const canRead = usePermission(module, 'read');
  const location = useLocation();

  if (!canRead) return null;

  const Icon     = item.icon;
  const isActive = location.pathname === item.path;

  return (
    <Link
      to={item.path}
      className={`sb-link ${isActive ? 'sb-link-active' : ''}`}
      onClick={onClick}
    >
      {isActive && <span className="sb-active-bar" />}
      <span className="sb-link-icon-wrap">
        <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
      </span>
      <span className="sb-link-label">{item.label}</span>
      {item.badge && <span className="sb-badge">{item.badge}</span>}
    </Link>
  );
}

export default function Sidebar({ isOpen, setIsOpen }) {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const userName    = currentUser?.profile?.name || currentUser?.name || 'Barangay Staff';
  const userRole    = currentUser?.profile?.role || 'staff';
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const roleLabel = {
    chairman:      'Administrator',
    secretary:     'Secretary',
    treasurer:     'Treasurer',
    kagawad:       'Kagawad',
    health_worker: 'Health Worker',
    staff:         'Staff',
  }[userRole] || 'Staff';

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); }
    catch (e) { console.error(e); }
  };

  const sections = [
    { label: 'Main',       paths: ['/dashboard', '/residents', '/documents'] },
    { label: 'Services',   paths: ['/incidents', '/announcements', '/events', '/engagement', '/social-welfare', '/health-services'] },
    { label: 'Operations', paths: ['/drrm', '/waste-management', '/finance'] },
    { label: 'System',     paths: ['/settings'] },
  ];

  return (
    <>
      {isOpen && <div className="sb-overlay" onClick={() => setIsOpen(false)} />}

      <aside className={`sb-root ${isOpen ? 'sb-open' : ''}`}>

        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-logo-wrap">
            <img src={logoImage} alt="Barangay Logo" className="sb-logo-img" />
          </div>
          <div className="sb-brand-text">
            <span className="sb-brand-name">eBarangay</span>
            <span className="sb-brand-sub">Management System</span>
          </div>
          <button className="sb-close-btn" onClick={() => setIsOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        {/* User card */}
        <div className="sb-user-card">
          <div className="sb-user-avatar">{userInitials}</div>
          <div className="sb-user-info">
            <span className="sb-user-name">{userName}</span>
            <span className="sb-user-role">{roleLabel}</span>
          </div>
          <div className="sb-user-dot" title="Online" />
        </div>

        {/* Navigation */}
        <nav className="sb-nav">
          {sections.map(section => {
            const items = sidebarNav.filter(n => section.paths.includes(n.path));
            return (
              <div key={section.label} className="sb-section">
                <span className="sb-section-label">{section.label}</span>
                {items.map(item => (
                  <NavLink key={item.path} item={item} onClick={() => setIsOpen(false)} />
                ))}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="sb-footer">
          <div className="sb-help-card">
            <div className="sb-help-icon">
              <HelpCircle size={17} strokeWidth={1.8} />
            </div>
            <div className="sb-help-text">
              <span className="sb-help-title">Need Help?</span>
              <span className="sb-help-sub">View documentation</span>
            </div>
          </div>

          <button className="sb-logout-btn" onClick={handleLogout}>
            <LogOut size={16} strokeWidth={1.8} />
            <span>Logout</span>
          </button>

          <p className="sb-version">v1.0.0 &mdash; {new Date().getFullYear()}</p>
        </div>

      </aside>
    </>
  );
}