import { Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

function LoadingSession() {
  return (
    <div className="session-loading">
      Memeriksa sesi pengguna...
    </div>
  );
}

// Halaman yang hanya boleh dibuka sebelum login.
export function GuestOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSession />;
  }

  if (user) {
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

  return children;
}

// Halaman yang hanya boleh dibuka oleh pengguna terautentikasi
// dengan role yang sesuai.
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSession />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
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

  return children;
}