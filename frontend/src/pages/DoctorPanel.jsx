import React from 'react';
import { useAuth } from '../context/AuthContext';

// Normal (non-lazy) import for pre-lazy bundle measurement
// After recording bundle size, this will be converted to React.lazy()
function DoctorPanel() {
  const { user } = useAuth();

  return (
    <div className="page">
      <div className="doctor-panel-header">
        <h2>👨‍⚕️ Doctor Panel</h2>
        <p>Welcome, {user?.name || 'Doctor'}! Manage your patient appointments here.</p>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 12, color: '#1e293b' }}>Appointment Status Controls</h3>
        <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.6 }}>
          Use the status update feature to move patients through their visit:
        </p>
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {['Booked → Checked In', 'Checked In → In Consultation', 'In Consultation → Completed'].map((step, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: 8,
              background: '#f8fafc', border: '1px solid #e2e8f0'
            }}>
              <span style={{
                width: 24, height: 24, borderRadius: '50%',
                background: '#2563eb', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.78rem', fontWeight: 700, flexShrink: 0
              }}>{i + 1}</span>
              <span style={{ fontSize: '0.9rem', color: '#374151' }}>{step}</span>
            </div>
          ))}
        </div>
        <hr className="divider" />
        <p style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
          Use PATCH /api/v1/appointments/:id/status with your doctor token to advance appointment status.
        </p>
      </div>
    </div>
  );
}

export default DoctorPanel;
