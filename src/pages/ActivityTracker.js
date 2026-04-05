import React, { useState, useEffect, useRef, useCallback } from 'react';
import styles from './ActivityTracker.module.css';

const ACTIVITIES = [
  { key: 'coding',   icon: '💻', label: 'Coding',    breakMins: 30, tips: ['Stretch your neck', 'Rest your eyes (20-20-20 rule)', 'Stand up and walk'] },
  { key: 'studying', icon: '📚', label: 'Studying',  breakMins: 45, tips: ['Drink water', 'Do a quick stretch', 'Breathe deeply'] },
  { key: 'reading',  icon: '📖', label: 'Reading',   breakMins: 20, tips: ['Blink and rest your eyes', 'Sit up straight', 'Take a breath of fresh air'] },
  { key: 'writing',  icon: '✍️', label: 'Writing',   breakMins: 40, tips: ['Shake out your hands', 'Drink some water', 'Walk for 2 minutes'] },
  { key: 'exercise', icon: '🏃', label: 'Exercise',  breakMins: 15, tips: ['Hydrate well', 'Cool down properly', 'Rest your muscles'] },
  { key: 'design',   icon: '🎨', label: 'Design',    breakMins: 35, tips: ['Step away from the screen', 'Rest your eyes', 'Walk outside briefly'] },
];

const fmt = (secs) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const sendNotif = (title, body) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.ico' });
  }
};

const STATUS = { IDLE: 'idle', RUNNING: 'running', PAUSED: 'paused', BREAK: 'break' };

export default function ActivityTracker() {
  const [selected, setSelected] = useState(null);
  const [status,   setStatus]   = useState(STATUS.IDLE);
  const [elapsed,  setElapsed]  = useState(0);          // seconds
  const [sessions, setSessions] = useState([]);
  const [notifPerm, setNotifPerm] = useState(Notification?.permission ?? 'default');
  const [toast,    setToast]    = useState(null);

  const intervalRef  = useRef(null);
  const breakTimeout = useRef(null);
  const startTime    = useRef(null);

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const clearTimers = useCallback(() => {
    clearInterval(intervalRef.current);
    clearTimeout(breakTimeout.current);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const requestNotif = async () => {
    if ('Notification' in window) {
      const p = await Notification.requestPermission();
      setNotifPerm(p);
    }
  };

  const startSession = (activity) => {
    setSelected(activity);
    setElapsed(0);
    setStatus(STATUS.RUNNING);
    startTime.current = Date.now();

    intervalRef.current = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);

    // Schedule break reminder
    breakTimeout.current = setTimeout(() => {
      sendNotif(
        `⏰ Break time! (${activity.label})`,
        `You've been ${activity.label.toLowerCase()} for ${activity.breakMins} min. Take a short break!`
      );
      showToast(`⏰ Break time! ${activity.tips[Math.floor(Math.random() * activity.tips.length)]}`, 'break');
    }, activity.breakMins * 60 * 1000);

    showToast(`⏱️ ${activity.label} session started! Reminder in ${activity.breakMins} min.`);
  };

  const pauseResume = () => {
    if (status === STATUS.RUNNING) {
      clearInterval(intervalRef.current);
      setStatus(STATUS.PAUSED);
    } else if (status === STATUS.PAUSED) {
      intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
      setStatus(STATUS.RUNNING);
    }
  };

  const stopSession = () => {
    clearTimers();
    if (selected && elapsed > 5) {
      setSessions((s) => [
        {
          id:       Date.now(),
          activity: selected,
          duration: elapsed,
          time:     new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
          date:     new Date().toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        },
        ...s,
      ].slice(0, 15));
    }
    setSelected(null);
    setElapsed(0);
    setStatus(STATUS.IDLE);
    showToast('✅ Session saved!');
  };

  const breakDone = () => {
    setStatus(STATUS.RUNNING);
    intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    showToast('💪 Break done! Back to it.');
  };

  // pct of progress toward break point
  const breakSecs = selected ? selected.breakMins * 60 : 1;
  const pct       = Math.min(100, (elapsed / breakSecs) * 100);
  const remaining = Math.max(0, breakSecs - elapsed);

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${styles[toast.type]}`}>{toast.msg}</div>
      )}

      <div className={styles.hdr}>
        <h2 className={styles.title}>⏱️ Smart Activity Timer</h2>
        <p className={styles.sub}>Select your activity and get automatic break reminders.</p>
      </div>

      {/* Notification permission banner */}
      {notifPerm !== 'granted' && (
        <div className={styles.notifBanner}>
          <span>🔔 Enable desktop notifications to receive break reminders.</span>
          <button className={styles.notifBtn} onClick={requestNotif}>Enable</button>
        </div>
      )}

      {/* Activity selection (hidden while session active) */}
      {status === STATUS.IDLE && (
        <div className={styles.actGrid}>
          {ACTIVITIES.map((a) => (
            <button key={a.key} className={styles.actCard} onClick={() => startSession(a)}>
              <span className={styles.actIcon}>{a.icon}</span>
              <span className={styles.actLabel}>{a.label}</span>
              <span className={styles.actBreak}>⏰ {a.breakMins} min reminder</span>
            </button>
          ))}
        </div>
      )}

      {/* Active session panel */}
      {status !== STATUS.IDLE && selected && (
        <div className={styles.sessionPanel}>
          <div className={styles.actBadge}>
            <span>{selected.icon}</span>
            <span>{selected.label}</span>
            {status === STATUS.PAUSED && <span className={styles.pausedTag}>PAUSED</span>}
          </div>

          {/* Circular timer */}
          <div className={styles.timerWrap}>
            <svg className={styles.timerSvg} viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" className={styles.trackCircle} />
              <circle
                cx="60" cy="60" r="52"
                className={styles.progressCircle}
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - pct / 100)}`}
              />
            </svg>
            <div className={styles.timerInner}>
              <span className={styles.timerTime}>{fmt(elapsed)}</span>
              <span className={styles.timerSub}>elapsed</span>
            </div>
          </div>

          {/* Countdown to break */}
          <p className={styles.countdown}>
            Next break in <strong>{fmt(remaining)}</strong>
          </p>

          {/* Controls */}
          <div className={styles.controls}>
            <button className={styles.pauseBtn} onClick={pauseResume}>
              {status === STATUS.RUNNING ? '⏸ Pause' : '▶️ Resume'}
            </button>
            <button className={styles.stopBtn} onClick={stopSession}>⏹ Stop & Save</button>
          </div>

          {/* Break tips */}
          {pct >= 100 && (
            <div className={styles.breakBox}>
              <h4>🌿 Break Time!</h4>
              <ul>
                {selected.tips.map((t, i) => <li key={i}>• {t}</li>)}
              </ul>
              <button className={styles.breakDoneBtn} onClick={breakDone}>
                ✅ Done with break
              </button>
            </div>
          )}
        </div>
      )}

      {/* Session history */}
      {sessions.length > 0 && (
        <div className={styles.history}>
          <h3 className={styles.histTitle}>📋 Session Log</h3>
          <div className={styles.histList}>
            {sessions.map((s) => (
              <div key={s.id} className={styles.histRow}>
                <span className={styles.histIcon}>{s.activity.icon}</span>
                <div className={styles.histInfo}>
                  <span className={styles.histLabel}>{s.activity.label}</span>
                  <span className={styles.histDate}>{s.date} · {s.time}</span>
                </div>
                <span className={styles.histDur}>{fmt(s.duration)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
