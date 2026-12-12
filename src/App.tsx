import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardLayout from './components/layouts/DashboardLayout';
import { Spinner } from './components/ui';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const BooksPage = lazy(() => import('./pages/BooksPage'));
const MyLoansPage = lazy(() => import('./pages/MyLoansPage'));
const BorrowingHistoryPage = lazy(() => import('./pages/BorrowingHistoryPage'));
const RoomReservationPage = lazy(() => import('./pages/RoomReservationPage'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/OverviewPage'));
const AdminCirculation = lazy(() => import('./pages/admin/CirculationPage'));
const AdminCatalog = lazy(() => import('./pages/admin/CatalogPage'));
const AdminRooms = lazy(() => import('./pages/admin/RoomsPage'));
const AdminStudents = lazy(() => import('./pages/admin/StudentsPage'));
const AdminResets = lazy(() => import('./pages/admin/ResetsPage'));

function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Checking your session…" />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace /> : <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route element={<GuestOnly />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
              </Route>
              <Route element={<RequireAuth />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/books" element={<BooksPage />} />
                  <Route path="/loans" element={<MyLoansPage />} />
                  <Route path="/history" element={<BorrowingHistoryPage />} />
                  <Route path="/rooms" element={<RoomReservationPage />} />
                  <Route path="/profile" element={<UserProfilePage />} />
                </Route>
              </Route>
              <Route element={<RequireAdmin />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin" element={<AdminOverview />} />
                  <Route path="/admin/circulation" element={<AdminCirculation />} />
                  <Route path="/admin/catalog" element={<AdminCatalog />} />
                  <Route path="/admin/rooms" element={<AdminRooms />} />
                  <Route path="/admin/students" element={<AdminStudents />} />
                  <Route path="/admin/resets" element={<AdminResets />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <Toaster position="top-center" toastOptions={{ duration: 4000, className: '!rounded-xl !text-sm' }} />
        </AuthProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
