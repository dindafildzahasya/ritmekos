
import { useEffect, useState } from 'react';

import {
  UsersRound,
  Clock3,
  ClipboardList,
  Activity,
  ArrowUpRight,
  CalendarDays,
  Info
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

function formatDate(dateString) {
  if (!dateString) return '-';

  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function AdminDashboard() {
  const [summary, setSummary] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const currentDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  // Mengambil ringkasan Admin dari MySQL melalui Express.
  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const data = await apiRequest('/admin/summary');

        if (!mounted) return;

        setSummary(data.summary);

      } catch (error) {
        if (mounted) {
          setErrorMessage(error.message);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const recentLogs = summary?.recentLogs || [];

  return (
    <DashboardLayout
      role="admin"
      pageTitle="Dashboard"
      subtitle={currentDate}
    >
      {/* WELCOME BANNER */}
      <section className="admin-welcome-banner">
        <div>
          <span className="welcome-eyebrow">
            ADMINISTRATION OVERVIEW
          </span>

          <h2>Selamat Datang, Administrator</h2>

          <p>
            Pantau data responden dan aktivitas pencatatan
            tidur melalui halaman administrasi RitmeKos.
          </p>
        </div>

        <div className="admin-welcome-decoration">
          <UsersRound size={76} strokeWidth={1.1} />
        </div>
      </section>

      {/* ERROR MESSAGE */}
      {errorMessage && (
        <div className="monitor-notice error" role="alert">
          <Info size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STATISTICS */}
      <section className="stats-grid admin-stats-grid">
        <div className="stat-card">
          <div className="stat-icon record-icon">
            <UsersRound size={21} />
          </div>

          <p>Total Responden</p>

          <h3>
            {isLoading ? '...' : summary?.totalRespondents ?? 0}
          </h3>

          <span>Akun responden terdaftar</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon sleep-icon">
            <Clock3 size={21} />
          </div>

          <p>Jadwal Tidur</p>

          <h3>
            {isLoading ? '...' : summary?.totalSchedules ?? 0}
          </h3>

          <span>Responden memiliki jadwal</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon duration-icon">
            <ClipboardList size={21} />
          </div>

          <p>Total Catatan Tidur</p>

          <h3>
            {isLoading ? '...' : summary?.totalLogs ?? 0}
          </h3>

          <span>Catatan dari seluruh responden</span>
        </div>
      </section>

      {/* SYSTEM OVERVIEW */}
      <section className="admin-overview-grid">
        <div className="dashboard-card admin-summary-card">
          <div className="card-heading">
            <div>
              <span className="card-eyebrow">
                SYSTEM OVERVIEW
              </span>

              <h3>Ringkasan Sistem</h3>

              <p>Ikhtisar data RitmeKos</p>
            </div>

            <div className="card-icon">
              <Activity size={20} />
            </div>
          </div>

          <div className="overview-list">
            <div className="overview-row">
              <span>Responden terdaftar</span>

              <strong>
                {isLoading
                  ? '...'
                  : `${summary?.totalRespondents ?? 0} pengguna`}
              </strong>
            </div>

            <div className="overview-row">
              <span>Responden memiliki jadwal</span>

              <strong>
                {isLoading
                  ? '...'
                  : `${summary?.totalSchedules ?? 0} pengguna`}
              </strong>
            </div>

            <div className="overview-row">
              <span>Responden belum memiliki jadwal</span>

              <strong>
                {isLoading
                  ? '...'
                  : `${summary?.totalWithoutSchedule ?? 0} pengguna`}
              </strong>
            </div>

            <div className="overview-row">
              <span>Persentase pengisian jadwal</span>

              <strong>
                {isLoading
                  ? '...'
                  : `${summary?.schedulePercentage ?? 0}%`}
              </strong>
            </div>
          </div>
        </div>

        <div className="dashboard-card admin-info-card">
          <div className="admin-info-icon">
            <CalendarDays size={23} />
          </div>

          <span className="card-eyebrow">
            ADMINISTRATION
          </span>

          <h3>Pengelolaan Data</h3>

          <p>
            Administrator dapat melihat daftar responden
            dan seluruh catatan tidur yang tersimpan
            dalam sistem.
          </p>

          <div className="admin-info-footer">
            <span>Monitoring data secara terpusat</span>
            <ArrowUpRight size={18} />
          </div>
        </div>
      </section>

      {/* RECENT LOGS */}
      <section className="dashboard-card recent-card">
        <div className="card-heading recent-heading">
          <div>
            <span className="card-eyebrow">
              LATEST ACTIVITIES
            </span>

            <h3>Catatan Tidur Terbaru</h3>

            <p>
              Ringkasan aktivitas pencatatan dari responden.
            </p>
          </div>

          <div className="recent-heading-icon">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="recent-table-wrapper">
          <table className="dashboard-table admin-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Tanggal Tidur</th>
                <th>Waktu Tidur</th>
                <th>Waktu Bangun</th>
                <th>Durasi</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="monitor-empty">
                    Mengambil catatan terbaru...
                  </td>
                </tr>
              ) : recentLogs.length > 0 ? (
                recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="table-user">
                        <div className="table-avatar">
                          {log.username.charAt(0).toUpperCase()}
                        </div>

                        <strong>{log.username}</strong>
                      </div>
                    </td>

                    <td>{formatDate(log.date)}</td>
                    <td>{log.sleep}</td>
                    <td>{log.wake}</td>

                    <td>
                      <span className="duration-badge">
                        {log.duration}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="monitor-empty">
                    <ClipboardList size={27} />

                    <strong>Belum ada catatan tidur</strong>

                    <span>
                      Catatan dari responden akan tampil di sini.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dashboard-note">
        <ArrowUpRight size={16} />

        <span>
          Statistik dan catatan terbaru diperoleh langsung
          dari database MySQL.
        </span>
      </div>
    </DashboardLayout>
  );
}

export default AdminDashboard;
