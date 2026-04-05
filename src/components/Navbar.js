import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

export const NAV_ITEMS = [
  { to: '/',          icon: '📊', label: 'Dashboard',     end: true  },
  { to: '/checkin',   icon: '✏️', label: 'Check-in'               },
  { to: '/activity',  icon: '⏱️', label: 'Activity Timer'         },
  { to: '/habits',    icon: '🎯', label: 'Habits'                  },
  { to: '/history',   icon: '📅', label: 'History'                 },
  { to: '/reminders', icon: '🔔', label: 'Reminders'               },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={styles.navbar} aria-label="Main navigation">
      {/* ── Brand ── */}
      <NavLink to="/" className={styles.brand} aria-label="WellBeing Hub home">
        <span className={styles.brandIcon} aria-hidden="true">🧘</span>
        <span>WellBeing<span className={styles.accent}>Hub</span></span>
      </NavLink>

      {/* ── Links (desktop) ── */}
      <div className={`${styles.links} ${open ? styles.open : ''}`} role="menubar">
        {NAV_ITEMS.map(({ to, icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            role="menuitem"
            className={({ isActive }) => `${styles.link}${isActive ? ` ${styles.active}` : ''}`}
            onClick={() => setOpen(false)}
          >
            <span className={styles.linkIcon} aria-hidden="true">{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </div>

      {/* ── Hamburger (mobile) ── */}
      <button
        className={styles.hamburger}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
      >
        <span className={`${styles.bar} ${open ? styles.barOpen1 : ''}`} />
        <span className={`${styles.bar} ${open ? styles.barOpen2 : ''}`} />
        <span className={`${styles.bar} ${open ? styles.barOpen3 : ''}`} />
      </button>

      {/* ── User info + logout ── */}
      {user && (
        <div className={styles.userArea}>
          <span className={styles.userAvatar}>{user.name?.[0]?.toUpperCase() ?? '?'}</span>
          <span className={styles.userName}>{user.name}</span>
          <button className={styles.logoutBtn} onClick={handleLogout} title="Sign out">
            🚪
          </button>
        </div>
      )}
    </nav>
  );
}
