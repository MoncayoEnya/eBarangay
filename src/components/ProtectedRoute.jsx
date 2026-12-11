// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePermission } from '../hooks/useAuth';

// Map URL paths to permission module names
const PATH_MODULE_MAP = {
  '/dashboard':      'dashboard',
  '/residents':      'residents',
  '/documents':      'documents',
  '/incidents':      'incidents',
  '/announcements':  'announcements',
  '/events':         'events',
  '/engagement':     'announcements',
  '/health-services':'health',
  '/social-welfare': 'welfare',
  '/waste-management':'waste',
  '/finance':        'finance',
  '/drrm':           'drrm',
  '/settings':       'settings',
};

// Inner component so hooks run after auth is confirmed
function RoleGuard({ children }) {
  const location = useLocation();
  const module   = PATH_MODULE_MAP[location.pathname];

  // usePermission is safe to call here — currentUser is already confirmed non-null
  // FIX B-010: if module is known and user has no read access, redirect
  const hasAccess = usePermission(module || 'dashboard', 'read');

  if (module && !hasAccess) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}

export default function ProtectedRoute({ children }) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: 'var(--color-bg-primary, #f8fafc)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 40, height: 40,
            border: '3px solid #e2e8f0', borderTop: '3px solid #0ea5e9',
            borderRadius: '50%', animation: 'spin 0.8s linear infinite',
            margin: '0 auto 12px'
          }} />
          <p style={{ color: '#64748b', fontSize: 14 }}>Loading...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  // Auth confirmed — now check role
  return <RoleGuard>{children}</RoleGuard>;
}
