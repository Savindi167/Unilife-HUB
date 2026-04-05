import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import styles from './CheckIn.module.css';

const MOODS = [
  { key: 'great',    emoji: '😄', label: 'Great'    },
  { key: 'good',     emoji: '😊', label: 'Good'     },
  { key: 'neutral',  emoji: '😐', label: 'Neutral'  },
  { key: 'bad',      emoji: '😔', label: 'Bad'      },
  { key: 'terrible', emoji: '😞', label: 'Terrible' },
];

const STRESS_LABELS = ['', 'Min', '', '', '', 'Mid', '', '', '', '', 'Max'];

const todayStr = () => new Date().toISOString().split('T')[0];

export default function CheckIn({ userId }) {
  const navigate = useNavigate();

  const blank = { mood: '', stressLevel: 5, sleepHours: '', waterIntake: '', notes: '' };
  const [form,    setForm]    = useState(blank);
  const [existing, setExisting] = useState(null);
  const [errors,  setErrors]  = useState({});
  const [toast,   setToast]   = useState(null);
  const [saving,  setSaving]  = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadToday = useCallback(async () => {
    try {
      const entry = await api.get(`/wellbeing/${userId}/today`);
      if (entry && entry._id) {
        setExisting(entry);
        setForm({
          mood:        entry.mood,
          stressLevel: entry.stressLevel ?? 5,
          sleepHours:  entry.sleepHours,
          waterIntake: entry.waterIntake,
          notes:       entry.notes ?? '',
        });
      }
    } catch { /* no entry yet */ }
  }, [userId]);

  useEffect(() => { loadToday(); }, [loadToday]);

  const validate = () => {
    const e = {};
    if (!form.mood)                          e.mood        = 'Please select your mood.';
    if (form.sleepHours === '')              e.sleepHours  = 'Sleep hours are required.';
    if (Number(form.sleepHours) < 0 || Number(form.sleepHours) > 24)
                                             e.sleepHours  = 'Sleep must be between 0 and 24 hours.';
    if (form.waterIntake !== '' && Number(form.waterIntake) < 0)
                                             e.waterIntake = 'Water intake cannot be negative.';
    if (form.waterIntake !== '' && Number(form.waterIntake) > 20)
                                             e.waterIntake = 'Water intake limit is 20 L.';
    if (form.notes.length > 250)             e.notes       = `Notes too long (${form.notes.length}/250).`;
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);

    const payload = {
      userId,
      date:        todayStr(),
      mood:        form.mood,
      stressLevel: Number(form.stressLevel),
      sleepHours:  Number(form.sleepHours),
      waterIntake: form.waterIntake !== '' ? Number(form.waterIntake) : 0,
      notes:       form.notes,
    };

    try {
      if (existing) {
        await api.put(`/wellbeing/${existing._id}`, payload);
        showToast('✅ Check-in updated!');
      } else {
        await api.post('/wellbeing', payload);
        showToast('🎉 Check-in saved! Keep it up!');
      }
      setTimeout(() => navigate('/'), 1600);
    } catch (err) {
      showToast(err.message || 'Something went wrong.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const set = (field, val) => setForm((f) => ({ ...f, [field]: val }));

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${styles[toast.type]}`}>{toast.msg}</div>
      )}

      <div className={styles.card}>
        {/* Title */}
        <div className={styles.cardHead}>
          <h2 className={styles.title}>
            {existing ? '✏️ Update Today\'s Check-in' : '💭 How are you feeling today?'}
          </h2>
          <p className={styles.sub}>
            {new Date().toLocaleDateString('en', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>

          {/* ── Mood ── */}
          <div className={styles.section}>
            <label className={styles.sectionLabel}>Your Mood <span className={styles.req}>*</span></label>
            <div className={styles.moodRow}>
              {MOODS.map(({ key, emoji, label }) => (
                <button
                  key={key}
                  type="button"
                  className={`${styles.moodBtn} ${form.mood === key ? styles.moodActive : ''}`}
                  onClick={() => set('mood', key)}
                >
                  <span className={styles.moodEmoji}>{emoji}</span>
                  <span className={styles.moodLabel}>{label}</span>
                </button>
              ))}
            </div>
            {errors.mood && <p className={styles.err}>{errors.mood}</p>}
          </div>

          {/* ── Sleep + Water ── */}
          <div className={styles.row2}>
            <div className={styles.section}>
              <label className={styles.sectionLabel} htmlFor="sleep">
                🌙 Sleep Hours <span className={styles.req}>*</span>
              </label>
              <div className={styles.numWrap}>
                <button type="button" className={styles.numBtn}
                  onClick={() => set('sleepHours', Math.max(0, Number(form.sleepHours || 0) - 0.5))}>−</button>
                <input
                  id="sleep"
                  type="number"
                  min="0" max="24" step="0.5"
                  className={`${styles.numInput} ${errors.sleepHours ? styles.inputErr : ''}`}
                  value={form.sleepHours}
                  onChange={(e) => set('sleepHours', e.target.value)}
                  placeholder="7.5"
                />
                <button type="button" className={styles.numBtn}
                  onClick={() => set('sleepHours', Math.min(24, Number(form.sleepHours || 0) + 0.5))}>+</button>
              </div>
              {errors.sleepHours && <p className={styles.err}>{errors.sleepHours}</p>}
            </div>

            <div className={styles.section}>
              <label className={styles.sectionLabel} htmlFor="water">💧 Water Intake (L)</label>
              <div className={styles.numWrap}>
                <button type="button" className={styles.numBtn}
                  onClick={() => set('waterIntake', Math.max(0, Number(form.waterIntake || 0) - 0.5))}>−</button>
                <input
                  id="water"
                  type="number"
                  min="0" max="20" step="0.5"
                  className={`${styles.numInput} ${errors.waterIntake ? styles.inputErr : ''}`}
                  value={form.waterIntake}
                  onChange={(e) => set('waterIntake', e.target.value)}
                  placeholder="2.0"
                />
                <button type="button" className={styles.numBtn}
                  onClick={() => set('waterIntake', Math.min(20, Number(form.waterIntake || 0) + 0.5))}>+</button>
              </div>
              {errors.waterIntake && <p className={styles.err}>{errors.waterIntake}</p>}
            </div>
          </div>

          {/* ── Stress Level ── */}
          <div className={styles.section}>
            <label className={styles.sectionLabel}>
              🧠 Stress Level —&nbsp;
              <span className={styles.stressVal}
                style={{ color: `hsl(${120 - (form.stressLevel - 1) * 12},100%,60%)` }}>
                {form.stressLevel}/10
              </span>
            </label>
            <div className={styles.sliderWrap}>
              <input
                type="range" min="1" max="10" step="1"
                className={styles.slider}
                value={form.stressLevel}
                style={{ '--pct': `${(form.stressLevel - 1) / 9 * 100}%` }}
                onChange={(e) => set('stressLevel', Number(e.target.value))}
              />
              <div className={styles.sliderTicks}>
                {STRESS_LABELS.slice(1).map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
              </div>
            </div>
          </div>


          {/* ── Notes ── */}
          <div className={styles.section}>
            <label className={styles.sectionLabel} htmlFor="notes">
              📝 Notes &nbsp;<span className={styles.charCount}>{form.notes.length}/30</span>
            </label>
            <textarea
              id="notes"
              className={`${styles.textarea} ${errors.notes ? styles.inputErr : ''}`}
              rows={4}
              maxLength={30}
              placeholder="How was your day? Anything on your mind?"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
            {errors.notes && <p className={styles.err}>{errors.notes}</p>}
          </div>

          {/* ── Submit ── */}
          <button type="submit" className={styles.submit} disabled={saving}>
            {saving ? <span className={styles.btnSpinner} /> : null}
            {saving ? 'Saving…' : existing ? '✅ Update Check-in' : '🌟 Save Check-in'}
          </button>
        </form>
      </div>
    </div>
  );
}
