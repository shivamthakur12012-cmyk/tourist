import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { TripCartProvider } from './context/TripCartContext';
import Navbar from './components/Navbar';
import TripPaymentDrawer from './components/TripPaymentDrawer';
import Footer from './components/Footer';
import PlanYourTripSection from './components/PlanYourTripSection';
import HomePage from './pages/HomePage';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/AuthPages';
import { GuidesDirectoryPage, HotelsDirectoryPage } from './pages/DirectoriesPages';
import TouristDashboardPage from './pages/TouristDashboardPage';
import GuideDashboardPage from './pages/GuideDashboardPage';
import DriverDashboardPage from './pages/DriverDashboardPage';
import {
  CustomerSupportDashboardPage,
  EmergencySupportDashboardPage,
} from './pages/SupportEmergencyDashboards';
import AdminDashboardPage from './pages/AdminDashboardPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        Verifying session...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <TripCartProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#0B1D3A]">
              <Navbar />
              <TripPaymentDrawer />
              <div className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/plan-your-trip" element={<PlanYourTripSection standalone />} />
                <Route path="/book" element={<Navigate to="/plan-your-trip" replace />} />
                <Route path="/guides" element={<GuidesDirectoryPage />} />
                <Route path="/hotels" element={<HotelsDirectoryPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['tourist', 'admin', 'super_admin']}>
                      <TouristDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/guide"
                  element={
                    <ProtectedRoute allowedRoles={['guide', 'admin', 'super_admin']}>
                      <GuideDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/driver"
                  element={
                    <ProtectedRoute allowedRoles={['driver', 'admin', 'super_admin']}>
                      <DriverDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/support"
                  element={
                    <ProtectedRoute allowedRoles={['customer_support', 'admin', 'super_admin']}>
                      <CustomerSupportDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/emergency"
                  element={
                    <ProtectedRoute allowedRoles={['emergency_support', 'admin', 'super_admin']}>
                      <EmergencySupportDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute
                      allowedRoles={['admin', 'super_admin', 'operations', 'hotel_partner']}
                    >
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
              <Footer />
            </div>
          </BrowserRouter>
        </TripCartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
