
import { useEffect, useState } from 'react';

import {
  ClipboardList,
  Search,
  CalendarDays,
  Moon,
  Sun,
  UsersRound,
  CheckCircle2,
  Filter,
  Info
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

function formatDate(dateString) {
  if (!dateString) return '-';

  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function AdminSleepLogs() {
  const [logs, setLogs] = useState([]);
  const [respondents, setRespondents] = useState([]);

  const [summary, setSummary] = useState({
    totalLogs: 0,
    activeRespondents: 0,
    targetMetCount: 0
  });

  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Mengambil catatan dan daftar seluruh responden.
  useEffect(() => {
    let mounted = true;

    async function loadMonitoringData() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const [logsData, respondentsData] = await Promise.all([
          apiRequest('/admin/sleep-logs'),
          apiRequest('/admin/respondents')
        ]);

        if (!mounted) return;

        setLogs(logsData.logs);
        setSummary(logsData.summary);

        setRespondents(respondentsData.respondents);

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

    loadMonitoringData();

    return () => {
      mounted = false;
    };
  }, []);

  // Filter berdasarkan username dan tanggal tidur.
  const filteredLogs = logs.filter((log) => {
    const searchText = search.toLowerCase().trim();

    const matchesUser =
      selectedUser === 'all' ||
      log.username === selectedUser;

    const matchesSearch =
      log.username.toLowerCase().includes(searchText) ||
      log.date.includes(searchText) ||
      formatDate(log.date).toLowerCase().includes(searchText);

    return matchesUser && matchesSearch;
  });

  return (
    <DashboardLayout
      role="admin"
      pageTitle="Monitoring Catatan Tidur"
      subtitle="Melihat seluruh catatan tidur yang dimasukkan responden."
    >
      {/* INTRO */}
      <section className="monitor-intro-banner logs-intro-banner">
        <div>
          <span className="welcome-eyebrow">
            SLEEP RECORD MONITORING
          </span>

          <h2>Seluruh Catatan Tidur</h2>

          <p>
            Pantau target dan waktu tidur aktual dari
            seluruh responden yang terdaftar.
          </p>
        </div>

        <div className="monitor-banner-icon">
          <ClipboardList size={52} strokeWidth={1.2} />
        </div>
      </section>

      {/* STATISTICS */}
      <section className="stats-grid monitor-log-stats">
        <div className="stat-card">
          <div className="stat-icon record-icon">
            <ClipboardList size={21} />
          </div>

          <p>Total Catatan Tidur</p>

          <h3>
            {isLoading ? '...' : summary.totalLogs}
          </h3>

          <span>Seluruh catatan tersimpan</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon sleep-icon">
            <UsersRound size={21} />
          </div>

          <p>Responden Aktif</p>

          <h3>
            {isLoading ? '...' : summary.activeRespondents}
          </h3>

          <span>Memiliki catatan tidur</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon duration-icon">
            <CheckCircle2 size={21} />
          </div>

          <p>Memenuhi Target</p>

          <h3>
            {isLoading ? '...' : summary.targetMetCount}
          </h3>

          <span>Catatan mencapai target durasi</span>
        </div>
      </section>

      {/* ERROR */}
      {errorMessage && (
        <div className="monitor-notice error" role="alert">
          <Info size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* MONITORING TABLE */}
      <section className="dashboard-card monitor-table-card">
        <div className="monitor-table-heading">
          <div>
            <span className="card-eyebrow">
              ALL SLEEP RECORDS
            </span>

            <h3>Riwayat Catatan Tidur Responden</h3>

            <p>
              Data target dan waktu tidur aktual masing-masing responden.
            </p>
          </div>

          <div className="monitor-heading-icon">
            <CalendarDays size={20} />
          </div>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="monitor-toolbar">
          <div className="monitor-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Cari username atau tanggal..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="monitor-filter">
            <Filter size={17} />

            <select
              value={selectedUser}
              onChange={(event) => setSelectedUser(event.target.value)}
              aria-label="Filter berdasarkan responden"
            >
              <option value="all">Semua Responden</option>

              {respondents.map((respondent) => (
                <option
                  key={respondent.id}
                  value={respondent.username}
                >
                  {respondent.username}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="monitor-table-wrapper">
          <table className="dashboard-table monitor-logs-table">
            <thead>
              <tr>
                <th>Responden</th>
                <th>Tanggal Tidur</th>
                <th>Target Tidur</th>
                <th>Aktual Tidur</th>
                <th>Target Bangun</th>
                <th>Aktual Bangun</th>
                <th>Durasi Aktual</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="monitor-empty">
                    Mengambil catatan tidur...
                  </td>
                </tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="monitor-user-cell">
                        <div className="monitor-user-avatar">
                          {log.username.charAt(0).toUpperCase()}
                        </div>

                        <strong>{log.username}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="monitor-date-cell">
                        <CalendarDays size={14} />
                        {formatDate(log.date)}
                      </span>
                    </td>

                    <td>
                      <span className="monitor-time target-time">
                        {log.targetSleep}
                      </span>
                    </td>

                    <td>
                      <span className="monitor-time">
                        <Moon size={13} />
                        {log.sleepTime}
                      </span>
                    </td>

                    <td>
                      <span className="monitor-time target-time">
                        {log.targetWake}
                      </span>
                    </td>

                    <td>
                      <span className="monitor-time">
                        <Sun size={13} />
                        {log.wakeTime}
                      </span>
                    </td>

                    <td>
                      <span className="duration-badge">
                        {log.duration}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`monitor-status ${
                          log.meetsTarget ? 'active' : 'inactive'
                        }`}
                      >
                        {log.meetsTarget
                          ? 'Mencapai Target'
                          : 'Di Bawah Target'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="monitor-empty">
                    <ClipboardList size={29} />

                    <strong>Catatan tidur tidak ditemukan</strong>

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
            Menampilkan {isLoading ? '...' : filteredLogs.length}
            {' '}dari {isLoading ? '...' : logs.length} catatan tidur
          </span>
        </div>
      </section>

      <div className="dashboard-note">
        <Info size={16} />

        <span>
          Semua catatan diambil dari database MySQL.
          Admin hanya dapat memantau data seluruh responden
          melalui halaman ini.
        </span>
      </div>
    </DashboardLayout>
  );
}

export default AdminSleepLogs;
