const mongoose = require('mongoose');

const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

// Validates POST /appointments body BEFORE any DB call — returns 400 on failure
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // 1. doctorId must be a valid ObjectId
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  }

  // 2. date must be provided and parseable
  if (!date) {
    return res.status(400).json({ success: false, message: 'date is required (YYYY-MM-DD)' });
  }

  // Accept YYYY-MM-DD; parse as UTC midnight directly to avoid timezone shift
  const dateParts = String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateParts) {
    return res.status(400).json({ success: false, message: 'date must be in YYYY-MM-DD format' });
  }
  const utcMidnight = new Date(Date.UTC(
    parseInt(dateParts[1]),
    parseInt(dateParts[2]) - 1,
    parseInt(dateParts[3])
  ));
  if (isNaN(utcMidnight.getTime())) {
    return res.status(400).json({ success: false, message: 'date is not a valid calendar date' });
  }

  // 3. date must not be in the past (compare at UTC midnight)
  const todayUTC = new Date();
  todayUTC.setUTCHours(0, 0, 0, 0);
  if (utcMidnight < todayUTC) {
    return res.status(400).json({ success: false, message: 'date cannot be in the past' });
  }

  // 4. timeSlot must be one of the 8 allowed values
  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  // 5. visitType (optional) must be in-person or video
  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' });
  }

  // Attach the parsed UTC midnight date so the route handler doesn't re-parse
  req.parsedDate = utcMidnight;
  next();
};

module.exports = validateAppointment;
