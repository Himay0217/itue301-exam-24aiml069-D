import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import DoctorPanel from './pages/DoctorPanel'; // normal import (not lazy) for pre-lazy bundle size

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LoginPage />} />

          {/* Protected: patient */}
          <Route path="/book" element={
            <ProtectedRoute>
              <BookAppointmentPage />
            </ProtectedRoute>
          } />
          <Route path="/my-appointments" element={
            <ProtectedRoute>
              <MyAppointmentsPage />
            </ProtectedRoute>
          } />

          {/* Doctor only */}
          <Route path="/doctor" element={
            <ProtectedRoute requiredRole="doctor">
              <DoctorPanel />
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
