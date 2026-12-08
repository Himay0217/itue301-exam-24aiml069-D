import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

// Lazy-loaded — Vite splits DoctorPanel into its own chunk.
// The chunk is only downloaded when a doctor navigates to /doctor.
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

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

          {/* Lazy + role doctor — non-doctors are redirected to /my-appointments */}
          <Route path="/doctor" element={
            <ProtectedRoute requiredRole="doctor">
              <Suspense fallback={
                <div className="loading" style={{ padding: '48px 32px' }}>
                  <div className="spinner" />
                  Loading doctor tools…
                </div>
              }>
                <DoctorPanel />
              </Suspense>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
