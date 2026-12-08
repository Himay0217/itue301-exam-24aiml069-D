import React from 'react';

// Lazy-loaded Doctor Panel — produces a separate bundle chunk
function DoctorPanel() {
  return (
    <div style={{ maxWidth:'520px', margin:'32px auto', padding:'0 16px' }}>
      <h2>Doctor Panel</h2>
      <p>Welcome, Doctor! Use this panel to manage appointments.</p>
      {/* Placeholder for future status update controls */}
      <div style={{ padding:'16px', border:'1px dashed #aaa', borderRadius:'8px', color:'#555' }}>
        Status update controls will appear here.
      </div>
    </div>
  );
}

export default DoctorPanel;
