import { Navigate, Route, Routes } from 'react-router';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

import RespondentDashboard from './pages/RespondentDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

import SleepSchedule from './pages/SleepSchedule.jsx';
import SleepTracker from './pages/SleepTracker.jsx';
import SleepProgress from './pages/SleepProgress.jsx';
import Profile from './pages/Profile.jsx';

import AdminRespondents from './pages/AdminRespondents.jsx';
import AdminSleepLogs from './pages/AdminSleepLogs.jsx';

import SleepReminderManager from './components/SleepReminderManager.jsx';

import {
  GuestOnlyRoute,
  ProtectedRoute
} from './components/RouteGuards.jsx';

import { useAuth } from './context/AuthContext.jsx';

import './App.css';
import './Profile.css';

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="session-loading">Memeriksa sesi pengguna...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={
        user.role === 'admin'
          ? '/dashboard/admin'
          : '/dashboard/respondent'
      }
      replace
    />
  );
}

function App() {
  return (
    <>
      <SleepReminderManager />

      <Routes>
        {/* HALAMAN UMUM */}
        <Route path="/" element={<HomeRedirect />} />

        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <Login />
            </GuestOnlyRoute>
          }
        />

        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <Register />
            </GuestOnlyRoute>
          }
        />

        {/* DASHBOARD RESPONDEN */}
        <Route
          path="/dashboard/respondent"
          element={
            <ProtectedRoute allowedRoles={['responden']}>
              <RespondentDashboard />
            </ProtectedRoute>
          }
        />

        {/* PROFIL PENGGUNA: RESPONDEN DAN ADMIN */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['responden', 'admin']}>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* FITUR RESPONDEN */}
        <Route
          path="/schedule"
          element={
            <ProtectedRoute allowedRoles={['responden']}>
              <SleepSchedule />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracker"
          element={
            <ProtectedRoute allowedRoles={['responden']}>
              <SleepTracker />
            </ProtectedRoute>
          }
        />

        <Route
          path="/progress"
          element={
            <ProtectedRoute allowedRoles={['responden']}>
              <SleepProgress />
            </ProtectedRoute>
          }
        />

        {/* DASHBOARD ADMIN */}
        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* FITUR ADMIN */}
        <Route
          path="/admin/respondents"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminRespondents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/logs"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminSleepLogs />
            </ProtectedRoute>
          }
        />

        {/* URL TIDAK DIKENAL */}
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </>
  );
}

export default App;