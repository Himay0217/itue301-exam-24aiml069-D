import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API = import.meta.env.VITE_API_URL;

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');

  // Client-side filter state
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter]     = useState('All');

  // Fetch appointments on mount
  useEffect(() => {
    const fetchAppts = async () => {
      try {
        const res = await fetch(`${API}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        setAppointments(data.appointments);
      } catch (err) {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchAppts();
  }, [token]);

  // Cancel an appointment and update state from response (no full re-fetch)
  const handleCancel = async (appointmentNo) => {
    const appt = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!appt) return;
    try {
      const res = await fetch(`${API}/appointments/${appt._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message); return; }
      // Update only the cancelled appointment in state
      setAppointments((prev) =>
        prev.map((a) => (a._id === appt._id ? data.appointment : a))
      );
    } catch {
      alert('Cancel failed');
    }
  };

  // Client-side filtering — no extra API call
  const filtered = appointments.filter((a) =>
    (statusFilter === 'All' || a.status === statusFilter) &&
    (typeFilter   === 'All' || a.visitType === typeFilter)
  );

  return (
    <div style={styles.container}>
      <h2>My Appointments</h2>

      {/* Filters */}
      <div style={styles.filters}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {['All','booked','checked-in','in-consultation','completed','cancelled'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          {['All','in-person','video'].map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {loading && <p>Loading…</p>}
      {error   && <p style={styles.error}>{error}</p>}

      {!loading && !error && filtered.length === 0 && <p>No appointments found.</p>}

      {!loading && !error && filtered.map((appt) => (
        <AppointmentCard
          key={appt._id}
          appointmentNo={appt.appointmentNo}
          doctorName={appt.doctorId?.name || 'Unknown'}
          date={appt.date}
          timeSlot={appt.timeSlot}
          visitType={appt.visitType}
          status={appt.status}
          fee={appt.fee}
          onCancel={handleCancel}
        />
      ))}
    </div>
  );
}

const styles = {
  container: { maxWidth:'520px', margin:'32px auto', padding:'0 16px' },
  filters:   { display:'flex', gap:'12px', marginBottom:'16px' },
  error:     { color:'red' },
};

export default MyAppointmentsPage;
