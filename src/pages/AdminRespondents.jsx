
import { useEffect, useState } from 'react';

import {
  UsersRound,
  Search,
  CalendarDays,
  ClipboardList,
  Filter,
  CheckCircle2,
  AlertCircle,
  Info
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

// Memformat tanggal menjadi bahasa Indonesia.
function formatDate(dateString) {
  if (!dateString) return '-';

  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function AdminRespondents() {
  const [respondents, setRespondents] = useState([]);

  const [summary, setSummary] = useState({
    totalRespondents: 0,
    totalSchedules: 0,
    totalWithoutSchedule: 0,
    schedulePercentage: 0
  });

  const [search, setSearch] = useState('');
  const [scheduleFilter, setScheduleFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Mengambil semua data responden melalui API Admin.
  useEffect(() => {
    let mounted = true;

    async function loadRespondents() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const data = await apiRequest('/admin/respondents');

        if (!mounted) return;

        setRespondents(data.respondents);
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

    loadRespondents();

    return () => {
      mounted = false;
    };
  }, []);

  // Pencarian dan filter status jadwal.
  const filteredRespondents = respondents.filter((respondent) => {
    const searchText = search.toLowerCase().trim();

    const matchesSearch = respondent.username
      .toLowerCase()
      .includes(searchText);

    const hasSchedule = Boolean(
      respondent.targetSleep && respondent.targetWake
    );

    const matchesSchedule =
      scheduleFilter === 'all' ||
      (scheduleFilter === 'has-schedule' && hasSchedule) ||
      (scheduleFilter === 'no-schedule' && !hasSchedule);

    return matchesSearch && matchesSchedule;
  });

  return (
    <DashboardLayout
      role="admin"
      pageTitle="Monitoring Responden"
      subtitle="Melihat daftar akun dan aktivitas seluruh responden."
    >
      <section className="monitor-intro-banner">
        <div>
          <span className="welcome-eyebrow">
            RESPONDENT MANAGEMENT
          </span>

          <h2>Data Seluruh Responden</h2>

          <p>
            Pantau akun responden, jadwal tidur, dan jumlah
            catatan yang telah mereka masukkan ke dalam sistem.
          </p>
        </div>

        <div className="monitor-banner-icon">
          <UsersRound size={52} strokeWidth={1.2} />
        </div>
      </section>

      {/* STATISTICS */}
      <section className="stats-grid monitor-stats">
        <div className="stat-card">
          <div className="stat-icon record-icon">
            <UsersRound size={21} />
          </div>

          <p>Total Responden</p>

          <h3>
            {isLoading ? '...' : summary.totalRespondents}
          </h3>

          <span>Seluruh akun terdaftar</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon sleep-icon">
            <CheckCircle2 size={21} />
          </div>

          <p>Sudah Memiliki Jadwal</p>

          <h3>
            {isLoading ? '...' : summary.totalSchedules}
          </h3>

          <span>
            {isLoading
              ? 'Mengambil data...'
              : `${summary.schedulePercentage}% dari seluruh responden`}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-icon wake-icon">
            <AlertCircle size={21} />
          </div>

          <p>Belum Memiliki Jadwal</p>

          <h3>
            {isLoading ? '...' : summary.totalWithoutSchedule}
          </h3>

          <span>Belum mengatur jadwal tidur</span>
        </div>
      </section>

      {/* ERROR */}
      {errorMessage && (
        <div className="monitor-notice error" role="alert">
          <Info size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* RESPONDENT TABLE */}
      <section className="dashboard-card monitor-table-card">
        <div className="monitor-table-heading">
          <div>
            <span className="card-eyebrow">
              REGISTERED USERS
            </span>

            <h3>Daftar Responden</h3>

            <p>
              Informasi akun dan aktivitas pencatatan tidur.
            </p>
          </div>

          <div className="monitor-heading-icon">
            <ClipboardList size={20} />
          </div>
        </div>

        <div className="monitor-toolbar">
          <div className="monitor-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Cari username responden..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="monitor-filter">
            <Filter size={17} />

            <select
              value={scheduleFilter}
              onChange={(event) =>
                setScheduleFilter(event.target.value)
              }
              aria-label="Filter status jadwal"
            >
              <option value="all">Semua Status</option>
              <option value="has-schedule">
                Sudah Memiliki Jadwal
              </option>
              <option value="no-schedule">
                Belum Memiliki Jadwal
              </option>
            </select>
          </div>
        </div>

        <div className="monitor-table-wrapper">
          <table className="dashboard-table monitor-respondent-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Tanggal Registrasi</th>
                <th>Target Tidur</th>
                <th>Target Bangun</th>
                <th>Total Catatan</th>
                <th>Status Jadwal</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="monitor-empty">
                    Mengambil data responden...
                  </td>
                </tr>
              ) : filteredRespondents.length > 0 ? (
                filteredRespondents.map((respondent) => {
                  const hasSchedule = Boolean(
                    respondent.targetSleep && respondent.targetWake
                  );

                  return (
                    <tr key={respondent.id}>
                      <td>
                        <div className="monitor-user-cell">
                          <div className="monitor-user-avatar">
                            {respondent.username.charAt(0).toUpperCase()}
                          </div>

                          <strong>{respondent.username}</strong>
                        </div>
                      </td>

                      <td>
                        <span className="monitor-date-cell">
                          <CalendarDays size={14} />
                          {formatDate(respondent.createdAt)}
                        </span>
                      </td>

                      <td>{respondent.targetSleep || '-'}</td>

                      <td>{respondent.targetWake || '-'}</td>

                      <td>
                        <span className="monitor-count">
                          {respondent.totalLogs}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`monitor-status ${
                            hasSchedule ? 'active' : 'inactive'
                          }`}
                        >
                          {hasSchedule
                            ? 'Sudah Diatur'
                            : 'Belum Diatur'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="monitor-empty">
                    <UsersRound size={29} />

                    <strong>Responden tidak ditemukan</strong>

                    <span>
                      Coba gunakan kata kunci atau filter lainnya.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="monitor-table-footer">
          <span>
            Menampilkan {isLoading ? '...' : filteredRespondents.length}
            {' '}dari {isLoading ? '...' : respondents.length} responden
          </span>
        </div>
      </section>

      <div className="dashboard-note">
        <Info size={16} />

        <span>
          Data responden diambil langsung dari MySQL.
          Halaman ini hanya menyediakan akses monitoring.
        </span>
      </div>
    </DashboardLayout>
  );
}

export default AdminRespondents;
