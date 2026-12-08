import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <span className="navbar-brand">
        <span className="navbar-brand-mark" aria-hidden="true">+</span>
        MediSlot
      </span>
      <div className="navbar-links">
        {token && (
          <NavLink to="/book" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Book Appointment
          </NavLink>
        )}
        {token && (
          <NavLink to="/my-appointments" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            My Appointments
          </NavLink>
        )}
        {token && role === 'doctor' && (
          <NavLink to="/doctor" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Doctor Panel
          </NavLink>
        )}
        {token && (
          <button className="nav-logout" onClick={handleLogout}>
            Logout {user?.name ? `(${user.name.split(' ')[0]})` : ''}
          </button>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
