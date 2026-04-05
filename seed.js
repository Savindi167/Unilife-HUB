/**
 * seed.js — Adds demo data to MongoDB without deleting any existing records.
 * Duplicates (same userId + date for Wellbeing, same userId + name for Habit)
 * are silently skipped thanks to ordered:false on insertMany.
 *
 * Usage:  npm run seed
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const User      = require('./models/User');
const Wellbeing = require('./models/Wellbeing');
const Habit     = require('./models/Habit');

/* ── Seed user IDs (stable strings used across wellbeing + habit seeds) ──── */
const SEED_USER_1 = 'seed_student_deshan';
const SEED_USER_2 = 'seed_student_amal';
const SEED_USER   = SEED_USER_1; // default for wellbeing/habit seeds

/* ── Date helper ─────────────────────────────────────────────────────────── */
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

/* ── Wellbeing seeds (14 days of check-ins) ──────────────────────────────── */
const wellbeingSeeds = [
  { userId: SEED_USER, date: daysAgo(14), mood: 'good',     stressLevel: 4, sleepHours: 7.5, waterIntake: 2.0, notes: 'Productive day, feeling good.' },
  { userId: SEED_USER, date: daysAgo(13), mood: 'great',    stressLevel: 3, sleepHours: 8.0, waterIntake: 2.5, notes: 'Amazing sleep last night!' },
  { userId: SEED_USER, date: daysAgo(12), mood: 'neutral',  stressLevel: 5, sleepHours: 6.5, waterIntake: 1.8, notes: 'Average day, nothing special.' },
  { userId: SEED_USER, date: daysAgo(11), mood: 'bad',      stressLevel: 8, sleepHours: 5.0, waterIntake: 1.2, notes: 'Tough assignment deadlines.' },
  { userId: SEED_USER, date: daysAgo(10), mood: 'terrible', stressLevel: 9, sleepHours: 4.5, waterIntake: 1.0, notes: 'Exam stress is overwhelming.' },
  { userId: SEED_USER, date: daysAgo(9),  mood: 'bad',      stressLevel: 7, sleepHours: 5.5, waterIntake: 1.5, notes: 'Still recovering from exam week.' },
  { userId: SEED_USER, date: daysAgo(8),  mood: 'neutral',  stressLevel: 5, sleepHours: 7.0, waterIntake: 2.0, notes: 'Managed to catch up on sleep.' },
  { userId: SEED_USER, date: daysAgo(7),  mood: 'good',     stressLevel: 4, sleepHours: 7.5, waterIntake: 2.2, notes: 'Weekend was restful.' },
  { userId: SEED_USER, date: daysAgo(6),  mood: 'great',    stressLevel: 2, sleepHours: 8.5, waterIntake: 2.8, notes: 'Best energy this week!' },
  { userId: SEED_USER, date: daysAgo(5),  mood: 'good',     stressLevel: 3, sleepHours: 8.0, waterIntake: 2.5, notes: 'On track with studies.' },
  { userId: SEED_USER, date: daysAgo(4),  mood: 'neutral',  stressLevel: 5, sleepHours: 6.5, waterIntake: 2.0, notes: 'Busy but manageable.' },
  { userId: SEED_USER, date: daysAgo(3),  mood: 'good',     stressLevel: 4, sleepHours: 7.0, waterIntake: 2.3, notes: 'Good progress on group project.' },
  { userId: SEED_USER, date: daysAgo(2),  mood: 'great',    stressLevel: 3, sleepHours: 8.0, waterIntake: 2.5, notes: 'Submitted assignment on time!' },
  { userId: SEED_USER, date: daysAgo(1),  mood: 'good',     stressLevel: 4, sleepHours: 7.5, waterIntake: 2.0, notes: 'Feeling motivated for the week.' },
];

