import { useEffect, useMemo, useState } from 'react';

import {
  Moon,
  Sun,
  ClipboardList,
  Activity,
  ArrowUpRight,
  Clock3,
  CalendarDays
} from 'lucide-react';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';

import { Line } from 'react-chartjs-2';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../lib/api.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
  Legend
);

// Mengambil data jadwal dari respons API.
function extractSchedule(response) {
  return (
    response?.schedule ??
    response?.data?.schedule ??
    (response?.target_tidur ? response : null) ??
    (response?.data?.target_tidur ? response.data : null)
  );
}

// Mengambil daftar catatan tidur dari respons API.
function extractLogs(response) {
  const candidates = [
    response?.logs,
    response?.sleepLogs,
    response?.data?.logs,
    response?.data,
    response
  ];

  return candidates.find(Array.isArray) ?? [];
}

// Mengubah format waktu HH:mm:ss menjadi menit.
function timeToMinutes(time) {
  if (!time) return null;

  const [hours, minutes] = String(time)
    .slice(0, 5)
    .split(':')
    .map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
}

// Menghitung durasi tidur dengan memperhitungkan pergantian hari.
function calculateDuration(start, end) {
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);

  if (startMinutes === null || endMinutes === null) {
    return null;
  }

  let duration = endMinutes - startMinutes;

  if (duration < 0) {
    duration += 24 * 60;
  }

  return duration > 0 ? duration : null;
}

