import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { TripCartProvider, useTripCart } from './context/TripCartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

const HomePage = lazy(() => import('./pages/HomePage'));
const PlanYourTripSection = lazy(() => import('./components/PlanYourTripSection'));
const TripPaymentDrawer = lazy(() => import('./components/TripPaymentDrawer'));
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const GuidesDirectoryPage = lazy(() =>
  import('./pages/DirectoriesPages').then((m) => ({ default: m.GuidesDirectoryPage }))
);
const HotelsDirectoryPage = lazy(() =>
  import('./pages/DirectoriesPages').then((m) => ({ default: m.HotelsDirectoryPage }))
);
const TouristDashboardPage = lazy(() => import('./pages/TouristDashboardPage'));
const GuideDashboardPage = lazy(() => import('./pages/GuideDashboardPage'));
const DriverDashboardPage = lazy(() => import('./pages/DriverDashboardPage'));
const CustomerSupportDashboardPage = lazy(() =>
  import('./pages/SupportEmergencyDashboards').then((m) => ({
    default: m.CustomerSupportDashboardPage,
  }))
);
const EmergencySupportDashboardPage = lazy(() =>
  import('./pages/SupportEmergencyDashboards').then((m) => ({
    default: m.EmergencySupportDashboardPage,
  }))
);
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="flex items-center gap-3 text-sm font-medium text-[#0B1D3A]">
        <span className="w-4 h-4 rounded-full border-2 border-[#C59B43] border-t-transparent animate-spin" />
        Loading IndiaCompanion...
      </div>
    </div>
  );
}

function LazyPaymentDrawer() {
  const { drawerOpen } = useTripCart();
  if (!drawerOpen) return null;
  return (
    <Suspense fallback={null}>
      <TripPaymentDrawer />
    </Suspense>
  );
}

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
              <LazyPaymentDrawer />
              <div className="flex-1">
              <Suspense fallback={<PageLoader />}>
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
              </Suspense>
            </div>
              <Footer />
            </div>
          </BrowserRouter>
        </TripCartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
