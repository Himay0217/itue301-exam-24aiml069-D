const appointmentEmitter = require('../events/appointmentEvents');

// Listen for the appointment-booked event and simulate an SMS reminder
appointmentEmitter.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start  | ${appointmentNo} with Dr.${doctorName} on ${date} ${timeSlot} | ${new Date().toISOString()}`);
    // Simulate a 2-second async operation (e.g. calling an SMS gateway)
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[REMINDER] done   | ${appointmentNo} | ${new Date().toISOString()}`);
  } catch (err) {
    // Never crash the server on a listener error
    console.error('[REMINDER] error:', err.message);
  }
});
