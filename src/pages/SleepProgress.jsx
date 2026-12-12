import { useEffect, useState } from 'react';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

import { Line } from 'react-chartjs-2';

import {
  Moon,
  Activity,
  Target,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Info,
  CheckCircle2
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

// Mendaftarkan komponen yang digunakan oleh Chart.js.
ChartJS.register(
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
);

// Menghitung durasi tidur dalam menit.
function calculateDuration(startTime, endTime) {
  if (!startTime || !endTime || startTime === endTime) {
    return null;
  }

  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const start = startHour * 60 + startMinute;
  let end = endHour * 60 + endMinute;

  // Mengakomodasi tidur yang melewati tengah malam.
  if (end < start) {
    end += 24 * 60;
  }

  return end - start;
}

// Mengubah menit menjadi format jam dan menit.
function formatDuration(totalMinutes) {
  if (totalMinutes === null || totalMinutes === undefined) {
    return '-';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}j ${minutes}m`;
}

// Mengubah tanggal menjadi format Indonesia lengkap.
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

// Mengubah tanggal menjadi format singkat untuk kartu ringkasan.
function formatShortDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

// Format label pada grafik.
function formatChartDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric'
  }).format(date);
}

function SleepProgress() {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Mengambil data catatan tidur dari MySQL melalui Express.
  useEffect(() => {
    let mounted = true;

    async function loadProgress() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const data = await apiRequest('/sleep-logs/me');

        if (!mounted) return;

        setLogs(data.logs);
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

    loadProgress();

    return () => {
      mounted = false;
    };
  }, []);

  // Mengurutkan catatan dari tanggal terlama ke terbaru.
  const sortedLogs = [...logs].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Menghitung total durasi aktual.
  const totalActualMinutes = logs.reduce((total, log) => {
    return total + (calculateDuration(log.sleepTime, log.wakeTime) || 0);
  }, 0);

  // Menghitung total durasi target.
  const totalTargetMinutes = logs.reduce((total, log) => {
    return total + (calculateDuration(log.targetSleep, log.targetWake) || 0);
  }, 0);

  // Menghitung rata-rata durasi.
  const averageActual = logs.length > 0
    ? Math.round(totalActualMinutes / logs.length)
    : 0;

  const averageTarget = logs.length > 0
    ? Math.round(totalTargetMinutes / logs.length)
    : 0;

  // Menghitung selisih rata-rata aktual dengan target.
  const averageDifference = averageActual - averageTarget;

  // Menghitung jumlah catatan yang memenuhi target.
  const targetMetCount = logs.filter((log) => {
    const actual = calculateDuration(
      log.sleepTime,
      log.wakeTime
    );

    const target = calculateDuration(
      log.targetSleep,
      log.targetWake
    );

    return actual !== null && target !== null && actual >= target;
  }).length;

  const targetPercentage = logs.length > 0
    ? Math.round((targetMetCount / logs.length) * 100)
    : 0;

  // Mencari durasi tidur terlama dan terpendek.
  const logsWithDuration = sortedLogs
    .map((log) => ({
      ...log,
      actualDuration: calculateDuration(log.sleepTime, log.wakeTime)
    }))
    .filter((log) => log.actualDuration !== null);

  const longestLog = logsWithDuration.length > 0
    ? logsWithDuration.reduce((max, log) =>
        log.actualDuration > max.actualDuration ? log : max
      )
    : null;

  const shortestLog = logsWithDuration.length > 0
    ? logsWithDuration.reduce((min, log) =>
        log.actualDuration < min.actualDuration ? log : min
      )
    : null;

  const durationSpread = longestLog && shortestLog
    ? longestLog.actualDuration - shortestLog.actualDuration
    : 0;

  // Mengambil tujuh catatan terakhir untuk grafik.
  const weeklyLogs = sortedLogs.slice(-7);

  // Menyiapkan data grafik garis untuk membandingkan target dan durasi aktual.
  const chartData = {
    labels: weeklyLogs.map((log) => formatChartDate(log.date)),
    datasets: [
      {
        label: 'Target Tidur',
        data: weeklyLogs.map((log) => {
          const duration = calculateDuration(log.targetSleep, log.targetWake);
          return duration === null ? null : duration / 60;
        }),
        borderColor: '#A87912',
        backgroundColor: '#A87912',
        borderWidth: 2.5,
        tension: 0.35,
        fill: false,
        spanGaps: false,
        pointRadius: 3.5,
        pointHoverRadius: 5,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#A87912',
        pointBorderWidth: 2
      },
      {
        label: 'Durasi Aktual',
        data: weeklyLogs.map((log) => {
          const duration = calculateDuration(log.sleepTime, log.wakeTime);
          return duration === null ? null : duration / 60;
        }),
        borderColor: '#176B63',
        backgroundColor: '#176B63',
        borderWidth: 2.8,
        tension: 0.35,
        fill: false,
        spanGaps: false,
        pointRadius: 3.5,
        pointHoverRadius: 5,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#176B63',
        pointBorderWidth: 2
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      mode: 'index',
      intersect: false
    },

    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'end',

        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          padding: 18,
          color: '#5C6B65',

          font: {
            size: 11
          }
        }
      },

      tooltip: {
        backgroundColor: '#202B28',
        padding: 12,

        callbacks: {
          label: (context) => {
            const minutes = Math.round(context.parsed.y * 60);

            return `${context.dataset.label}: ${formatDuration(minutes)}`;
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
          color: '#5C6B65',

          font: {
            size: 10
          }
        },

        border: {
          display: false
        }
      },

      y: {
        beginAtZero: true,
        min: 0,
        suggestedMax: 10,

        ticks: {
          stepSize: 2,
          color: '#5C6B65',

          font: {
            size: 10
          },

          callback: (value) => `${value} jam`
        },

        grid: {
          color: '#D7E0DA'
        },

        border: {
          display: false
        }
      }
    }
  };

  return (
    <DashboardLayout
      role="responden"
      pageTitle="Sleep Progress"
    >
      {/* INTRODUCTION */}
      <section className="progress-intro-banner">
        <div>
          <span className="welcome-eyebrow">
            PROSES TIDURMU
          </span>
          <h2>Kenali perkembangan tidurmu</h2>
        </div>

        <div className="progress-banner-icon">
          <Activity size={44} strokeWidth={1.4} />
        </div>
      </section>

      {/* ERROR NOTIFICATION */}
      {errorMessage && (
        <div className="progress-notice error" role="alert">
          <Info size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* SUMMARY STATISTICS */}
      <section className="stats-grid progress-stats">
        <div className="stat-card">
          <div className="stat-icon duration-icon">
            <Moon size={21} />
          </div>

          <p>Rata-rata Durasi Aktual</p>

          <h3>
            {isLoading ? '...' : formatDuration(averageActual)}
          </h3>
          <span>Dari {logs.length} malam tercatat</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon sleep-icon">
            <Target size={21} />
          </div>

          <p>Rata-rata Target</p>

          <h3>
            {isLoading ? '...' : formatDuration(averageTarget)}
          </h3>
          <span>Target istirahat harianmu</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon record-icon">
            <CheckCircle2 size={21} />
          </div>

          <p>Memenuhi Target</p>

          <h3>
            {isLoading ? '...' : `${targetMetCount}/${logs.length}`}
          </h3>
          <span>
            {logs.length > 0
              ? `${targetPercentage}% catatan sesuai target`
              : 'Belum ada catatan'}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-icon wake-icon">
            {averageDifference >= 0
              ? <TrendingUp size={21} />
              : <TrendingDown size={21} />}
          </div>

          <p>Selisih Rata-rata</p>

          <h3>
            {isLoading
              ? '...'
              : logs.length === 0
                ? '-'
                : averageDifference > 0
                  ? `+${formatDuration(averageDifference)}`
                  : averageDifference < 0
                    ? `-${formatDuration(Math.abs(averageDifference))}`
                    : '0 menit'}
          </h3>
          <span>
            {logs.length === 0
              ? 'Belum ada perbandingan'
              : averageDifference > 0
                ? 'Melebihi rata-rata target'
                : averageDifference < 0
                  ? 'Di bawah rata-rata target'
                  : 'Tepat sesuai target'}
          </span>
        </div>
      </section>

      {/* CHART */}
      <section className="dashboard-card progress-chart-card">
        <div className="progress-section-heading">
          <div>
            <h3>Perkembangan Durasi Tidur</h3>
            <p>
              Perbandingan 7 catatan tidur terakhir terhadap target harian.
            </p>
          </div>

          <div className="card-icon">
            <Activity size={20} />
          </div>
        </div>

        {isLoading ? (
          <div className="progress-empty">
            Mengambil data perkembangan tidur...
          </div>
        ) : weeklyLogs.length > 0 ? (
          <div className="progress-chart-container">
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <div className="progress-empty">
            <Activity size={30} />

            <strong>Belum ada data perkembangan</strong>

            <span>
              Tambahkan catatan melalui Sleep Tracker
              untuk melihat grafik tidurmu.
            </span>
          </div>
        )}
      </section>

      {/* INSIGHT GRID */}
      <section className="progress-insight-grid">
        <div className="dashboard-card progress-insight-card">
          <div className="progress-insight-header">
            <div className="progress-insight-icon">
              <Target size={21} />
            </div>

            <div>
              <h3>Pencapaian Target Tidur</h3>
            </div>
          </div>

          <div className="progress-percentage">
            <strong>
              {isLoading ? '...' : `${targetPercentage}%`}
            </strong>

            <span>catatan memenuhi target</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-track-fill"
              style={{
                width: `${isLoading ? 0 : targetPercentage}%`
              }}
            />
          </div>

          <p>
            {logs.length > 0
                ? `${targetMetCount} dari ${logs.length} malam berhasil mencapai atau melampaui durasi target tidurmu.`
                : 'Belum ada data catatan tidur'}
          </p>
        </div>

        <div className="dashboard-card progress-average-card">
          <h3>Rentang Durasi Tidur</h3>

          <div className="average-comparison-row">
            <div>
              <span>Durasi terlama</span>

              <strong>
                {isLoading
                  ? '...'
                  : longestLog
                    ? formatDuration(longestLog.actualDuration)
                    : '-'}
              </strong>

              <small>
                {longestLog ? formatShortDate(longestLog.date) : 'Belum ada data'}
              </small>
            </div>

            <div>
              <span>Durasi terpendek</span>

              <strong>
                {isLoading
                  ? '...'
                  : shortestLog
                    ? formatDuration(shortestLog.actualDuration)
                    : '-'}
              </strong>

              <small>
                {shortestLog ? formatShortDate(shortestLog.date) : 'Belum ada data'}
              </small>
            </div>
          </div>

          {!isLoading && longestLog && shortestLog && (
            <div className="average-difference">
              <Info size={16} />
              <span>
                Selisih durasi terlama dan terpendekmu adalah{' '}
                <strong>{formatDuration(durationSpread)}</strong>. Pola tidur
                yang stabil membantu tubuh lebih bugar saat bangun.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* HISTORY TABLE */}
      <section className="dashboard-card progress-history-card">
        <div className="progress-section-heading">
          <div>
            <h3>Riwayat Perkembangan Tidur</h3>
          </div>

          <div className="card-icon">
            <CalendarDays size={20} />
          </div>
        </div>

        <div className="recent-table-wrapper">
          <table className="dashboard-table progress-table">
            <thead>
              <tr>
                <th>Tanggal Tidur</th>
                <th>Target Durasi</th>
                <th>Durasi Aktual</th>
                <th>Selisih</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="progress-table-empty">
                    Mengambil riwayat tidur...
                  </td>
                </tr>
              ) : sortedLogs.length > 0 ? (
                [...sortedLogs].reverse().map((log) => {
                  const actual = calculateDuration(
                    log.sleepTime,
                    log.wakeTime
                  );

                  const target = calculateDuration(
                    log.targetSleep,
                    log.targetWake
                  );

                  const difference = actual - target;
                  const meetsTarget = difference >= 0;

                  return (
                    <tr key={log.id}>
                      <td>
                        <div className="progress-date">
                          <CalendarDays size={15} />
                          {formatDate(log.date)}
                        </div>
                      </td>

                      <td>{formatDuration(target)}</td>

                      <td>
                        <strong className="progress-actual">
                          {formatDuration(actual)}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={
                            difference >= 0
                              ? 'progress-positive'
                              : 'progress-negative'
                          }
                        >
                          {difference > 0
                            ? `+${formatDuration(difference)}`
                            : difference < 0
                              ? `-${formatDuration(Math.abs(difference))}`
                              : '0 menit'}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            `progress-status ${
                              meetsTarget ? 'success' : 'warning'
                            }`
                          }
                        >
                          {meetsTarget
                            ? 'Mencapai Target'
                            : 'Di Bawah Target'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="progress-table-empty">
                    <CalendarDays size={28} />
                    <strong>Belum ada riwayat tidur</strong>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="tracker-table-footer">
          Menampilkan {isLoading ? '...' : sortedLogs.length} catatan tidur.
        </div>
      </section>
    </DashboardLayout>
  );
}

export default SleepProgress;