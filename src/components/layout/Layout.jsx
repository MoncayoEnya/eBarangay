// src/components/layout/Layout.jsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Users, FileText, AlertTriangle,
  Megaphone, Calendar, Heart, HandHeart, Recycle,
  DollarSign, Shield as ShieldIcon, Settings,
  LogOut, BookOpen, Menu, X as XIcon, ChevronRight,
} from 'lucide-react';

import '../../styles/DesignSystem.css';
import '../../styles/Layout.css';
import logoImage from '../../assets/images/barangay_logo.jpg';
import BarangayChat from '../chat/BarangayChat';
import { useBarangayConfig } from '../../hooks/useBarangayConfig';
import Topbar from './Topbar';

const menuItems = [
  { path: '/dashboard',        icon: LayoutDashboard, label: 'Dashboard',       section: 'Main'       },
  { path: '/residents',        icon: Users,           label: 'Residents',       section: 'Main'       },
  { path: '/documents',        icon: FileText,        label: 'Documents',       section: 'Main'       },
  { path: '/incidents',        icon: AlertTriangle,   label: 'Incidents',       section: 'Services'   },
  { path: '/announcements',    icon: Megaphone,       label: 'Announcements',   section: 'Services'   },
  { path: '/events',           icon: Calendar,        label: 'Events',          section: 'Services'   },
  { path: '/health-services',  icon: Heart,           label: 'Health Services', section: 'Services'   },
  { path: '/social-welfare',   icon: HandHeart,       label: 'Social Welfare',  section: 'Services'   },
  { path: '/waste-management', icon: Recycle,         label: 'Waste Mgmt.',     section: 'Operations' },
  { path: '/finance',          icon: DollarSign,      label: 'Finance',         section: 'Operations' },
  { path: '/drrm',             icon: ShieldIcon,      label: 'DRRM',            section: 'Operations' },
  { path: '/settings',         icon: Settings,        label: 'Settings',        section: 'System'     },
];

const sections = ['Main', 'Services', 'Operations', 'System'];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { barangayName }        = useBarangayConfig();

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleLogout = async () => {
    try { await logout(); navigate('/login'); }
    catch (e) { console.error('Logout error:', e); }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div className="layout-wrapper">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay visible" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`modern-sidebar ${mobileOpen ? 'mobile-open' : ''}`}>

        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-container">
            <img src={logoImage} alt="Barangay Logo" className="logo-image" />
          </div>
          <div className="logo-text">
            <h1>e-Barangay</h1>
            <p>Management System</p>
          </div>
          <button
            className="mobile-sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {sections.map(section => {
            const items = menuItems.filter(m => m.section === section);
            return (
              <div key={section} className="nav-section">
                <span className="nav-section-label">{section}</span>
                {items.map((item) => {
                  const Icon   = item.icon;
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`nav-item ${active ? 'active' : ''}`}
                    >
                      {active && <div className="active-indicator" />}
                      <span className="nav-icon-wrap">
                        <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                      </span>
                      <span className="nav-label">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="sidebar-bottom">
          <a
            href="https://docs.ebarangay.com"
            target="_blank"
            rel="noopener noreferrer"
            className="help-card"
          >
            <div className="help-icon">
              <BookOpen size={15} strokeWidth={1.8} />
            </div>
            <div className="help-text">
              <p className="help-title">Documentation</p>
              <p className="help-subtitle">Guides &amp; Reference</p>
            </div>
            <ChevronRight size={14} className="help-arrow" />
          </a>

          <button onClick={handleLogout} className="logout-btn">
            <LogOut size={16} strokeWidth={1.8} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="main-content">
        <Topbar
          currentUser={currentUser}
          logout={logout}
          onMobileMenuOpen={() => setMobileOpen(true)}
        />
        <main className="page-content">{children}</main>
      </div>

      {/* AI Chatbot */}
      <BarangayChat barangayName={barangayName} />
    </div>
  );
}
