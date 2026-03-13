const express = require('express');
const checkinRepo = require('../db/checkinRepository');
const { searchPlace } = require('../services/geonames');
const { sendCheckinConfirmation } = require('../services/email');
const { validateEmail, validateTimestamp, validateLocation, isValidEmail, sanitize } = require('../utils/validators');
const { csvEscape } = require('../utils/csv');
const { validateTravel } = require('../utils/geo');

const router = express.Router();

// POST /api/checkin - Submit a location check-in
router.post('/checkin', async (req, res) => {
  try {
    const { email, timestamp, location, selectedPlace } = req.body;

    // Collect all validation errors
    const errors = [];
    const emailErr = validateEmail(email);
    const tsErr = validateTimestamp(timestamp);
    if (emailErr) errors.push(emailErr);
    if (tsErr) errors.push(tsErr);

    // If a pre-selected place was provided, validate it; otherwise validate location string
    if (selectedPlace) {
      if (!selectedPlace.name || !selectedPlace.latitude || !selectedPlace.longitude || !selectedPlace.geonameId) {
        errors.push('Invalid selected place data');
      }
    } else {
      const locErr = validateLocation(location);
      if (locErr) errors.push(locErr);
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    // Sanitize inputs
    const cleanEmail = sanitize(email).toLowerCase();
    const cleanTimestamp = sanitize(timestamp);

    // Use pre-selected place or fall back to GeoNames search
    let place;
    if (selectedPlace) {
      place = {
        name: sanitize(String(selectedPlace.name)),
        latitude: parseFloat(selectedPlace.latitude),
        longitude: parseFloat(selectedPlace.longitude),
        country: sanitize(String(selectedPlace.country || '')),
        population: parseInt(selectedPlace.population) || 0,
        geonameId: parseInt(selectedPlace.geonameId),
      };
    } else {
      const cleanLocation = sanitize(location);
      place = await searchPlace(cleanLocation);

      if (!place) {
        return res.status(404).json({
          error: `Could not find location: "${cleanLocation}"`,
        });
      }
    }

    // Travel-speed validation: can't go Delhi → Seattle in 15 min
    const prevCheckin = checkinRepo.findClosestBefore(cleanEmail, cleanTimestamp);
    if (prevCheckin) {
      const travelCheck = validateTravel(
        prevCheckin,
        place.latitude,
        place.longitude,
        cleanTimestamp,
        place.name
      );
      if (!travelCheck.valid) {
        return res.status(400).json({ errors: [travelCheck.message] });
      }
    }

    // Store normalized record
    const checkin = checkinRepo.create({
      email: cleanEmail,
      timestamp: cleanTimestamp,
      locationName: place.name,
      latitude: place.latitude,
      longitude: place.longitude,
      country: place.country,
      population: place.population,
      geonameId: place.geonameId,
    });

    console.log(`Check-in recorded: ${cleanEmail} at ${place.name} (${place.latitude}, ${place.longitude})`);

    // Send confirmation email (fire-and-forget — don't block the response)
    sendCheckinConfirmation(checkin).catch((err) => {
      console.error('Email send failed:', err.message);
    });

    res.status(201).json(checkin);
  } catch (error) {
    console.error('Check-in error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/checkins?page=1&limit=15&search=... - Get paginated check-in records
router.get('/checkins', (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 15));
    const search = (req.query.search || '').trim();

    const result = checkinRepo.findPaginated({ page, limit, search });
    res.json(result);
  } catch (error) {
    console.error('Fetch error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/checkins/all - Get all check-in records (unpaginated, for map/export views)
router.get('/checkins/all', (req, res) => {
  try {
    const rows = checkinRepo.findAll();
    res.json(rows);
  } catch (error) {
    console.error('Fetch error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/checkins/export - Export records as CSV
router.get('/checkins/export', (req, res) => {
  try {
    const rows = checkinRepo.findAllForExport();

    const header = 'email,timestamp,location_name,latitude,longitude,country,population,created_at';
    const csvRows = rows.map((r) =>
      [
        csvEscape(r.email),
        csvEscape(r.timestamp),
        csvEscape(r.location_name),
        r.latitude,
        r.longitude,
        csvEscape(r.country),
        r.population || 0,
        csvEscape(r.created_at),
      ].join(',')
    );
    const csv = [header, ...csvRows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="checkins.csv"');
    res.send(csv);
  } catch (error) {
    console.error('Export error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/checkins/:email - Get location history for a specific person
router.get('/checkins/:email', (req, res) => {
  try {
    const { email } = req.params;

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const rows = checkinRepo.findByEmail(email.toLowerCase());
    res.json(rows);
  } catch (error) {
    console.error('Fetch error:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
