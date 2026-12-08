import React from 'react';

// Colour map for status badges
const STATUS_COLORS = {
  'booked':          '#1a73e8', // blue
  'checked-in':      '#00897b', // teal
  'in-consultation': '#f57c00', // orange
  'completed':       '#388e3c', // green
  'cancelled':       '#757575', // grey
};

// Formats a date to DD/MM/YYYY
function formatDate(dateStr) {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

// Presentational: receives data and onCancel, never calls the API itself
function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const badgeColor = STATUS_COLORS[status] || '#757575';

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.apptNo}>#{appointmentNo}</span>
        {/* Status pill badge */}
        <span style={{ ...styles.badge, background: badgeColor }}>{status}</span>
        {/* VIDEO tag only for video visits */}
        {visitType === 'video' && <span style={styles.videoTag}>VIDEO</span>}
      </div>

      <p style={styles.line}><strong>Doctor:</strong> {doctorName}</p>
      <p style={styles.line}><strong>Date:</strong> {formatDate(date)}</p>
      <p style={styles.line}><strong>Time Slot:</strong> {timeSlot}</p>
      <p style={styles.line}><strong>Visit Type:</strong> {visitType}</p>
      <p style={styles.line}><strong>Fee:</strong> ₹{fee}</p>

      {/* Cancel button only when status is booked */}
      {status === 'booked' && (
        <button style={styles.cancelBtn} onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </div>
  );
}

const styles = {
  card:      { border:'1px solid #ddd', borderRadius:'8px', padding:'16px', marginBottom:'12px', background:'#fff', maxWidth:'480px' },
  header:    { display:'flex', gap:'8px', alignItems:'center', marginBottom:'10px' },
  apptNo:    { fontWeight:'bold', color:'#555' },
  badge:     { color:'#fff', padding:'2px 10px', borderRadius:'12px', fontSize:'0.8rem' },
  videoTag:  { background:'#6a1b9a', color:'#fff', padding:'2px 8px', borderRadius:'4px', fontSize:'0.75rem' },
  line:      { margin:'4px 0', fontSize:'0.95rem' },
  cancelBtn: { marginTop:'10px', background:'#e53935', color:'#fff', border:'none', padding:'6px 16px', borderRadius:'4px', cursor:'pointer' },
};

export default AppointmentCard;
