import React, { useState, useEffect, useRef } from 'react';
import styles from './Reminders.module.css';

const STORAGE_KEY = 'wb_reminders';

const defaultSettings = {
  checkinEnabled:  true,
  checkinTime:     '09:00',
  activityEnabled: true,
  waterEnabled:    true,
  waterIntervalHrs: 2,
  eveningEnabled:  true,
  eveningTime:     '21:00',
};

const readSettings = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : { ...defaultSettings };
  } catch {
    return { ...defaultSettings };
  }
};

const saveSettings = (s) => localStorage.setItem(STORAGE_KEY, JSON.stringify(s));

const isValidTime = (t) => /^\d{2}:\d{2}$/.test(t);

export default function Reminders() {
  const [settings, setSettings] = useState(readSettings);
  const [notifPerm, setNotifPerm] = useState(Notification?.permission ?? 'denied');
  const [toast,    setToast]    = useState(null);
  const [saved,    setSaved]    = useState(false);
  const [errors,   setErrors]   = useState({});
  const waterRef   = useRef(null);
  const checkinRef = useRef(null);
  const eveningRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Persist and schedule whenever settings change
  useEffect(() => {
    saveSettings(settings);
    scheduleReminders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings]);

  const clearScheduled = () => {
    clearTimeout(checkinRef.current);
    clearTimeout(eveningRef.current);
    clearInterval(waterRef.current);
  };

  const scheduleReminders = () => {
    clearScheduled();
    if (notifPerm !== 'granted') return;

    const now = new Date();

    // Check-in reminder
    if (settings.checkinEnabled && isValidTime(settings.checkinTime)) {
      const [h, m] = settings.checkinTime.split(':').map(Number);
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const delay = target - now;
      checkinRef.current = setTimeout(() => {
        sendNotif('📝 Daily Check-in Reminder', "Don't forget to log your well-being today!");
      }, delay);
    }

    // Evening reminder
    if (settings.eveningEnabled && isValidTime(settings.eveningTime)) {
      const [h, m] = settings.eveningTime.split(':').map(Number);
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const delay = target - now;
      eveningRef.current = setTimeout(() => {
        sendNotif('🌙 Evening Reflection', 'How was your day? Take a moment to reflect and rest well.');
      }, delay);
    }

    // Water reminder
    if (settings.waterEnabled && settings.waterIntervalHrs > 0) {
      waterRef.current = setInterval(() => {
        sendNotif('💧 Hydration Reminder', 'Time to drink some water! Stay hydrated and focused.');
      }, settings.waterIntervalHrs * 60 * 60 * 1000);
    }
  };

  useEffect(() => {
    scheduleReminders();
    return clearScheduled;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifPerm]);

  const sendNotif = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
  };

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      showToast('Notifications not supported in this browser.', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
    if (perm === 'granted') showToast('🔔 Notifications enabled!');
    else                    showToast('Notification permission denied.', 'error');
  };

  const testNotif = () => {
    if (notifPerm !== 'granted') {
      showToast('Enable notifications first.', 'error');
      return;
    }
    sendNotif('🧘 WellBeing Hub', 'Your reminders are working! Stay healthy 💪');
    showToast('Test notification sent!');
  };

  const handleSave = () => {
    const e = {};
    if (settings.checkinEnabled && !isValidTime(settings.checkinTime))
      e.checkinTime = 'Enter a valid time (HH:MM).';
    if (settings.eveningEnabled && !isValidTime(settings.eveningTime))
      e.eveningTime = 'Enter a valid time (HH:MM).';
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    saveSettings(settings);
    scheduleReminders();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    showToast('✅ Reminder settings saved!');
  };

  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }));

  return (
    <div className={styles.page}>
      {toast && <div className={`${styles.toast} ${styles[toast.type]}`}>{toast.msg}</div>}

      {/* Header */}
      <div className={styles.hdr}>
        <h2 className={styles.title}>🔔 Reminders & Notifications</h2>
        <p className={styles.sub}>Set up personalised reminders to stay on track with your well-being.</p>
      </div>

      {/* Permission card */}
      <div className={`${styles.permCard} ${notifPerm === 'granted' ? styles.permGranted : ''}`}>
        <div className={styles.permLeft}>
          <span className={styles.permIcon}>{notifPerm === 'granted' ? '✅' : '🔔'}</span>
          <div>
            <p className={styles.permTitle}>
              {notifPerm === 'granted' ? 'Notifications enabled' : 'Enable desktop notifications'}
            </p>
            <p className={styles.permDesc}>
              {notifPerm === 'granted'
                ? 'You will receive break and check-in reminders.'
                : 'Allow browser notifications to receive timely reminders.'}
            </p>
          </div>
        </div>
        <div className={styles.permActions}>
          {notifPerm !== 'granted' && (
            <button className={styles.enableBtn} onClick={requestPermission}>Enable</button>
          )}
          <button className={styles.testBtn} onClick={testNotif}>Test Notification</button>
        </div>
      </div>

      {/* Reminder cards */}
      <div className={styles.cards}>

        {/* Daily check-in */}
        <div className={styles.remCard}>
          <div className={styles.remTop}>
            <span className={styles.remIcon}>📝</span>
            <div className={styles.remInfo}>
              <span className={styles.remTitle}>Daily Check-in Reminder</span>
              <span className={styles.remDesc}>Get reminded to log your daily mood and well-being.</span>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" checked={settings.checkinEnabled}
                onChange={(e) => set('checkinEnabled', e.target.checked)} />
              <span className={styles.slider} />
            </label>
          </div>
          {settings.checkinEnabled && (
            <div className={styles.remConfig}>
              <label>Reminder time</label>
              <input
                type="time"
                className={`${styles.timeInput} ${errors.checkinTime ? styles.inputErr : ''}`}
                value={settings.checkinTime}
                onChange={(e) => set('checkinTime', e.target.value)}
              />
              {errors.checkinTime && <p className={styles.errMsg}>{errors.checkinTime}</p>}
            </div>
          )}
        </div>

        {/* Water reminder */}
        <div className={styles.remCard}>
          <div className={styles.remTop}>
            <span className={styles.remIcon}>💧</span>
            <div className={styles.remInfo}>
              <span className={styles.remTitle}>Hydration Reminder</span>
              <span className={styles.remDesc}>Periodic reminders to drink water throughout the day.</span>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" checked={settings.waterEnabled}
                onChange={(e) => set('waterEnabled', e.target.checked)} />
              <span className={styles.slider} />
            </label>
          </div>
          {settings.waterEnabled && (
            <div className={styles.remConfig}>
              <label>Remind every</label>
              <div className={styles.intervalRow}>
                {[1, 1.5, 2, 3].map((h) => (
                  <button
                    key={h}
                    className={`${styles.intervalBtn} ${settings.waterIntervalHrs === h ? styles.intervalActive : ''}`}
                    onClick={() => set('waterIntervalHrs', h)}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Activity break (Info only — handled in ActivityTracker) */}
        <div className={styles.remCard}>
          <div className={styles.remTop}>
            <span className={styles.remIcon}>⏱️</span>
            <div className={styles.remInfo}>
              <span className={styles.remTitle}>Activity Break Reminders</span>
              <span className={styles.remDesc}>Automatic break alerts based on your selected activity type.</span>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" checked={settings.activityEnabled}
                onChange={(e) => set('activityEnabled', e.target.checked)} />
              <span className={styles.slider} />
            </label>
          </div>
          {settings.activityEnabled && (
            <div className={styles.infoBox}>
              ℹ️ Break reminders are automatically scheduled when you start an activity in the <strong>Activity Timer</strong>.
            </div>
          )}
        </div>

        {/* Evening reflection */}
        <div className={styles.remCard}>
          <div className={styles.remTop}>
            <span className={styles.remIcon}>🌙</span>
            <div className={styles.remInfo}>
              <span className={styles.remTitle}>Evening Reflection</span>
              <span className={styles.remDesc}>A gentle end-of-day reminder to wind down and reflect.</span>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" checked={settings.eveningEnabled}
                onChange={(e) => set('eveningEnabled', e.target.checked)} />
              <span className={styles.slider} />
            </label>
          </div>
          {settings.eveningEnabled && (
            <div className={styles.remConfig}>
              <label>Reminder time</label>
              <input
                type="time"
                className={`${styles.timeInput} ${errors.eveningTime ? styles.inputErr : ''}`}
                value={settings.eveningTime}
                onChange={(e) => set('eveningTime', e.target.value)}
              />
              {errors.eveningTime && <p className={styles.errMsg}>{errors.eveningTime}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Save button */}
      <button className={`${styles.saveBtn} ${saved ? styles.saveBtnSaved : ''}`} onClick={handleSave}>
        {saved ? '✅ Saved!' : '💾 Save Reminder Settings'}
      </button>
    </div>
  );
}
