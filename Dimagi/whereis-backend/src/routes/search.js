const express = require('express');
const checkinRepo = require('../db/checkinRepository');
const { searchPlaces } = require('../services/geonames');

const router = express.Router();

// GET /api/search?q=...&sort=relevance|population|distance&email=...
router.get('/search', async (req, res) => {
  try {
    const query = (req.query.q || '').trim();
    const sort = req.query.sort || 'relevance';

    if (query.length < 2) {
      return res.json([]);
    }

    const searchOptions = { maxRows: 5, sort };

    // For distance sort, look up the user's last known location
    if (sort === 'distance' && req.query.email) {
      const lastCheckin = checkinRepo.findLatestByEmail(req.query.email.toLowerCase());
      if (lastCheckin) {
        searchOptions.lastLocation = {
          latitude: lastCheckin.latitude,
          longitude: lastCheckin.longitude,
        };
      }
    }

    const results = await searchPlaces(query, searchOptions);
    res.json(results);
  } catch (error) {
    console.error('Search error:', error.message);
    res.status(500).json({ error: 'Failed to search locations' });
  }
});

module.exports = router;
