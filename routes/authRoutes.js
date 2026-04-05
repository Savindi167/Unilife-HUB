const express  = require('express');
const jwt      = require('jsonwebtoken');
const User     = require('../models/User');
const { validateAuth } = require('../middleware/validate');

const router = express.Router();

const JWT_SECRET  = process.env.JWT_SECRET  || 'wb_secret_key_change_in_prod';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

/** Helper — sign a token carrying userId + name */
const signToken = (user) =>
  jwt.sign(
    { userId: user._id.toString(), name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );

/* ── POST /api/auth/register ─────────────────────────────────────────────── */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const errs = validateAuth(req.body, true);
    if (errs.length) return res.status(400).json({ error: errs[0] });

    const exists = await User.findOne({ email: email.trim().toLowerCase() });
    if (exists)
      return res.status(409).json({ error: 'An account with that email already exists.' });

    const user  = await User.create({ name, email, password });
    const token = signToken(user);

    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── POST /api/auth/login ─────────────────────────────────────────────────── */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const errs = validateAuth(req.body, false);
    if (errs.length) return res.status(400).json({ error: errs[0] });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password.' });

    const match = await user.matchPassword(password);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password.' });

    const token = signToken(user);

    res.json({
      message: 'Login successful.',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── GET /api/auth/me  (verify token) ────────────────────────────────────── */
router.get('/me', (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer '))
    return res.status(401).json({ error: 'No token provided.' });

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ user: decoded });
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
});

module.exports = router;