// Format durasi, misalnya 7j 30m.
function formatDuration(totalMinutes) {
  if (totalMinutes === null || totalMinutes === undefined) {
    return '—';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}j ${String(minutes).padStart(2, '0')}m`;
}

// Format waktu menjadi HH:mm.
function formatTime(time) {
  return time ? String(time).slice(0, 5) : '—';
}

// Menentukan keterangan waktu (Dini Hari, Pagi, Siang, Sore, Malam).
function getTimeOfDayLabel(time, fallback) {
  const minutes = timeToMinutes(time);
  if (minutes === null) return fallback;

  const hour = Math.floor(minutes / 60);
  if (hour >= 5 && hour < 11) return 'Pagi';
  if (hour >= 11 && hour < 15) return 'Siang';
  if (hour >= 15 && hour < 18) return 'Sore';
  if (hour >= 18) return 'Malam';
  return 'Dini Hari';
}

// Mengubah tanggal database menjadi objek Date lokal.
function parseSleepDate(value) {
  if (!value) return null;

  if (value instanceof Date) {
    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );
  }

  const raw = String(value);

  // Untuk tanggal MySQL dalam format YYYY-MM-DD.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  // Untuk tanggal dengan format ISO.
  const parsed = new Date(raw);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );
}

// Menghasilkan kunci tanggal YYYY-MM-DD.
function getDateKey(value) {
  const date = parseSleepDate(value);

  if (!date) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Format tanggal dalam bahasa Indonesia.
function formatDate(value) {
  const date = parseSleepDate(value);

  if (!date) return '—';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

function RespondentDashboard() {
  const { user } = useAuth();

  const [schedule, setSchedule] = useState(null);
  const [sleepLogs, setSleepLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Mengambil jadwal dan catatan tidur dari akun yang sedang login.
  useEffect(() => {
    let cancelled = false;

    async function loadDashboardData() {
      setLoading(true);
      setErrorMessage('');

      const [scheduleResult, logsResult] = await Promise.allSettled([
        apiRequest('/schedules/me'),
        apiRequest('/sleep-logs/me')
      ]);

      if (cancelled) return;

      if (scheduleResult.status === 'fulfilled') {
        setSchedule(extractSchedule(scheduleResult.value));
      } else {
        setSchedule(null);
      }

      if (logsResult.status === 'fulfilled') {
        setSleepLogs(extractLogs(logsResult.value));
      } else {
        setSleepLogs([]);
      }

      if (
        scheduleResult.status === 'rejected' ||
        logsResult.status === 'rejected'
      ) {
        setErrorMessage(
          'Sebagian data dashboard belum dapat dimuat. Silakan periksa koneksi server.'
        );
      }

      setLoading(false);
    }

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

  const currentDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  // Mengolah catatan terbaru dan statistik tidur.
  const dashboardStats = useMemo(() => {
    const sortedLogs = [...sleepLogs].sort((a, b) => {
      const dateA = parseSleepDate(a.date);
      const dateB = parseSleepDate(b.date);

      return (dateB?.getTime() ?? 0) - (dateA?.getTime() ?? 0);
    });

    const durations = sleepLogs
      .map((log) => calculateDuration(log.sleepTime, log.wakeTime))
      .filter((duration) => duration !== null);

    const totalDuration = durations.reduce(
      (total, duration) => total + duration,
      0
    );

    const averageDuration = durations.length
      ? Math.round(totalDuration / durations.length)
      : null;

    return {
      sortedLogs,
      totalLogs: sleepLogs.length,
      averageDuration
    };
  }, [sleepLogs]);

  // Menghitung durasi berdasarkan target jadwal tidur.
  const targetDuration = calculateDuration(
    schedule?.targetSleep,
    schedule?.targetWake
  );

  // Membuat grafik berdasarkan tujuh hari terakhir.
  const weeklyData = useMemo(() => {
    const logsByDate = new Map();

    sleepLogs.forEach((log) => {
      const dateKey = getDateKey(log.date);

      if (dateKey) {
        logsByDate.set(dateKey, log);
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - 6 + index);

      const dateKey = getDateKey(date);
      const log = logsByDate.get(dateKey);

      const duration = log
        ? calculateDuration(log.sleepTime, log.wakeTime)
        : null;

      const logTarget = log
        ? calculateDuration(log.targetSleep, log.targetWake) ?? targetDuration
        : targetDuration;

      const isShort =
        duration !== null && logTarget !== null && duration < logTarget;

      return {
        day: new Intl.DateTimeFormat('id-ID', {
          weekday: 'short'
        }).format(date).replace('.', ''),
        durationHours: duration === null ? null : duration / 60,
        isShort
      };
    });
  }, [sleepLogs, targetDuration]);

  // Data grafik garis durasi tidur dengan warna hijau utama & titik peringatan merah.
  const dashboardChartData = {
    labels: weeklyData.map((item) => item.day),
    datasets: [
      {
        label: 'Durasi Tidur',
        data: weeklyData.map((item) => item.durationHours),
        borderColor: '#176B63',
        backgroundColor: 'rgba(23, 107, 99, 0.12)',
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        spanGaps: false,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: weeklyData.map((item) =>
          item.isShort ? '#D93636' : '#176B63'
        ),
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2
      }
    ]
  };

  // Pengaturan tampilan grafik.
  const dashboardChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const minutes = Math.round(context.parsed.y * 60);
            return `Durasi tidur: ${formatDuration(minutes)}`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#3D4D47',
          font: {
            weight: '600'
          }
        },
        border: {
          display: false
        }
      },
      y: {
        beginAtZero: true,
        suggestedMax: 10,
        ticks: {
          stepSize: 2,
          color: '#3D4D47',
          callback: (value) => `${value} jam`
        },
        grid: {
          color: 'rgba(195, 210, 202, 0.7)'
        },
        border: {
          display: false
        }
      }
    }
  };

  // Keterangan evaluasi singkat untuk rata-rata tidur.
  const averageHint = useMemo(() => {
    if (loading) return 'Menghitung rata-rata...';
    if (dashboardStats.averageDuration === null) {
      return 'Mulai catat tidur harianmu';
    }
    if (dashboardStats.averageDuration >= 420 && dashboardStats.averageDuration <= 540) {
      return 'Sesuai anjuran ideal (7–9 jam)';
    }
    if (dashboardStats.averageDuration < 420) {
      return 'Di bawah anjuran ideal 7 jam';
    }
    return 'Di atas anjuran 9 jam';
  }, [loading, dashboardStats.averageDuration]);

  // Mengambil tiga catatan tidur terbaru.
  const recentLogs = dashboardStats.sortedLogs.slice(0, 3);

  return (
    <DashboardLayout
      role="responden"
      pageTitle="Dashboard"
      subtitle={currentDate}
    >
      <section className="welcome-banner">
        <div className="welcome-text">
          <span className="welcome-eyebrow">RINGKASAN TIDUR PRIBADI</span>

          <h2>
            Selamat datang{user?.username ? `, ${user.username}` : ''}!
          </h2>
        </div>

        <div className="admin-welcome-decoration">
          <Moon size={36} strokeWidth={1.6} />
        </div>
      </section>

      {errorMessage && (
        <div className="dashboard-note">
          <ArrowUpRight size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon record-icon">
            <ClipboardList size={21} />
          </div>

          <p>Total Catatan</p>
          <h3>
            {loading ? '...' : dashboardStats.totalLogs}
          </h3>
          <span>Semua riwayat tidur yang tersimpan</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon duration-icon">
            <Activity size={21} />
          </div>

          <p>Rata-rata Tidur</p>
          <h3>
            {loading
              ? '...'
              : formatDuration(dashboardStats.averageDuration)}
          </h3>
          <span>{averageHint}</span>
        </div>
      </section>

      <section className="respondent-grid">
        <div className="dashboard-card weekly-card">
          <div className="card-heading">
            <div>
              <span className="card-eyebrow">RINGKASAN TIDUR MINGGUAN</span>
              <h3>Tren Durasi 7 Hari Terakhir</h3>
            </div>

            <div className="card-icon">
              <Activity size={20} />
            </div>
          </div>

          <div className="dashboard-line-chart-container">
            <Line
              data={dashboardChartData}
              options={dashboardChartOptions}
            />

            {loading && (
              <div className="dashboard-chart-empty">
                Memuat data tidur...
              </div>
            )}

            {!loading && !weeklyData.some((item) => item.durationHours !== null) && (
              <div className="dashboard-chart-empty">
                Belum ada catatan tidur selama tujuh hari terakhir.
              </div>
            )}
          </div>

          <div className="chart-legend">
            <span className="legend-dot" style={{ background: '#176B63' }} />
            <span>Sesuai target</span>
            <span
              className="legend-dot"
              style={{ marginLeft: '10px', background: '#D93636' }}
            />
            <span>Kurang dari target</span>
          </div>
        </div>

        <div className="dashboard-card schedule-card">
          <div className="card-heading">
            <div>
              <span className="card-eyebrow">JADWAL TIDUR HARIAN</span>
              <h3>Target Rutinitas</h3>
            </div>

            <div className="card-icon">
              <Clock3 size={20} />
            </div>
          </div>

          <div className="routine-item">
            <div className="routine-icon bedtime">
              <Moon size={20} />
            </div>

            <div className="routine-information">
              <span>Waktu Tidur</span>
              <strong>
                {loading ? '...' : formatTime(schedule?.targetSleep)}
              </strong>
            </div>

            <span className="routine-label">
              {getTimeOfDayLabel(schedule?.targetSleep, 'Malam')}
            </span>
          </div>

          <div className="routine-divider" />

          <div className="routine-item">
            <div className="routine-icon wakeup">
              <Sun size={20} />
            </div>

            <div className="routine-information">
              <span>Waktu Bangun</span>
              <strong>
                {loading ? '...' : formatTime(schedule?.targetWake)}
              </strong>
            </div>

            <span className="routine-label">
              {getTimeOfDayLabel(schedule?.targetWake, 'Pagi')}
            </span>
          </div>

          <div className="routine-duration">
            <span>Target durasi</span>
            <strong>
              {loading ? '...' : formatDuration(targetDuration)}
            </strong>
          </div>
        </div>
      </section>

      <section className="dashboard-card recent-card">
        <div className="card-heading recent-heading">
          <div>
            <span className="card-eyebrow">CATATAN TIDUR TERAKHIR</span>
            <h3>Riwayat Tidur Terbaru</h3>
          </div>

          <div className="recent-heading-icon">
            <CalendarDays size={20} />
          </div>
        </div>

        <div className="recent-table-wrapper">
          <table className="dashboard-table">
            <thead>
              <tr>
                <th>Tanggal Tidur</th>
                <th>Waktu Tidur</th>
                <th>Waktu Bangun</th>
                <th>Durasi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center' }}>
                    Memuat catatan tidur...
                  </td>
                </tr>
              ) : recentLogs.length === 0 ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center' }}>
                    Belum ada catatan tidur.
                  </td>
                </tr>
              ) : (
                recentLogs.map((log) => {
                  const duration = calculateDuration(
                    log.sleepTime,
                    log.wakeTime
                  );
                  const logTarget =
                    calculateDuration(log.targetSleep, log.targetWake) ??
                    targetDuration;
                  const meetsTarget =
                    duration !== null &&
                    logTarget !== null &&
                    duration >= logTarget;

                  return (
                    <tr key={log.id}>
                      <td>{formatDate(log.date)}</td>
                      <td>{formatTime(log.sleepTime)}</td>
                      <td>{formatTime(log.wakeTime)}</td>
                      <td>
                        <span
                          className={`duration-badge ${
                            logTarget === null
                              ? 'met'
                              : meetsTarget
                                ? 'met'
                                : 'short'
                          }`}
                        >
                          {formatDuration(duration)}
                          {logTarget !== null && (
                            <em>{meetsTarget ? ' · Sesuai' : ' · Kurang'}</em>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
}

export default RespondentDashboard;