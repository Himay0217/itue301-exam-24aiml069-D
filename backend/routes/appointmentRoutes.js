const express     = require('express');
const Appointment = require('../models/Appointment');
const Doctor      = require('../models/Doctor');
const authGuard   = require('../middleware/authGuard');
const authorize   = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEmitter  = require('../events/appointmentEvents');

const router = express.Router();

// Status ladder — movement is forward only
const STATUS_ORDER = ['booked', 'checked-in', 'in-consultation', 'completed'];

// Fee rule: video = 80% of consultationFee, rounded to nearest rupee
function computeFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

// Unique appointment number e.g. MS17176000000001234
function generateAppointmentNo() {
  return 'MS' + Date.now() + Math.floor(100 + Math.random() * 900);
}

// ── POST /api/v1/appointments  — patient only ─────────────────────────────────
// validateAppointment runs BEFORE any DB call
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const appointmentDate = req.parsedDate; // set by validateAppointment (UTC midnight)

    // (a) Doctor must exist and be available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({ success: false, message: 'Doctor not found' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor is not available' });
    }

    // (b) Clash check — same doctor, date, slot, not cancelled → 409
    const clash = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (clash) {
      return res.status(409).json({ success: false, message: 'This slot is already booked' });
    }

    // (c) Fee computed server-side; client value ignored
    const fee           = computeFee(doctor.consultationFee, visitType);
    const appointmentNo = generateAppointmentNo();

    // (d/e) Save and return 201
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date:     appointmentDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // 201 sent BEFORE the reminder (Task 5 requirement)
    res.status(201).json({ success: true, appointment });

    // Async background event — does NOT block the response
    appointmentEmitter.emit('appointment-booked', {
      appointmentNo,
      doctorName: doctor.name,
      date:       appointmentDate.toISOString().slice(0, 10),
      timeSlot,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/v1/appointments/my  — patient only ───────────────────────────────
// IMPORTANT: this route must be declared BEFORE /:id routes so Express matches it first
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1 }); // newest first
    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// ── PATCH /api/v1/appointments/:id/cancel  — owner only ──────────────────────
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // 403 if caller is not the patient who owns this appointment
    if (appt.patientId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointments' });
    }

    // 400 if not in booked status
    if (appt.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }

    appt.status = 'cancelled';
    await appt.save();
    res.status(200).json({ success: true, appointment: appt });
  } catch (err) {
    next(err); // CastError → 400 centrally
  }
});

// ── PATCH /api/v1/appointments/:id/status  — doctor only ─────────────────────
// Moves status one step forward: booked → checked-in → in-consultation → completed
// Any backward or skipped move → 400
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const currentIdx = STATUS_ORDER.indexOf(appt.status);
    if (currentIdx === -1) {
      return res.status(400).json({ success: false, message: 'Cannot advance a cancelled appointment' });
    }
    if (currentIdx === STATUS_ORDER.length - 1) {
      return res.status(400).json({ success: false, message: 'Appointment is already completed' });
    }

    appt.status = STATUS_ORDER[currentIdx + 1];
    await appt.save();
    res.status(200).json({ success: true, appointment: appt });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
