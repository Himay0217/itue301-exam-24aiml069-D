const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEmitter = require('../events/appointmentEvents');

const router = express.Router();

// Status transition order
const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

// Helper: compute fee from doctor's consultationFee and visitType
function computeFee(consultationFee, visitType) {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
}

// Helper: generate unique appointmentNo  e.g. MS1717600000000123
function generateAppointmentNo() {
  return 'MS' + Date.now() + Math.floor(100 + Math.random() * 900);
}

// POST /api/v1/appointments  — patient only
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  try {
    const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

    // Check doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({ success: false, message: 'Doctor not found' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor is not available' });
    }

    // Store date at midnight UTC so clashes on the same day compare equal
    const appointmentDate = new Date(date);
    appointmentDate.setUTCHours(0, 0, 0, 0);

    // Clash check: same doctor, date, slot, not cancelled
    const clash = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (clash) {
      return res.status(409).json({ success: false, message: 'This slot is already booked' });
    }

    // Compute fee server-side — ignore any fee sent by client
    const fee = computeFee(doctor.consultationFee, visitType);
    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // Send 201 BEFORE the reminder fires
    res.status(201).json({ success: true, appointment });

    // Emit event for async background reminder (does NOT block response)
    appointmentEmitter.emit('appointment-booked', {
      appointmentNo,
      doctorName: doctor.name,
      date: appointmentDate.toISOString().slice(0, 10),
      timeSlot,
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/v1/appointments/my  — patient only
router.get('/my', authGuard, authorize('patient'), async (req, res) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1 });
    res.json({ success: true, appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/v1/appointments/:id/cancel  — owner only
router.patch('/:id/cancel', authGuard, async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    // Only the owner may cancel
    if (appt.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointments' });
    }
    if (appt.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }
    appt.status = 'cancelled';
    await appt.save();
    res.json({ success: true, appointment: appt });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/v1/appointments/:id/status  — doctor only; moves status forward
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    const currentIdx = STATUS_ORDER.indexOf(appt.status);
    if (currentIdx === -1 || currentIdx === STATUS_ORDER.length - 1) {
      return res.status(400).json({ success: false, message: 'Cannot advance status further' });
    }
    appt.status = STATUS_ORDER[currentIdx + 1];
    await appt.save();
    res.json({ success: true, appointment: appt });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
