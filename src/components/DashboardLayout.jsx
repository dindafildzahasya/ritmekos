import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import {
  MoonStar,
  LayoutDashboard,
  Clock3,
  ClipboardList,
  Activity,
  UsersRound,
  FileText,
  LogOut,
  UserRound,
  ChevronRight
} from 'lucide-react';

const respondentMenus = [
  {
    label: 'Dashboard',
    path: '/dashboard/respondent',
    icon: LayoutDashboard,
    end: true
  },
  {
    label: 'Sleep Schedule',
    path: '/schedule',
    icon: Clock3
  },
  {
    label: 'Sleep Tracker',
    path: '/tracker',
    icon: ClipboardList
  },
  {
    label: 'Sleep Progress',
    path: '/progress',
    icon: Activity
  }
];

const adminMenus = [
  {
    label: 'Dashboard',
    path: '/dashboard/admin',
    icon: LayoutDashboard,
    end: true
  },
  {
    label: 'Monitoring Responden',
    path: '/admin/respondents',
    icon: UsersRound
  },
  {
    label: 'Catatan Tidur',
    path: '/admin/logs',
    icon: FileText
  }
];

function DashboardLayout({
  role = 'responden',
  pageTitle,
  subtitle,
  children
}) {
  const isAdmin = role === 'admin';
  const menus = isAdmin ? adminMenus : respondentMenus;

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const trimmedUsername = user?.username?.trim() || 'Pengguna';
  const avatarInitial = trimmedUsername.charAt(0).toUpperCase() || 'U';
  const roleText = isAdmin ? 'Administrator' : 'Responden';

  async function handleLogout() {
    setLogoutError('');
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error?.message || 'Logout gagal. Silakan coba lagi.');
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link
          to={isAdmin ? '/dashboard/admin' : '/dashboard/respondent'}
          className="dashboard-brand"
        >
          <div className="dashboard-brand-icon">
            <MoonStar size={22} />
          </div>

          <span>RitmeKos</span>
        </Link>

        <div className="sidebar-section">
          <p className="sidebar-label">MENU UTAMA</p>

          <nav className="sidebar-nav" aria-label="Menu utama">
            {menus.map((menu) => {
              const Icon = menu.icon;

              return (
                <NavLink
                  key={menu.path}
                  to={menu.path}
                  end={menu.end}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                  }
                >
                  <Icon size={19} />
                  <span>{menu.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <Link
            to="/profile"
            className="sidebar-role sidebar-profile-link"
            title="Lihat profil akun"
            aria-label={`Lihat profil akun ${trimmedUsername}`}
          >
            <div className="role-icon">
              <UserRound size={18} />
            </div>

            <div>
              <strong>{trimmedUsername}</strong>
              <span>{roleText}</span>
            </div>

            <ChevronRight className="profile-link-arrow" size={16} />
          </Link>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={18} />
            <span>{isLoggingOut ? 'Keluar...' : 'Keluar'}</span>
          </button>

          {logoutError && (
            <p className="form-message error" role="alert">
              {logoutError}
            </p>
          )}
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-title">
            <p>RitmeKos / {roleText}</p>
            <h1>{pageTitle}</h1>
          </div>

          <Link
            to="/profile"
            className="topbar-account"
            title="Lihat profil akun"
            aria-label={`Lihat profil akun ${trimmedUsername}`}
          >
            <div className="account-avatar">
              {avatarInitial}
            </div>

            <div className="account-information">
              <strong>{trimmedUsername}</strong>
              <span>{roleText}</span>
            </div>
          </Link>
        </header>

        <main className="dashboard-content">
          {subtitle && (
            <div className="dashboard-page-intro">
              <p>{subtitle}</p>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;