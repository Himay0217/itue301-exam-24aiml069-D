import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL;
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors,         setDoctors]         = useState([]);
  const [fetchingDoctors, setFetchingDoctors] = useState(true);
  const [form,    setForm]    = useState({ doctorId: '', date: '', timeSlot: '09:00', visitType: 'in-person' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error,   setError]   = useState('');

  useEffect(() => {
    fetch(`${API}/doctors`)
      .then((r) => r.json())
      .then((data) => { if (data.success) setDoctors(data.doctors); })
      .catch(() => {})
      .finally(() => setFetchingDoctors(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Payable fee is derived during render from selected doctor + visitType — NOT stored in state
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
        setMessage(`Appointment confirmed! No: ${data.appointment.appointmentNo}`);
        setForm({ doctorId: '', date: '', timeSlot: '09:00', visitType: 'in-person' });
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h1 className="page-title">Book Appointment</h1>

      {message && <div className="alert-success">{message}</div>}
      {error   && <div className="alert-error">{error}</div>}

      {fetchingDoctors ? (
        <div className="loading"><div className="spinner" /> Loading doctors…</div>
      ) : (
        <div className="card">
          <form onSubmit={handleSubmit}>
            {/* Doctor */}
            <div className="form-group">
              <label className="form-label">Doctor</label>
              <select className="form-select" name="doctorId" value={form.doctorId} onChange={handleChange} required>
                <option value="">— Select a Doctor —</option>
                {doctors.map((d) => (
                  <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                    {d.name} · {d.specialization} · ₹{d.consultationFee}
                    {!d.isAvailable ? '  [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div className="form-group">
              <label className="form-label">Date</label>
              <input className="form-input" type="date" name="date" value={form.date} onChange={handleChange} required
                min={new Date().toISOString().slice(0, 10)} />
            </div>

            {/* Time Slot */}
            <div className="form-group">
              <label className="form-label">Time Slot</label>
              <select className="form-select" name="timeSlot" value={form.timeSlot} onChange={handleChange}>
                {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Visit Type */}
            <div className="form-group">
              <label className="form-label">Visit Type</label>
              <select className="form-select" name="visitType" value={form.visitType} onChange={handleChange}>
                <option value="in-person">🏥 In-Person</option>
                <option value="video">📹 Video Call</option>
              </select>
            </div>

            {/* Live fee — derived at render time, never a separate state variable */}
            {payableFee !== null && (
              <div className="fee-preview">
                💰 Payable Fee: ₹{payableFee}
                {form.visitType === 'video' && (
                  <span style={{ fontSize: '0.82rem', fontWeight: 400, marginLeft: 8, color: '#1d4ed8' }}>
                    (20% video discount applied)
                  </span>
                )}
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? 'Booking…' : 'Confirm Appointment'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default BookAppointmentPage;
