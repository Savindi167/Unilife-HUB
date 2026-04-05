import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import styles from './WellbeingHistory.module.css';

const MOOD_MAP = {
  great:    { emoji: '😄', label: 'Great',    color: '#10b981' },
  good:     { emoji: '😊', label: 'Good',     color: '#06b6d4' },
  neutral:  { emoji: '😐', label: 'Neutral',  color: '#f59e0b' },
  bad:      { emoji: '😔', label: 'Bad',      color: '#f97316' },
  terrible: { emoji: '😞', label: 'Terrible', color: '#ef4444' },
};

const FILTERS = ['All', 'This Week', 'This Month'];

const inRange = (dateStr, filter) => {
  if (filter === 'All') return true;
  const d     = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  if (filter === 'This Week') {
    const start = new Date(today);
    start.setDate(today.getDate() - 6);
    return d >= start;
  }
  return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
};

export default function WellbeingHistory({ userId }) {
  const [entries,  setEntries]  = useState([]);
  const [filter,   setFilter]   = useState('This Week');
  const [loading,  setLoading]  = useState(true);
  const [editing,    setEditing]    = useState(null);   // entry being edited
  const [editForm,   setEditForm]   = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [toast,      setToast]      = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get(`/wellbeing/${userId}`);
      setEntries(Array.isArray(data) ? data : []);
    } catch { setEntries([]); }
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const filtered = entries.filter((e) => inRange(e.date, filter));

  const startEdit = (entry) => {
    setEditing(entry._id);
    setEditForm({
      mood:        entry.mood,
      stressLevel: entry.stressLevel ?? 5,
      sleepHours:  entry.sleepHours,
      waterIntake: entry.waterIntake ?? 0,
      notes:       entry.notes ?? '',
    });
  };

  const cancelEdit = () => { setEditing(null); setEditForm({}); setEditErrors({}); };

  const validateEdit = () => {
    const e = {};
    const sleep = Number(editForm.sleepHours);
    if (editForm.sleepHours === '' || editForm.sleepHours === undefined)
      e.sleepHours = 'Sleep hours is required.';
    else if (isNaN(sleep) || sleep < 0 || sleep > 24)
      e.sleepHours = 'Sleep hours must be between 0 and 24.';
    const water = Number(editForm.waterIntake);
    if (editForm.waterIntake !== '' && editForm.waterIntake !== undefined) {
      if (isNaN(water) || water < 0 || water > 20)
        e.waterIntake = 'Water intake must be between 0 and 20 L.';
    }
    if (editForm.notes && editForm.notes.length > 250)
      e.notes = 'Notes must be 250 characters or fewer.';
    return e;
  };

  const saveEdit = async (id) => {
    const errs = validateEdit();
    if (Object.keys(errs).length) { setEditErrors(errs); return; }
    setEditErrors({});
    try {
      const updated = await api.put(`/wellbeing/${id}`, editForm);
      setEntries((prev) => prev.map((e) => (e._id === id ? updated : e)));
      setEditing(null);
      showToast('✅ Entry updated!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteEntry = async (id) => {
    if (!window.confirm('Delete this check-in entry?')) return;
    try {
      await api.delete(`/wellbeing/${id}`);
      setEntries((prev) => prev.filter((e) => e._id !== id));
      showToast('🗑️ Entry deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const setEF = (k, v) => setEditForm((f) => ({ ...f, [k]: v }));

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${styles[toast.type]}`}>{toast.msg}</div>
      )}

      {/* Header */}
      <div className={styles.hdr}>
        <div>
          <h2 className={styles.title}>📅 Check-in History</h2>
          <p className={styles.sub}>Review and manage your past well-being entries.</p>
        </div>
        <div className={styles.filters}>
          {FILTERS.map((f) => (
            <button
              key={f}
              className={`${styles.filterBtn} ${filter === f ? styles.active : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.spinner}><div className={styles.ring} /></div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          <span>🗓️</span>
          <h3>No entries found</h3>
          <p>Try a different filter or start a new check-in.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map((entry) => {
            const m = MOOD_MAP[entry.mood] || MOOD_MAP.neutral;
            const isEdit = editing === entry._id;
            return (
              <div key={entry._id} className={`${styles.card} ${isEdit ? styles.cardEdit : ''}`}
                style={{ '--mood-col': m.color }}>

                {isEdit ? (
                  /* ── Edit Mode ── */
                  <div className={styles.editForm}>
                    <h4 className={styles.editTitle}>Edit — {entry.date}</h4>
                    <div className={styles.editGrid}>
                      {/* Mood */}
                      <div className={styles.editField}>
                        <label>Mood</label>
                        <select className={styles.sel} value={editForm.mood}
                          onChange={(e) => setEF('mood', e.target.value)}>
                          {Object.entries(MOOD_MAP).map(([k, v]) => (
                            <option key={k} value={k}>{v.emoji} {v.label}</option>
                          ))}
                        </select>
                      </div>
                      {/* Sleep */}
                      <div className={styles.editField}>
                        <label>Sleep (h)</label>
                        <input type="number" min="0" max="24" step="0.5"
                          className={`${styles.inp} ${editErrors.sleepHours ? styles.inputErr : ''}`}
                          value={editForm.sleepHours} onChange={(e) => setEF('sleepHours', e.target.value)} />
                        {editErrors.sleepHours && <p className={styles.errMsg}>{editErrors.sleepHours}</p>}
                      </div>
                      {/* Water */}
                      <div className={styles.editField}>
                        <label>Water (L)</label>
                        <input type="number" min="0" max="20" step="0.5"
                          className={`${styles.inp} ${editErrors.waterIntake ? styles.inputErr : ''}`}
                          value={editForm.waterIntake} onChange={(e) => setEF('waterIntake', e.target.value)} />
                        {editErrors.waterIntake && <p className={styles.errMsg}>{editErrors.waterIntake}</p>}
                      </div>
                      {/* Stress */}
                      <div className={styles.editField}>
                        <label>Stress (1–10): {editForm.stressLevel}</label>
                        <input type="range" min="1" max="10" className={styles.slider}
                          value={editForm.stressLevel} onChange={(e) => setEF('stressLevel', Number(e.target.value))} />
                      </div>
                    </div>
                    {/* Notes */}
                    <textarea
                      className={`${styles.ta} ${editErrors.notes ? styles.inputErr : ''}`}
                      rows={3} maxLength={250}
                      value={editForm.notes} onChange={(e) => setEF('notes', e.target.value)}
                      placeholder="Notes…" />
                    {editErrors.notes && <p className={styles.errMsg}>{editErrors.notes}</p>}
                    <div className={styles.editActions}>
                      <button className={styles.saveBtn} onClick={() => saveEdit(entry._id)}>💾 Save</button>
                      <button className={styles.cancelBtn} onClick={cancelEdit}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  /* ── View Mode ── */
                  <>
                    <div className={styles.cardLeft}>
                      <span className={styles.moodEmoji}>{m.emoji}</span>
                      <div>
                        <span className={styles.moodLabel} style={{ color: m.color }}>{m.label}</span>
                        <span className={styles.entryDate}>
                          {new Date(entry.date + 'T00:00:00').toLocaleDateString('en', {
                            weekday: 'short', month: 'short', day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className={styles.metrics}>
                      <span className={styles.metric}><span>🌙</span>{entry.sleepHours}h</span>
                      <span className={styles.metric}><span>💧</span>{entry.waterIntake ?? 0}L</span>
                      <span className={styles.metric}><span>🧠</span>{entry.stressLevel ?? 5}/10</span>
                    </div>

                    {entry.notes && (
                      <p className={styles.notes}>"{entry.notes}"</p>
                    )}

                    <div className={styles.actions}>
                      <button className={styles.editBtn} onClick={() => startEdit(entry)}>✏️ Edit</button>
                      <button className={styles.delBtn}  onClick={() => deleteEntry(entry._id)}>🗑️</button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
