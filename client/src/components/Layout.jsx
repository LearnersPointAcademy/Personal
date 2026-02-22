import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ShieldCheck,
  Settings,
  HardDrive,
  LogOut,
} from 'lucide-react';

export default function Layout() {
  const { admin, logout } = useAuth();

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/members', icon: Users, label: 'Members' },
    { to: '/payments', icon: CreditCard, label: 'Payments' },
  ];

  if (admin?.role === 'superadmin') {
    navItems.push(
      { to: '/admins', icon: ShieldCheck, label: 'Admin Management' },
      { to: '/settings', icon: Settings, label: 'Settings' },
      { to: '/backups', icon: HardDrive, label: 'Backup & Restore' }
    );
  }

  const initials = admin?.full_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'AD';

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>NIS Fee Manager</h1>
          <p>Membership Fee Management</p>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="admin-info">
            <div className="admin-avatar">{initials}</div>
            <div>
              <div className="admin-name">{admin?.full_name}</div>
              <div className="admin-role">{admin?.role}</div>
            </div>
          </div>
          <button
            onClick={logout}
            style={{
              marginTop: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'none',
              border: 'none',
              color: 'var(--gray-400)',
              fontSize: '0.8125rem',
              cursor: 'pointer',
              padding: '0.375rem 0',
            }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
