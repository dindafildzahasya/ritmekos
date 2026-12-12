import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  AtSign,
  BellRing,
  CalendarClock,
  ChevronRight,
  ShieldCheck,
  UserRound
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../lib/api.js';

function Profile() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState(null);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(true);

  const isRespondent = user?.role !== 'admin';
  const username = user?.username?.trim() || 'Pengguna';
  const initial = username.charAt(0).toUpperCase();
  const roleLabel = user?.role === 'admin' ? 'Administrator' : 'Responden';
  const email = user?.email?.trim() || '';

  useEffect(() => {
    if (!isRespondent) {
      setIsLoadingSchedule(false);
      return undefined;
    }

    let mounted = true;

    async function loadScheduleSummary() {
      try {
        const data = await apiRequest('/schedules/me');
        if (mounted) {
          setSchedule(data.schedule ?? null);
        }
      } catch {
        if (mounted) {
          setSchedule(null);
        }
      } finally {
        if (mounted) {
          setIsLoadingSchedule(false);
        }
      }
    }

    loadScheduleSummary();

    return () => {
      mounted = false;
    };
  }, [isRespondent]);

  const hasActiveReminder = Boolean(
    schedule?.sleepReminderEnabled || schedule?.wakeReminderEnabled
  );

  const reminderSummary = !schedule
    ? 'Menunggu jadwal tidur'
    : schedule.sleepReminderEnabled && schedule.wakeReminderEnabled
      ? 'Tidur & Bangun aktif'
      : schedule.sleepReminderEnabled
        ? 'Pengingat tidur aktif'
        : schedule.wakeReminderEnabled
          ? 'Pengingat bangun aktif'
          : 'Nonaktif';

  return (
    <DashboardLayout
      role={user?.role ?? 'responden'}
      pageTitle="Profil Saya"
    >
      <div className="profile-container">
        <section className="dashboard-card profile-card">
          <div className="profile-header">
            <div className="profile-avatar">{initial}</div>

            <div className="profile-header-meta">
              <div className="profile-name-row">
                <h2>{username}</h2>
                <span className="profile-role-pill">{roleLabel}</span>
              </div>
            </div>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title">Informasi Akun</h3>

            <div className="profile-rows">
              <div className="profile-row">
                <div className="profile-row-label">
                  <UserRound size={17} />
                  <span>Username</span>
                </div>
                <strong className="profile-row-value">{username}</strong>
              </div>

              <div className="profile-row">
                <div className="profile-row-label">
                  <AtSign size={17} />
                  <span>Email</span>
                </div>
                {email ? (
                  <strong className="profile-row-value">{email}</strong>
                ) : (
                  <span className="profile-row-muted">
                    Belum tersedia pada akun ini
                  </span>
                )}
              </div>
            </div>
          </div>

          {isRespondent && (
            <div className="profile-section">
              <div className="profile-section-top">
                <h3 className="profile-section-title">Jadwal &amp; Pengingat</h3>
                <Link to="/schedule" className="profile-link-btn">
                  Kelola Jadwal
                  <ChevronRight size={14} />
                </Link>
              </div>

              <div className="profile-rows">
                <div className="profile-row">
                  <div className="profile-row-label">
                    <CalendarClock size={17} />
                    <span>Target Jadwal Tidur</span>
                  </div>

                  <div className="profile-row-right">
                    {isLoadingSchedule ? (
                      <span className="profile-row-muted">Memuat...</span>
                    ) : schedule ? (
                      <strong className="profile-row-value">
                        {schedule.targetSleep} – {schedule.targetWake}
                      </strong>
                    ) : (
                      <span className="profile-row-muted">Belum diatur</span>
                    )}

                    {!isLoadingSchedule && (
                      <span
                        className={`profile-status-badge ${
                          schedule ? 'is-active' : 'is-idle'
                        }`}
                      >
                        {schedule ? 'Aktif' : 'Kosong'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="profile-row">
                  <div className="profile-row-label">
                    <BellRing size={17} />
                    <span>Pengingat Harian</span>
                  </div>

                  <div className="profile-row-right">
                    {isLoadingSchedule ? (
                      <span className="profile-row-muted">Memuat...</span>
                    ) : (
                      <strong
                        className={
                          hasActiveReminder
                            ? 'profile-row-value'
                            : 'profile-row-muted'
                        }
                      >
                        {reminderSummary}
                      </strong>
                    )}

                    {!isLoadingSchedule && (
                      <span
                        className={`profile-status-badge ${
                          hasActiveReminder ? 'is-active' : 'is-idle'
                        }`}
                      >
                        {hasActiveReminder ? 'Aktif' : 'Nonaktif'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="profile-footnote">
            <ShieldCheck size={16} />
            <span>
              Password tidak ditampilkan demi keamanan akun. Jaga kerahasiaan
              informasi login kamu.
            </span>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default Profile;