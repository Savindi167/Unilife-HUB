import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Login.module.css';

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function Login() {
  const [mode,     setMode]     = useState('login');   // 'login' | 'register'
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [showPw,   setShowPw]   = useState(false);

  const { login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const from      = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation
    if (mode === 'register') {
      if (!name.trim() || name.trim().length < 2)
        return setError('Please enter your full name (at least 2 characters).');
      if (name.trim().length > 100)
        return setError('Name must be 100 characters or fewer.');
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError('Please enter a valid email address.');
    if (password.length < 6)
      return setError('Password must be at least 6 characters.');

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body     = mode === 'login'
        ? { email: email.trim().toLowerCase(), password }
        : { name: name.trim(), email: email.trim().toLowerCase(), password };

      const res  = await fetch(`${API}${endpoint}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) return setError(data.error || 'Something went wrong.');

      login(data);            // store token + user in context + localStorage
      navigate(from, { replace: true });
    } catch {
      setError('Cannot reach the server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      {/* Decorative blobs */}
      <div className={styles.blob1} aria-hidden="true" />
      <div className={styles.blob2} aria-hidden="true" />

      <div className={styles.card}>
        {/* Header */}
        <div className={styles.header}>
          <span className={styles.logo}>🧘</span>
          <h1 className={styles.title}>WellBeing<span className={styles.accent}>Hub</span></h1>
          <p className={styles.sub}>Smart Well-being for Students</p>
        </div>

        {/* Tab switcher */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${mode === 'login' ? styles.tabActive : ''}`}
            onClick={() => { setMode('login'); setError(''); }}
            type="button"
          >
            Sign In
          </button>
          <button
            className={`${styles.tab} ${mode === 'register' ? styles.tabActive : ''}`}
            onClick={() => { setMode('register'); setError(''); }}
            type="button"
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="name">Full Name</label>
              <input
                id="name"
                className={styles.input}
                type="text"
                placeholder="e.g. Deshan Perera"
                value={name}
                onChange={e => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">Email Address</label>
            <input
              id="email"
              className={styles.input}
              type="email"
              placeholder="student@unilife.ac.lk"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">Password</label>
            <div className={styles.pwWrap}>
              <input
                id="password"
                className={styles.input}
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPw(p => !p)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={loading}
          >
            {loading ? '...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Demo credentials hint */}
        <div className={styles.demo}>
          <p className={styles.demoTitle}>Demo Accounts</p>
          <div className={styles.demoGrid}>
            <div className={styles.demoCard} onClick={() => { setEmail('deshan@unilife.ac.lk'); setPassword('Student@123'); setMode('login'); }}>
              <span className={styles.demoIcon}>👨‍🎓</span>
              <div>
                <p className={styles.demoName}>Deshan Perera</p>
                <p className={styles.demoCred}>deshan@unilife.ac.lk</p>
                <p className={styles.demoCred}>Student@123</p>
              </div>
            </div>
            <div className={styles.demoCard} onClick={() => { setEmail('amal@unilife.ac.lk'); setPassword('Student@456'); setMode('login'); }}>
              <span className={styles.demoIcon}>👨‍🎓</span>
              <div>
                <p className={styles.demoName}>Amal Silva</p>
                <p className={styles.demoCred}>amal@unilife.ac.lk</p>
                <p className={styles.demoCred}>Student@456</p>
              </div>
            </div>
          </div>
          <p className={styles.demoHint}>Click a card to auto-fill credentials</p>
        </div>
      </div>
    </div>
  );
}
