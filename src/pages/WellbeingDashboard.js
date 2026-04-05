import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts';
import { api } from '../utils/api';
import AlertBanner from '../components/AlertBanner';
import styles from './WellbeingDashboard.module.css';

export const MOOD = {
  great:    { emoji: '😄', label: 'Great',    value: 5, color: '#10b981' },
  good:     { emoji: '😊', label: 'Good',     value: 4, color: '#06b6d4' },
  neutral:  { emoji: '😐', label: 'Neutral',  value: 3, color: '#f59e0b' },
  bad:      { emoji: '😔', label: 'Bad',      value: 2, color: '#f97316' },
  terrible: { emoji: '😞', label: 'Terrible', value: 1, color: '#ef4444' },
};

const moodFromVal = (v) => {
  if (v >= 4.5) return MOOD.great;
  if (v >= 3.5) return MOOD.good;
  if (v >= 2.5) return MOOD.neutral;
  if (v >= 1.5) return MOOD.bad;
  return MOOD.terrible;
};

const greet = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tip}>
      <p className={styles.tipLabel}>{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}{p.name === 'mood' ? '/5' : p.name === 'sleep' ? 'h' : 'L'}</strong>
        </p>
      ))}
    </div>
  );
};

export default function WellbeingDashboard({ userId }) {
  const [today,  setToday]  = useState(null);
  const [week,   setWeek]   = useState([]);
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, w, h] = await Promise.all([
        api.get(`/wellbeing/${userId}/today`),
        api.get(`/wellbeing/${userId}/week`),
        api.get(`/habits/${userId}`),
      ]);
      setToday(t);
      setWeek(Array.isArray(w) ? w : []);
      setHabits(Array.isArray(h) ? h : []);
    } catch { /* silent — no backend yet */ }
    setLoading(false);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const chartData = week.map((e) => ({
    day:   new Date(e.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' }),
    mood:  MOOD[e.mood]?.value ?? 3,
    sleep: e.sleepHours,
    water: e.waterIntake,
  }));

  const avg    = (arr, key, map) =>
    arr.length ? arr.reduce((s, e) => s + (map ? (map[e[key]]?.value ?? 3) : e[key]), 0) / arr.length : null;
  const avgMood  = avg(week, 'mood',       MOOD);
  const avgSleep = avg(week, 'sleepHours', null);
  const avgWater = avg(week, 'waterIntake', null);
  const avgStress= avg(week, 'stressLevel', null);

  const dateStr = new Date().toLocaleDateString('en', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const todayStr = new Date().toISOString().split('T')[0];

  // ── Smart alert conditions ────────────────────────────────────
  const alerts = [];
  if (!loading && !today)
    alerts.push({ type: 'warning', icon: '📝', message: "No check-in today! Log your well-being to keep your streak going.", actionLabel: 'Log now', actionTo: '/checkin' });
  if (!loading && avgSleep !== null && avgSleep < 6)
    alerts.push({ type: 'danger',  icon: '😴', message: `Low sleep detected — your 7-day average is only ${avgSleep.toFixed(1)}h. Aim for at least 7 hours.` });
  if (!loading && avgStress !== null && avgStress > 7)
    alerts.push({ type: 'danger',  icon: '🧠', message: `High stress detected — average ${avgStress.toFixed(1)}/10 this week. Consider taking a break.`, actionLabel: 'Activity Timer', actionTo: '/activity' });
  if (!loading && avgWater !== null && avgWater < 1.5)
    alerts.push({ type: 'info',    icon: '💧', message: `Low water intake — you're averaging only ${avgWater.toFixed(1)}L/day. Try to drink at least 2L.` });

  if (loading) {
    return (
      <div className={styles.spinner}>
        <div className={styles.spinnerRing} />
        <p>Loading your wellness data…</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>

      {/* ── Smart alerts ── */}
      {alerts.length > 0 && (
        <div className={styles.alertStack}>
          {alerts.map((a, i) => (
            <AlertBanner key={i} {...a} />
          ))}
        </div>
      )}

      {/* ── Header ── */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.greet}>{greet()}! 🌟</h1>
          <p className={styles.date}>{dateStr}</p>
        </div>
        {today ? (
          <div className={styles.checkedBadge}>
            <span className={styles.checkedEmoji}>{MOOD[today.mood]?.emoji}</span>
            <span>Today logged · {MOOD[today.mood]?.label}</span>
            <Link to="/checkin" className={styles.editLink}>Edit</Link>
          </div>
        ) : (
          <Link to="/checkin" className={styles.startBtn}>
            ✏️ Start Today's Check-in
          </Link>
        )}
      </div>

      {/* ── Stats Row ── */}
      <div className={styles.stats}>
        {[
          { icon: '😊', label: 'Avg Mood',    val: avgMood  ? moodFromVal(avgMood).emoji  : '—', sub: avgMood  ? avgMood.toFixed(1)+'/5'  : 'No data', col: '#7c3aed' },
          { icon: '🌙', label: 'Avg Sleep',   val: avgSleep ? avgSleep.toFixed(1)+'h'     : '—', sub: avgSleep ? (avgSleep >= 7 ? '✅ Good' : '⚠️ Low') : 'No data', col: '#06b6d4' },
          { icon: '💧', label: 'Avg Water',   val: avgWater ? avgWater.toFixed(1)+'L'     : '—', sub: avgWater ? 'Per day'                : 'No data', col: '#10b981' },
          { icon: '🧠', label: 'Avg Stress',  val: avgStress? avgStress.toFixed(1)+'/10'  : '—', sub: avgStress? (avgStress <= 5 ? '✅ Managed' : '⚠️ High') : 'No data', col: '#f59e0b' },
        ].map((s) => (
          <div key={s.label} className={styles.statCard} style={{ '--col': s.col }}>
            <span className={styles.statIcon}>{s.icon}</span>
            <div className={styles.statBody}>
              <span className={styles.statVal}>{s.val}</span>
              <span className={styles.statLabel}>{s.label} (7d)</span>
            </div>
            <span className={styles.statSub}>{s.sub}</span>
          </div>
        ))}
      </div>

      {/* ── Charts ── */}
      {chartData.length > 0 ? (
        <div className={styles.charts}>
          {/* Mood trend */}
          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>📈 Mood Trend — Last 7 Days</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day"  tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[1,5]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Area
                  type="monotone" dataKey="mood" name="mood"
                  stroke="#7c3aed" fill="url(#moodGrad)" strokeWidth={2.5}
                  dot={{ fill: '#a78bfa', r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#7c3aed' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Sleep & Water bars */}
          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>💤 Sleep & 💧 Water — Last 7 Days</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: -20, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day"  tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis              tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="sleep" name="sleep" fill="#06b6d4" radius={[4,4,0,0]} opacity={0.85} />
                <Bar dataKey="water" name="water" fill="#10b981" radius={[4,4,0,0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>📊</span>
          <h3>No wellness data yet</h3>
          <p>Start your first check-in to see trends and charts!</p>
          <Link to="/checkin" className={styles.startBtn}>Start Check-in →</Link>
        </div>
      )}

      {/* ── Today's Habits ── */}
      {habits.length > 0 && (
        <section className={styles.habSection}>
          <div className={styles.secHead}>
            <h3>🎯 Today's Habits</h3>
            <Link to="/habits" className={styles.viewAll}>View all →</Link>
          </div>
          <div className={styles.habGrid}>
            {habits.slice(0, 6).map((h) => {
              const done = h.completedDates?.includes(todayStr);
              return (
                <div key={h._id} className={`${styles.habCard} ${done ? styles.done : ''}`}>
                  <span className={styles.habCheck}>{done ? '✅' : '⭕'}</span>
                  <div className={styles.habInfo}>
                    <span className={styles.habName}>{h.name}</span>
                    <span className={styles.habTarget}>{h.targetValue} {h.unit}</span>
                  </div>
                  <div className={styles.habStreak}>
                    <span>🔥</span><span>{h.streak}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Quick-actions ── */}
      <div className={styles.quickActions}>
        <Link to="/activity"  className={`${styles.qa} ${styles.qaTimer}`}>⏱️<span>Activity Timer</span></Link>
        <Link to="/habits"    className={`${styles.qa} ${styles.qaHabits}`}>🎯<span>Habits</span></Link>
        <Link to="/history"   className={`${styles.qa} ${styles.qaHistory}`}>📅<span>History</span></Link>
        <Link to="/reminders" className={`${styles.qa} ${styles.qaRemind}`}>🔔<span>Reminders</span></Link>
      </div>
    </div>
  );
}
