require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');

const authRoutes        = require('./routes/authRoutes');
const doctorRoutes      = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

// Register reminder listener once at startup (Task 5)
require('./listeners/reminderListener');

const app = express();

connectDB();

// ── Global middleware ──────────────────────────────────────────────────────────
app.use(cors({
  origin: '*',
  exposedHeaders: ['X-Cache'],   // let the browser/Postman see X-Cache
}));
app.use(express.json());
app.use(requestLogger);           // logs every request

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',         authRoutes);
app.use('/api/v1/doctors',      doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// ── 404 — unknown routes ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global error handler (registered last) ────────────────────────────────────
// Maps Mongoose errors to meaningful JSON; never exposes stack trace
app.use((err, req, res, next) => {
  // Mongoose validation error → 400 with field messages
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages });
  }
  // Duplicate key (email already registered, appointmentNo clash) → 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ success: false, message: `Duplicate value for ${field}` });
  }
  // Invalid ObjectId → 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}` });
  }
  // Everything else
  console.error(err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
