import React from 'react';
import { Link } from 'react-router-dom';
import styles from './AlertBanner.module.css';

/**
 * AlertBanner
 * type: 'warning' | 'info' | 'success' | 'danger'
 * actionTo: optional react-router link
 */
export default function AlertBanner({ type = 'info', icon, message, actionLabel, actionTo }) {
  return (
    <div className={`${styles.banner} ${styles[type]}`} role="alert">
      {icon && <span className={styles.icon}>{icon}</span>}
      <span className={styles.msg}>{message}</span>
      {actionTo && actionLabel && (
        <Link to={actionTo} className={styles.action}>{actionLabel} →</Link>
      )}
    </div>
  );
}
