const express = require('express');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

// Cache with 60-second TTL
const cache = new NodeCache({ stdTTL: 60 });
const CACHE_KEY = 'doctors:all';

// GET /api/v1/doctors  — public (cached)
router.get('/', async (req, res) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      // Serve from cache
      return res.set('X-Cache', 'HIT').json({ success: true, doctors: cached });
    }
    // Serve from DB
    const doctors = await Doctor.find();
    cache.set(CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS').json({ success: true, doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/v1/doctors/:id  — doctor only; toggles isAvailable and invalidates cache
router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    // Invalidate cache so next GET is a MISS with fresh data
    cache.del(CACHE_KEY);
    res.json({ success: true, doctor });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid doctor id' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
