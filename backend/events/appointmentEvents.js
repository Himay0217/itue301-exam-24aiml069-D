const { EventEmitter } = require('events');

// Single shared instance used across the app
class AppointmentEmitter extends EventEmitter {}

const appointmentEmitter = new AppointmentEmitter();

module.exports = appointmentEmitter;
