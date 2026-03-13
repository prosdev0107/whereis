const express = require('express');
const { calculateBadges } = require('../services/badges');

const router = express.Router();

// GET /api/badges - Calculate and return badges/awards
router.get('/badges', (req, res) => {
  try {
    const badges = calculateBadges();
    res.json(badges);
  } catch (error) {
    console.error('Badges error:', error.message);
    res.status(500).json({ error: 'Failed to calculate badges' });
  }
});

module.exports = router;
