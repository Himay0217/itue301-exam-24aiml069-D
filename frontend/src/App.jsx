import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

// Lazy load DoctorPanel — Vite will split it into a separate chunk
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <Routes>
          {/* Public */}
          <Route path="/" element={<LoginPage />} />

          {/* Protected: any logged-in user */}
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

          {/* Lazy-loaded + role doctor required */}
          <Route path="/doctor" element={
            <ProtectedRoute requiredRole="doctor">
              <Suspense fallback={<p style={{ padding:'32px' }}>Loading doctor tools…</p>}>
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
