const express = require('express');
const cors = require('cors');
const { generalLimiter, writeLimiter, searchLimiter } = require('./middleware/rateLimiter');
const checkinRoutes = require('./routes/checkins');
const searchRoutes = require('./routes/search');
const badgeRoutes = require('./routes/badges');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting
app.use('/api', generalLimiter);
app.use('/api/checkin', writeLimiter);
app.use('/api/search', searchLimiter);

// Routes
app.use('/api', checkinRoutes);
app.use('/api', searchRoutes);
app.use('/api', badgeRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = app;
