const mongoose = require('mongoose');

const ALLOWED_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',   required: true },
    doctorId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date:          { type: Date,   required: true },
    timeSlot:      { type: String, required: true, enum: { values: ALLOWED_SLOTS, message: 'Invalid time slot' } },
    visitType:     { type: String, enum: ['in-person', 'video'], default: 'in-person' },
    fee:           { type: Number, min: 0 },
    status:        {
      type: String,
      enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
      default: 'booked',
    },
  },
  { timestamps: true, collection: 'Appointment' }  // exact collection name
);

// Compound indexes per Task 4
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
