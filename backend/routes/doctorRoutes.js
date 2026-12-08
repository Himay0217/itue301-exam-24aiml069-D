const express   = require('express');
const NodeCache = require('node-cache');
const Doctor    = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

const cache    = new NodeCache({ stdTTL: 60 }); // 60-second TTL (Task 5)
const CACHE_KEY = 'doctors:all';

// ── GET /api/v1/doctors  — public, cached ─────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      return res.set('X-Cache', 'HIT').status(200).json({ success: true, doctors: cached });
    }
    const doctors = await Doctor.find().lean(); // .lean() returns plain JS objects, safe to cache
    cache.set(CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS').status(200).json({ success: true, doctors });
  } catch (err) {
    next(err);
  }
});

// ── PATCH /api/v1/doctors/:id  — doctor or admin; toggles isAvailable ─────────
// Also invalidates the cache so next GET is a MISS
router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(CACHE_KEY); // invalidate so next GET fetches fresh data
    res.status(200).json({ success: true, doctor });
  } catch (err) {
    next(err); // CastError → 400 handled centrally
  }
});

module.exports = router;
