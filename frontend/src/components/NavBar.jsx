import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav style={styles.nav}>
      <span style={styles.brand}>🏥 MediSlot</span>
      <div style={styles.links}>
        {token && <Link to="/book" style={styles.link}>Book</Link>}
        {token && <Link to="/my-appointments" style={styles.link}>My Appointments</Link>}
        {token && role === 'doctor' && <Link to="/doctor" style={styles.link}>Doctor Panel</Link>}
        {token && (
          <button onClick={handleLogout} style={styles.btn}>Logout</button>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav:   { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 24px', background:'#1a73e8', color:'#fff' },
  brand: { fontWeight:'bold', fontSize:'1.2rem' },
  links: { display:'flex', gap:'16px', alignItems:'center' },
  link:  { color:'#fff', textDecoration:'none' },
  btn:   { background:'transparent', border:'1px solid #fff', color:'#fff', padding:'4px 12px', cursor:'pointer', borderRadius:'4px' },
};

export default NavBar;
