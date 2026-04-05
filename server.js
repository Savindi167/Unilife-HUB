const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes      = require('./routes/authRoutes');
const wellbeingRoutes = require('./routes/wellbeingRoutes');
const habitRoutes     = require('./routes/habitRoutes');

const app = express();

app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'] }));
app.use(express.json());

app.use('/api/auth',      authRoutes);
app.use('/api/wellbeing', wellbeingRoutes);
app.use('/api/habits',    habitRoutes);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'OK', message: 'UNILIFE-HUB Well-being backend is running' })
);

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅  MongoDB connected to unilife_hub');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () =>
      console.log(`🚀  Server running at http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error('❌  MongoDB connection failed:', err.message);
    process.exit(1);
  });