const mongoose = require('mongoose');

const ALLOWED_SLOTS = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];

// Validates POST /appointments body before any DB call
const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  }

  if (!date || isNaN(Date.parse(date))) {
    return res.status(400).json({ success: false, message: 'date must be a valid date' });
  }

  // Date must not be in the past (compare at midnight UTC)
  const chosen = new Date(date);
  chosen.setUTCHours(0, 0, 0, 0);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (chosen < today) {
    return res.status(400).json({ success: false, message: 'date cannot be in the past' });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}` });
  }

  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' });
  }

  next();
};

module.exports = validateAppointment;
