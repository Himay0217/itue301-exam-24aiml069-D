import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API = import.meta.env.VITE_API_URL;

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  // Client-side filters — no extra API call when changed
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter,   setTypeFilter]   = useState('All');

  useEffect(() => {
    const fetchAppts = async () => {
      try {
        const res = await fetch(`${API}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) { logout(); navigate('/'); return; }
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        setAppointments(data.appointments);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchAppts();
  }, [token]);

  // Cancel — updates the single appointment in state from API response, no full re-fetch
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
      setAppointments((prev) => prev.map((a) => (a._id === appt._id ? data.appointment : a)));
    } catch {
      alert('Cancel failed. Try again.');
    }
  };

  // Filter on already-fetched array
  const filtered = appointments.filter((a) =>
    (statusFilter === 'All' || a.status === statusFilter) &&
    (typeFilter   === 'All' || a.visitType === typeFilter)
  );

  return (
    <div className="page-wide">
      <h1 className="page-title">My Appointments</h1>

      {/* Filter bar */}
      <div className="filter-bar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          {['All', 'in-person', 'video'].map((t) => (
            <option key={t} value={t}>{t === 'All' ? 'All Visit Types' : t}</option>
          ))}
        </select>
        {(statusFilter !== 'All' || typeFilter !== 'All') && (
          <button style={{ background:'none', border:'none', color:'#2563eb', cursor:'pointer', fontSize:'0.88rem' }}
            onClick={() => { setStatusFilter('All'); setTypeFilter('All'); }}>
            Clear filters
          </button>
        )}
      </div>

      {loading && <div className="loading"><div className="spinner" />Loading your appointments…</div>}
      {error   && <div className="alert-error">{error}</div>}

      {!loading && !error && filtered.length === 0 && (
        <div className="empty-state">
          <p>No appointments match your filters.</p>
        </div>
      )}

      {!loading && !error && filtered.map((appt) => (
        <AppointmentCard
          key={appt._id}
          appointmentNo={appt.appointmentNo}
          doctorName={appt.doctorId?.name || 'Unknown Doctor'}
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

export default MyAppointmentsPage;