/* ── Habit seeds ─────────────────────────────────────────────────────────── */
const habitSeeds = [
  {
    userId: SEED_USER,
    name: 'Morning Exercise',
    targetValue: 1,
    unit: 'session',
    color: '#10b981',
    completedDates: [
      daysAgo(14), daysAgo(13), daysAgo(12), daysAgo(10),
      daysAgo(8),  daysAgo(7),  daysAgo(6),  daysAgo(5),
      daysAgo(3),  daysAgo(2),  daysAgo(1),
    ],
    streak: 3,
  },
  {
    userId: SEED_USER,
    name: 'Read 20 Minutes',
    targetValue: 20,
    unit: 'minutes',
    color: '#3b82f6',
    completedDates: [
      daysAgo(13), daysAgo(12), daysAgo(11), daysAgo(9),
      daysAgo(7),  daysAgo(6),  daysAgo(4),  daysAgo(3),
      daysAgo(2),  daysAgo(1),
    ],
    streak: 4,
  },
  {
    userId: SEED_USER,
    name: 'Drink 2L Water',
    targetValue: 2,
    unit: 'litres',
    color: '#06b6d4',
    completedDates: [
      daysAgo(14), daysAgo(13), daysAgo(6), daysAgo(5),
      daysAgo(4),  daysAgo(3),  daysAgo(2), daysAgo(1),
    ],
    streak: 6,
  },
  {
    userId: SEED_USER,
    name: 'Meditate',
    targetValue: 10,
    unit: 'minutes',
    color: '#8b5cf6',
    completedDates: [
      daysAgo(12), daysAgo(11), daysAgo(8), daysAgo(7),
      daysAgo(6),  daysAgo(5),  daysAgo(3), daysAgo(1),
    ],
    streak: 2,
  },
  {
    userId: SEED_USER,
    name: 'Study Session',
    targetValue: 2,
    unit: 'hours',
    color: '#f59e0b',
    completedDates: [
      daysAgo(14), daysAgo(13), daysAgo(12), daysAgo(11),
      daysAgo(10), daysAgo(9),  daysAgo(8),  daysAgo(7),
      daysAgo(6),  daysAgo(5),  daysAgo(4),  daysAgo(3),
      daysAgo(2),  daysAgo(1),
    ],
    streak: 14,
  },
  {
    userId: SEED_USER,
    name: 'No Junk Food',
    targetValue: 1,
    unit: 'day',
    color: '#ef4444',
    completedDates: [
      daysAgo(14), daysAgo(13), daysAgo(12), daysAgo(7),
      daysAgo(6),  daysAgo(5),  daysAgo(4),  daysAgo(3),
      daysAgo(2),  daysAgo(1),
    ],
    streak: 6,
  },
];

/* ── Student user seeds ─────────────────────────────────────────────────── */
// Passwords are pre-hashed using bcrypt (salt rounds = 10)
// Plain-text credentials for login (shown in README / shared below):
//   deshan@unilife.ac.lk  /  Student@123
//   amal@unilife.ac.lk    /  Student@456
const getUserSeeds = async () => [
  {
    name: 'Deshan Perera',
    email: 'deshan@unilife.ac.lk',
    password: await bcrypt.hash('Student@123', 10),
    role: 'student',
    _id: new mongoose.Types.ObjectId('660000000000000000000001'),
  },
  {
    name: 'Amal Silva',
    email: 'amal@unilife.ac.lk',
    password: await bcrypt.hash('Student@456', 10),
    role: 'student',
    _id: new mongoose.Types.ObjectId('660000000000000000000002'),
  },
  {
    name: 'Admin User',
    email: 'admin@unilife.ac.lk',
    password: await bcrypt.hash('Admin@789', 10),
    role: 'admin',
    _id: new mongoose.Types.ObjectId('660000000000000000000003'),
  },
];

/* ── Insert helper (skips duplicates, never deletes) ─────────────────────── */
async function insertWithSkip(Model, docs, label) {
  try {
    const inserted = await Model.insertMany(docs, { ordered: false });
    console.log(`  ✅  ${label}: ${inserted.length} inserted, 0 skipped`);
  } catch (err) {
    // MongoBulkWriteError — some docs inserted, others were duplicates
    if (err.code === 11000 || err.name === 'MongoBulkWriteError') {
      const nInserted =
        err.result?.result?.nInserted ??
        err.result?.nInserted ??
        0;
      const nSkipped = docs.length - nInserted;
      console.log(`  ✅  ${label}: ${nInserted} inserted, ${nSkipped} skipped (already exist)`);
    } else {
      throw err;
    }
  }
}

/* ── Main ─────────────────────────────────────────────────────────────────── */
async function seed() {
  console.log('\n🌱  Connecting to MongoDB Atlas…');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('    Connected!\n');

  console.log('�  Seeding Users…');
  const userDocs = await getUserSeeds();
  await insertWithSkip(User, userDocs, 'User accounts');

  console.log('\n📋  Seeding Wellbeing check-ins…');
  await insertWithSkip(Wellbeing, wellbeingSeeds, 'Wellbeing entries');

  console.log('\n🎯  Seeding Habits & Goals…');
  await insertWithSkip(Habit, habitSeeds, 'Habit entries');

  console.log('\n✨  Seeding complete — no existing data was deleted.');
  console.log('\n🔑  Login credentials:');
  console.log('    Email: deshan@unilife.ac.lk   Password: Student@123');
  console.log('    Email: amal@unilife.ac.lk     Password: Student@456');
  console.log('    Email: admin@unilife.ac.lk    Password: Admin@789\n');
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('\n❌  Seed failed:', err.message);
  process.exit(1);
});
