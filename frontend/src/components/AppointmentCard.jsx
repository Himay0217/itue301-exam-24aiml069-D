import React from 'react';

// Colour map for status badges (blue, teal, orange, green, grey)
const STATUS_COLORS = {
  'booked':          '#2563eb',
  'checked-in':      '#0d9488',
  'in-consultation': '#d97706',
  'completed':       '#16a34a',
  'cancelled':       '#6b7280',
};

const STATUS_LABELS = {
  'booked':          'Booked',
  'checked-in':      'Checked In',
  'in-consultation': 'In Consultation',
  'completed':       'Completed',
  'cancelled':       'Cancelled',
};

// Format ISO date string as DD/MM/YYYY using UTC fields to avoid timezone shift
function formatDate(dateStr) {
  const d = new Date(dateStr);
  const dd   = String(d.getUTCDate()).padStart(2, '0');
  const mm   = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// Presentational: receives props and an onCancel callback, never calls the API itself
function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="appt-card">
      {/* Header: ID, status badge, video tag */}
      <div className="appt-card-header">
        <span className="appt-no">#{appointmentNo}</span>
        <span className="status-badge" style={{ background: badgeColor }}>
          {STATUS_LABELS[status] || status}
        </span>
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </div>

      {/* Detail grid */}
      <div className="appt-grid">
        <div className="appt-field">
          <span className="appt-field-label">Doctor</span>
          <span className="appt-field-value">{doctorName}</span>
        </div>
        <div className="appt-field">
          <span className="appt-field-label">Date</span>
          <span className="appt-field-value">{formatDate(date)}</span>
        </div>
        <div className="appt-field">
          <span className="appt-field-label">Time Slot</span>
          <span className="appt-field-value">{timeSlot}</span>
        </div>
        <div className="appt-field">
          <span className="appt-field-label">Visit Type</span>
          <span className="appt-field-value" style={{ textTransform: 'capitalize' }}>{visitType}</span>
        </div>
        <div className="appt-field">
          <span className="appt-field-label">Fee</span>
          <span className="appt-field-value appt-fee">₹{fee}</span>
        </div>
      </div>

      {/* Cancel button — only when status is booked */}
      {status === 'booked' && (
        <div className="appt-card-footer">
          <button className="btn-danger" onClick={() => onCancel(appointmentNo)}>
            Cancel Appointment
          </button>
        </div>
      )}
    </div>
  );
}

export default AppointmentCard;
