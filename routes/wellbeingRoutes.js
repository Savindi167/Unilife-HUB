const express  = require('express');
const router   = express.Router();
const Wellbeing = require('../models/Wellbeing');
const { validateWellbeing, validateWellbeingUpdate } = require('../middleware/validate');

const getTodayStr = () => new Date().toISOString().split('T')[0];

// GET all entries for a user (newest first, max 60)
router.get('/:userId', async (req, res) => {
  try {
    const entries = await Wellbeing.find({ userId: req.params.userId })
      .sort({ date: -1 })
      .limit(60);
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET today's entry
router.get('/:userId/today', async (req, res) => {
  try {
    const entry = await Wellbeing.findOne({
      userId: req.params.userId,
      date:   getTodayStr(),
    });
    res.json(entry || null);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET last 7 days (for weekly charts)
router.get('/:userId/week', async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const fromStr = sevenDaysAgo.toISOString().split('T')[0];

    const entries = await Wellbeing.find({
      userId: req.params.userId,
      date:   { $gte: fromStr },
    }).sort({ date: 1 });

    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a new check-in
router.post('/', async (req, res) => {
  try {
    const { userId, date, mood, stressLevel, sleepHours, waterIntake, notes } = req.body;

    // Validate input
    const errs = validateWellbeing(req.body);
    if (errs.length) return res.status(400).json({ error: errs[0] });

    const entryDate = date || getTodayStr();

    // Enforce one check-in per day
    const existing = await Wellbeing.findOne({ userId, date: entryDate });
    if (existing) {
      return res.status(409).json({
        error: 'A check-in already exists for today. Please update it instead.',
        existing,
      });
    }

    const entry = new Wellbeing({
      userId, date: entryDate, mood, stressLevel, sleepHours, waterIntake, notes,
    });
    const saved = await entry.save();
    res.status(201).json(saved);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Check-in already exists for today.' });
    }
    res.status(400).json({ error: err.message });
  }
});

// PUT update an existing check-in
router.put('/:id', async (req, res) => {
  try {
    // Validate update fields
    const errs = validateWellbeingUpdate(req.body);
    if (errs.length) return res.status(400).json({ error: errs[0] });

    const updated = await Wellbeing.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Entry not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE a check-in
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Wellbeing.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Entry not found' });
    res.json({ message: 'Entry deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
