import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import styles from './HabitsGoals.module.css';

const COLORS = ['#7c3aed','#06b6d4','#10b981','#f59e0b','#f43f5e','#8b5cf6','#0ea5e9','#ec4899'];
const todayStr = () => new Date().toISOString().split('T')[0];
const UNITS = ['times', 'hours', 'litres', 'pages', 'minutes', 'km', 'reps'];

const blank = { name: '', targetValue: '', unit: 'times', color: COLORS[0] };

export default function HabitsGoals({ userId }) {
  const [habits,  setHabits]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form,    setForm]    = useState(blank);
  const [errors,  setErrors]  = useState({});
  const [toast,   setToast]   = useState(null);
  const [toggling, setToggling] = useState(null);

  const today = todayStr();

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try { setHabits(await api.get(`/habits/${userId}`) ?? []); }
    catch { setHabits([]); }
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const validate = () => {
    const e = {};
    if (!form.name.trim())         e.name        = 'Habit name is required.';
    if (!form.targetValue)         e.targetValue = 'Target is required.';
    if (Number(form.targetValue) <= 0) e.targetValue = 'Target must be greater than 0.';
    return e;
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    try {
      const saved = await api.post('/habits', {
        userId, name: form.name.trim(),
        targetValue: Number(form.targetValue),
        unit: form.unit, color: form.color,
      });
      setHabits((h) => [saved, ...h]);
      setForm(blank);
      setShowForm(false);
      showToast('🎯 Habit added!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggle = async (id) => {
    setToggling(id);
    try {
      const updated = await api.put(`/habits/${id}/complete`);
      setHabits((h) => h.map((x) => (x._id === id ? updated : x)));
    } catch (err) {
      showToast(err.message, 'error');
    }
    setToggling(null);
  };

  const deleteHabit = async (id) => {
    if (!window.confirm('Delete this habit?')) return;
    try {
      await api.delete(`/habits/${id}`);
      setHabits((h) => h.filter((x) => x._id !== id));
      showToast('🗑️ Habit deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const doneCount = habits.filter((h) => h.completedDates?.includes(today)).length;

  return (
    <div className={styles.page}>
      {toast && <div className={`${styles.toast} ${styles[toast.type]}`}>{toast.msg}</div>}

      {/* Header */}
      <div className={styles.hdr}>
        <div>
          <h2 className={styles.title}>🎯 Habits & Goals</h2>
          <p className={styles.sub}>
            {habits.length
              ? `${doneCount} / ${habits.length} done today`
              : 'Build better routines, one day at a time.'}
          </p>
        </div>
        <button className={styles.addBtn} onClick={() => setShowForm((s) => !s)}>
          {showForm ? '✕ Cancel' : '+ Add Habit'}
        </button>
      </div>

      {/* Progress bar */}
      {habits.length > 0 && (
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${(doneCount / habits.length) * 100}%` }}
          />
          <span className={styles.progressLabel}>
            {Math.round((doneCount / habits.length) * 100)}% complete today
          </span>
        </div>
      )}

      {/* Add-habit form */}
      {showForm && (
        <div className={styles.formCard}>
          <h3 className={styles.formTitle}>New Habit</h3>
          <form onSubmit={handleAdd} noValidate>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label>Habit Name *</label>
                <input
                  className={`${styles.inp} ${errors.name ? styles.err : ''}`}
                  placeholder="e.g. Drink water"
                  value={form.name}
                  onChange={(e) => setF('name', e.target.value)}
                  maxLength={100}
                />
                {errors.name && <p className={styles.errMsg}>{errors.name}</p>}
              </div>
              <div className={styles.field}>
                <label>Daily Target *</label>
                <input
                  type="number" min="0.1" step="0.5"
                  className={`${styles.inp} ${errors.targetValue ? styles.err : ''}`}
                  placeholder="e.g. 8"
                  value={form.targetValue}
                  onChange={(e) => setF('targetValue', e.target.value)}
                />
                {errors.targetValue && <p className={styles.errMsg}>{errors.targetValue}</p>}
              </div>
              <div className={styles.field}>
                <label>Unit</label>
                <select className={styles.inp} value={form.unit} onChange={(e) => setF('unit', e.target.value)}>
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div className={styles.field}>
                <label>Colour</label>
                <div className={styles.colorRow}>
                  {COLORS.map((c) => (
                    <button
                      key={c} type="button"
                      className={`${styles.colorDot} ${form.color === c ? styles.colorActive : ''}`}
                      style={{ background: c }}
                      onClick={() => setF('color', c)}
                    />
                  ))}
                </div>
              </div>
            </div>
            <button type="submit" className={styles.submit}>🎯 Add Habit</button>
          </form>
        </div>
      )}

      {/* Habits grid */}
      {loading ? (
        <div className={styles.spinner}><div className={styles.ring} /></div>
      ) : habits.length === 0 ? (
        <div className={styles.empty}>
          <span>🌱</span>
          <h3>No habits yet</h3>
          <p>Add your first habit to start building a healthy routine!</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {habits.map((h) => {
            const done = h.completedDates?.includes(today);
            const pct  = Math.min(100, (h.completedDates?.length ?? 0) * 3.3); // rough 30-day progress
            return (
              <div
                key={h._id}
                className={`${styles.card} ${done ? styles.cardDone : ''}`}
                style={{ '--col': h.color }}
              >
                <div className={styles.cardTop}>
                  <div className={styles.colorBar} style={{ background: h.color }} />
                  <div className={styles.cardInfo}>
                    <span className={styles.cardName}>{h.name}</span>
                    <span className={styles.cardTarget}>{h.targetValue} {h.unit} / day</span>
                  </div>
                  <button
                    className={styles.delIcon}
                    onClick={() => deleteHabit(h._id)}
                    title="Delete habit"
                  >✕</button>
                </div>

                {/* Streak */}
                <div className={styles.streakRow}>
                  <span className={styles.fireIcon}>🔥</span>
                  <span className={styles.streakNum}>{h.streak}</span>
                  <span className={styles.streakLabel}>day streak</span>
                  <span className={styles.totalDays}>· {h.completedDates?.length ?? 0} total</span>
                </div>

                {/* Mini progress */}
                <div className={styles.miniBar}>
                  <div className={styles.miniFill} style={{ width: `${pct}%`, background: h.color }} />
                </div>

                {/* Toggle button */}
                <button
                  className={`${styles.toggleBtn} ${done ? styles.toggleDone : ''}`}
                  style={done ? {} : { borderColor: h.color, color: h.color }}
                  onClick={() => toggle(h._id)}
                  disabled={toggling === h._id}
                >
                  {toggling === h._id ? '…' : done ? '✅ Done Today!' : '⭕ Mark Complete'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
