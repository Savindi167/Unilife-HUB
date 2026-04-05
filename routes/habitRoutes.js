const express = require('express');
const router  = express.Router();
const Habit   = require('../models/Habit');
const { validateHabit } = require('../middleware/validate');

const getTodayStr = () => new Date().toISOString().split('T')[0];

// Calculate current streak from an array of completed date strings
const calcStreak = (dates) => {
  if (!dates || dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort().reverse();
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i++) {
    const s = cursor.toISOString().split('T')[0];
    if (sorted.includes(s)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};

// GET all habits for a user
router.get('/:userId', async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(habits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a habit
router.post('/', async (req, res) => {
  try {
    const { userId, name, targetValue, unit, color } = req.body;

    // Validate input
    const errs = validateHabit(req.body);
    if (errs.length) return res.status(400).json({ error: errs[0] });

    const exists = await Habit.findOne({ userId, name: name.trim() });
    if (exists) {
      return res.status(409).json({ error: 'A habit with that name already exists.' });
    }

    const habit = new Habit({ userId, name, targetValue, unit, color });
    const saved = await habit.save();
    res.status(201).json(saved);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'A habit with that name already exists.' });
    }
    res.status(400).json({ error: err.message });
  }
});

// PUT toggle completion for today
router.put('/:id/complete', async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const today = getTodayStr();
    const idx   = habit.completedDates.indexOf(today);

    if (idx === -1) {
      habit.completedDates.push(today);
    } else {
      habit.completedDates.splice(idx, 1);
    }

    habit.streak = calcStreak(habit.completedDates);
    await habit.save();
    res.json(habit);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update habit details
router.put('/:id', async (req, res) => {
  try {
    const updated = await Habit.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Habit not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a habit
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Habit.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Habit not found' });
    res.json({ message: 'Habit deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
