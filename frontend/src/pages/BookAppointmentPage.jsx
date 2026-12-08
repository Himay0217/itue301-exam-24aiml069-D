import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;

const TIME_SLOTS = ['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30'];

function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({ doctorId:'', date:'', timeSlot:'09:00', visitType:'in-person' });
  const [loading, setLoading] = useState(false);
  const [fetchingDoctors, setFetchingDoctors] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Fetch doctors for the dropdown
  useEffect(() => {
    fetch(`${API}/doctors`)
      .then((r) => r.json())
      .then((data) => { if (data.success) setDoctors(data.doctors); })
      .catch(() => {})
      .finally(() => setFetchingDoctors(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Compute payable fee during render — not stored in state
  const selectedDoctor = doctors.find((d) => d._id === form.doctorId);
  const payableFee = selectedDoctor
    ? form.visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch(`${API}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(Array.isArray(data.message) ? data.message.join(', ') : data.message);
      } else {
        setMessage(`Appointment booked! No: ${data.appointment.appointmentNo}`);
        setForm({ doctorId:'', date:'', timeSlot:'09:00', visitType:'in-person' });
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Book Appointment</h2>
      {message && <p style={styles.success}>{message}</p>}
      {error && <p style={styles.error}>{error}</p>}

      {fetchingDoctors ? <p>Loading doctors…</p> : (
        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Doctor selector */}
          <label style={styles.label}>Doctor</label>
          <select style={styles.input} name="doctorId" value={form.doctorId} onChange={handleChange} required>
            <option value="">-- Select Doctor --</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                {d.name} — {d.specialization} (₹{d.consultationFee}){!d.isAvailable ? ' [Unavailable]' : ''}
              </option>
            ))}
          </select>

          {/* Date */}
          <label style={styles.label}>Date</label>
          <input style={styles.input} type="date" name="date" value={form.date} onChange={handleChange} required />

          {/* Time slot */}
          <label style={styles.label}>Time Slot</label>
          <select style={styles.input} name="timeSlot" value={form.timeSlot} onChange={handleChange}>
            {TIME_SLOTS.map((s) => <option key={s}>{s}</option>)}
          </select>

          {/* Visit type */}
          <label style={styles.label}>Visit Type</label>
          <select style={styles.input} name="visitType" value={form.visitType} onChange={handleChange}>
            <option value="in-person">In-Person</option>
            <option value="video">Video</option>
          </select>

          {/* Live fee preview — derived from selected doctor + visit type, not stored separately */}
          {payableFee !== null && (
            <p style={styles.fee}>Payable fee: ₹{payableFee}</p>
          )}

          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Booking…' : 'Book Appointment'}
          </button>
        </form>
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth:'480px', margin:'32px auto', padding:'0 16px' },
  form:      { display:'flex', flexDirection:'column' },
  label:     { marginTop:'10px', marginBottom:'4px', fontWeight:'bold', fontSize:'0.9rem' },
  input:     { padding:'8px', borderRadius:'4px', border:'1px solid #ccc' },
  btn:       { marginTop:'16px', padding:'10px', background:'#1a73e8', color:'#fff', border:'none', borderRadius:'4px', cursor:'pointer' },
  fee:       { marginTop:'10px', fontWeight:'bold', color:'#1a73e8', fontSize:'1.05rem' },
  success:   { color:'green' },
  error:     { color:'red' },
};

export default BookAppointmentPage;
