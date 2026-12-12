import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import {
  Moon,
  Sun,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  CalendarDays,
  CheckCircle2,
  Info,
  BedDouble
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

// Mengambil tanggal lokal dalam format YYYY-MM-DD.
function getLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Menghitung durasi tidur dalam menit.
function calculateDuration(startTime, endTime) {
  if (!startTime || !endTime || startTime === endTime) {
    return null;
  }

  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const start = startHour * 60 + startMinute;
  let end = endHour * 60 + endMinute;

  if (end < start) {
    end += 24 * 60;
  }

  return end - start;
}

// Mengubah durasi menjadi format jam dan menit.
function formatDuration(totalMinutes) {
  if (totalMinutes === null || totalMinutes === undefined) {
    return '-';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}j ${minutes}m`;
}

// Memformat tanggal untuk tabel.
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

// Mengecek apakah catatan memenuhi target durasi tidur.
function isTargetMet(log) {
  const actual = calculateDuration(log.sleepTime, log.wakeTime);
  const target = calculateDuration(log.targetSleep, log.targetWake);

  if (actual === null || target === null) return false;
  return actual >= target;
}

function SleepTracker() {
  const today = getLocalDate();

  const [logs, setLogs] = useState([]);
  const [schedule, setSchedule] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    date: today,
    sleepTime: '22:00',
    wakeTime: '06:00'
  });

  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('');

  const [formMessage, setFormMessage] = useState('');

  // Mengambil data catatan dan jadwal aktif dari backend.
  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setIsLoading(true);
      setNotice('');

      try {
        const [logsData, scheduleData] = await Promise.all([
          apiRequest('/sleep-logs/me'),
          apiRequest('/schedules/me')
        ]);

        if (!mounted) return;

        setLogs(logsData.logs);
        setSchedule(scheduleData.schedule);
      } catch (error) {
        if (mounted) {
          setNotice(error.message);
          setNoticeType('error');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  // Mengurutkan catatan dari tanggal terbaru.
  const sortedLogs = [...logs].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  // Menghitung jumlah seluruh durasi tidur.
  const totalMinutes = logs.reduce((total, log) => {
    return total + (calculateDuration(log.sleepTime, log.wakeTime) || 0);
  }, 0);

  const averageMinutes = logs.length > 0
    ? Math.round(totalMinutes / logs.length)
    : 0;

  // Menghitung catatan yang memenuhi dan kurang dari target.
  const targetMetCount = logs.filter(isTargetMet).length;
  const targetShortCount = logs.length - targetMetCount;
  const targetPercentage = logs.length > 0
    ? Math.round((targetMetCount / logs.length) * 100)
    : 0;

  // Menyaring catatan berdasarkan tab filter aktif.
  const filteredLogs = sortedLogs.filter((log) => {
    if (statusFilter === 'met') return isTargetMet(log);
    if (statusFilter === 'short') return !isTargetMet(log);
    return true;
  });

  // Menghitung durasi & perbandingan target yang sedang ditampilkan dalam form.
  const activeTargetLog = editingId !== null
    ? logs.find((log) => log.id === editingId)
    : schedule;

  const previewDuration = calculateDuration(
    formData.sleepTime,
    formData.wakeTime
  );

  const previewTargetDuration = activeTargetLog
    ? calculateDuration(
        activeTargetLog.targetSleep,
        activeTargetLog.targetWake
      )
    : null;

  const isPreviewMet =
    previewDuration !== null &&
    previewTargetDuration !== null &&
    previewDuration >= previewTargetDuration;

  function updateForm(field, value) {
    setFormData((previous) => ({
      ...previous,
      [field]: value
    }));

    setFormMessage('');
  }

  // Membuka form tambah catatan.
  function handleAdd() {
    setNotice('');
    setFormMessage('');

    if (!schedule) {
      setNotice(
        'Kamu harus mengatur Jadwal Tidur terlebih dahulu sebelum menambahkan catatan.'
      );

      setNoticeType('error');
      return;
    }

    setEditingId(null);

    setFormData({
      date: getLocalDate(),
      sleepTime: schedule.targetSleep || '22:00',
      wakeTime: schedule.targetWake || '06:00'
    });

    setShowForm(true);
  }

  // Membuka form edit.
  function handleEdit(log) {
    setNotice('');
    setFormMessage('');

    setEditingId(log.id);

    setFormData({
      date: log.date,
      sleepTime: log.sleepTime,
      wakeTime: log.wakeTime
    });

    setShowForm(true);
  }

  // Menutup form tanpa menyimpan perubahan.
  function handleCancel() {
    setShowForm(false);
    setEditingId(null);

    setFormData({
      date: getLocalDate(),
      sleepTime: schedule?.targetSleep || '22:00',
      wakeTime: schedule?.targetWake || '06:00'
    });

    setFormMessage('');
  }

  // CREATE dan UPDATE.
  async function handleSubmit(event) {
    event.preventDefault();

    setFormMessage('');
    setNotice('');

    const { date, sleepTime, wakeTime } = formData;

    if (sleepTime === wakeTime) {
      setFormMessage('Waktu tidur dan bangun tidak boleh sama.');
      return;
    }

    if (!date || date > today) {
      setFormMessage('Tanggal tidur tidak boleh melebihi hari ini.');
      return;
    }

    // Mencegah tanggal yang sama pada pengguna yang sama.
    const duplicateDate = logs.some((log) => {
      return log.date === date && log.id !== editingId;
    });

    if (duplicateDate) {
      setFormMessage(
        'Catatan untuk tanggal tersebut sudah tersedia.'
      );

      return;
    }

    setIsSaving(true);

    try {
      let data;

      if (editingId !== null) {
        // UPDATE catatan yang sudah ada.
        data = await apiRequest(`/sleep-logs/${editingId}`, {
          method: 'PUT',
          body: {
            date,
            sleepTime,
            wakeTime
          },
          csrf: true
        });

        setLogs((previous) =>
          previous.map((log) =>
            log.id === editingId ? data.log : log
          )
        );
      } else {
        // CREATE catatan baru.
        data = await apiRequest('/sleep-logs', {
          method: 'POST',
          body: {
            date,
            sleepTime,
            wakeTime
          },
          csrf: true
        });

        setLogs((previous) => [
          data.log,
          ...previous
        ]);
      }

      setNotice(data.message);
      setNoticeType('success');

      setShowForm(false);
      setEditingId(null);

      setFormData({
        date: getLocalDate(),
        sleepTime: schedule?.targetSleep || '22:00',
        wakeTime: schedule?.targetWake || '06:00'
      });
    } catch (error) {
      setFormMessage(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  // DELETE catatan.
  async function handleDelete(logId) {
    const confirmed = window.confirm(
      'Apakah kamu yakin ingin menghapus catatan tidur ini?'
    );

    if (!confirmed) return;

    setDeletingId(logId);
    setNotice('');

    try {
      const data = await apiRequest(`/sleep-logs/${logId}`, {
        method: 'DELETE',
        csrf: true
      });

      setLogs((previous) =>
        previous.filter((log) => log.id !== logId)
      );

      setNotice(data.message);
      setNoticeType('success');

      if (editingId === logId) {
        handleCancel();
      }
    } catch (error) {
      setNotice(error.message);
      setNoticeType('error');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <DashboardLayout
      role="responden"
      pageTitle="Sleep Tracker"
    >
      {/* INTRODUCTION */}
      <section className="tracker-intro-banner">
        <div>
          <span className="welcome-eyebrow">
            CATATAN TIDURMU
          </span>
          <h2>Kenali pola tidurmu</h2>
        </div>

        <div className="tracker-banner-icon">
          <BedDouble size={44} strokeWidth={1.4} />
        </div>
      </section>

      {/* NOTIFICATION */}
      {notice && (
        <div
          className={`tracker-notice ${noticeType}`}
          role="status"
        >
          {noticeType === 'success'
            ? <CheckCircle2 size={18} />
            : <Info size={18} />}

          <span>{notice}</span>
        </div>
      )}

      {/* SUMMARY */}
      <section className="stats-grid tracker-stats">
        <div className="stat-card">
          <div className="stat-icon record-icon">
            <ClipboardList size={21} />
          </div>

          <p>Total Catatan</p>
          <h3>{isLoading ? '...' : logs.length}</h3>
          <span>Seluruh riwayat tidur tercatat</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon sleep-icon">
            <Moon size={21} />
          </div>

          <p>Rata-rata Tidur</p>
          <h3>
            {isLoading ? '...' : formatDuration(averageMinutes)}
          </h3>
          <span>Durasi istirahat per malam</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon wake-icon">
            <Sun size={21} />
          </div>

          <p>Sesuai Target</p>
          <h3>
            {isLoading
              ? '...'
              : logs.length > 0
                ? `${targetMetCount} / ${logs.length}`
                : '0'}
          </h3>
          <span>
            {isLoading
              ? 'Menghitung capaian...'
              : logs.length > 0
                ? `${targetPercentage}% mencapai target tidur`
                : 'Belum ada catatan tersedia'}
          </span>
        </div>
      </section>

      {/* RECORD TABLE */}
      <section className="dashboard-card tracker-record-card">
        <div className="tracker-record-heading">
          <div>
            <h3>Riwayat Catatan Tidur</h3>
          </div>

          <div className="tracker-heading-controls">
            {!isLoading && logs.length > 0 && (
              <div
                className="tracker-filter-tabs"
                role="tablist"
                aria-label="Filter status catatan tidur"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === 'all'}
                  className={`tracker-filter-chip ${
                    statusFilter === 'all' ? 'active' : ''
                  }`}
                  onClick={() => setStatusFilter('all')}
                >
                  Semua ({logs.length})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === 'met'}
                  className={`tracker-filter-chip ${
                    statusFilter === 'met' ? 'active' : ''
                  }`}
                  onClick={() => setStatusFilter('met')}
                >
                  Sesuai Target ({targetMetCount})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === 'short'}
                  className={`tracker-filter-chip ${
                    statusFilter === 'short' ? 'active' : ''
                  }`}
                  onClick={() => setStatusFilter('short')}
                >
                  Kurang Tidur ({targetShortCount})
                </button>
              </div>
            )}

            <button
              type="button"
              className="tracker-add-button"
              onClick={handleAdd}
              disabled={isLoading || !schedule}
              title={
                !schedule
                  ? 'Atur jadwal tidur terlebih dahulu'
                  : 'Tambah catatan tidur'
              }
            >
              <Plus size={17} />
              Tambah Catatan
            </button>
          </div>
        </div>

        {/* INFO JADWAL */}
        {!isLoading && !schedule && (
          <div className="tracker-no-schedule">
            <Info size={18} />

            <div>
              <strong>Jadwal tidur belum tersedia.</strong>

              <span>
                Atur target tidur dan bangun terlebih dahulu
                sebelum membuat catatan.
              </span>
            </div>

            <Link to="/schedule">
              Atur Jadwal
            </Link>
          </div>
        )}

        <div className="tracker-table-wrapper">
          <table className="dashboard-table tracker-table">
            <thead>
              <tr>
                <th>Tanggal Tidur</th>
                <th>Target Tidur</th>
                <th>Aktual Tidur</th>
                <th>Aktual Bangun</th>
                <th>Durasi</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="tracker-empty">
                    Mengambil data catatan tidur...
                  </td>
                </tr>
              ) : filteredLogs.length > 0 ? (
                filteredLogs.map((log) => {
                  const duration = calculateDuration(
                    log.sleepTime,
                    log.wakeTime
                  );
                  const met = isTargetMet(log);

                  return (
                    <tr key={log.id}>
                      <td>
                        <div className="tracker-date-cell">
                          <CalendarDays size={16} />
                          <span>{formatDate(log.date)}</span>
                        </div>
                      </td>

                      <td>
                        <span className="tracker-target">
                          {log.targetSleep} – {log.targetWake}
                        </span>
                      </td>

                      <td>
                        <span className="tracker-time">
                          <Moon size={14} />
                          {log.sleepTime}
                        </span>
                      </td>

                      <td>
                        <span className="tracker-time">
                          <Sun size={14} />
                          {log.wakeTime}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`duration-badge ${
                            met ? 'met' : 'short'
                          }`}
                          title={
                            met
                              ? 'Memenuhi target durasi tidur'
                              : 'Durasi tidur kurang dari target'
                          }
                        >
                          {formatDuration(duration)}
                          <em>{met ? ' · Sesuai' : ' · Kurang'}</em>
                        </span>
                      </td>

                      <td>
                        <div className="tracker-actions">
                          <button
                            type="button"
                            className="tracker-edit-button"
                            title="Edit catatan"
                            aria-label="Edit catatan"
                            onClick={() => handleEdit(log)}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            className="tracker-delete-button"
                            title="Hapus catatan"
                            aria-label="Hapus catatan"
                            onClick={() => handleDelete(log.id)}
                            disabled={deletingId === log.id}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : logs.length > 0 ? (
                <tr>
                  <td colSpan="6" className="tracker-empty">
                    <ClipboardList size={28} />

                    <strong>Tidak ada catatan pada filter ini</strong>

                    <span>
                      Pilih tab Semua untuk melihat seluruh riwayat tidurmu.
                    </span>
                  </td>
                </tr>
              ) : (
                <tr>
                  <td colSpan="6" className="tracker-empty">
                    <ClipboardList size={28} />
                    <strong>Belum ada catatan tidur</strong>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="tracker-table-footer">
          <span>
            Menampilkan {isLoading ? '...' : filteredLogs.length} dari{' '}
            {isLoading ? '...' : logs.length} catatan tidur
          </span>
        </div>
      </section>

      {/* FORM MODAL */}
      {showForm && (
        <div className="tracker-form-overlay">
          <section
            className="tracker-form-card"
            aria-labelledby="tracker-form-title"
          >
            <div className="tracker-form-heading">
              <div>
                <span className="card-eyebrow">
                  CATATAN TIDUR
                </span>

                <h3 id="tracker-form-title">
                  {editingId !== null
                    ? 'Edit Catatan Tidur'
                    : 'Tambah Catatan Tidur'}
                </h3>
              </div>

              <button
                type="button"
                className="tracker-close-button"
                onClick={handleCancel}
                aria-label="Tutup form"
                disabled={isSaving}
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="tracker-form"
              onSubmit={handleSubmit}
            >
              <div className="tracker-form-field">
                <label htmlFor="trackerDate">
                  Tanggal Tidur
                </label>

                <input
                  id="trackerDate"
                  type="date"
                  value={formData.date}
                  max={today}
                  onChange={(event) =>
                    updateForm('date', event.target.value)
                  }
                  required
                />
              </div>

              <div className="tracker-form-field">
                <label htmlFor="trackerSleepTime">
                  Waktu Tidur Aktual
                </label>

                <div className="tracker-form-input">
                  <Moon size={18} />

                  <input
                    id="trackerSleepTime"
                    type="time"
                    value={formData.sleepTime}
                    onChange={(event) =>
                      updateForm('sleepTime', event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div className="tracker-form-field">
                <label htmlFor="trackerWakeTime">
                  Waktu Bangun Aktual
                </label>

                <div className="tracker-form-input">
                  <Sun size={18} />

                  <input
                    id="trackerWakeTime"
                    type="time"
                    value={formData.wakeTime}
                    onChange={(event) =>
                      updateForm('wakeTime', event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div className="tracker-target-preview">
                <div>
                  <span>Target jadwal tidur</span>

                  <strong>
                    {activeTargetLog?.targetSleep}
                    {' – '}
                    {activeTargetLog?.targetWake}
                  </strong>
                </div>

                <div>
                  <span>Durasi tidur aktual</span>

                  <strong>
                    {formatDuration(previewDuration)}
                    {previewDuration !== null && (
                      <em
                        className={`tracker-preview-status ${
                          isPreviewMet ? 'met' : 'short'
                        }`}
                      >
                        {isPreviewMet ? 'Sesuai target' : 'Kurang target'}
                      </em>
                    )}
                  </strong>
                </div>
              </div>

              {formMessage && (
                <div
                  className="tracker-form-message error"
                  role="alert"
                >
                  <Info size={17} />
                  <span>{formMessage}</span>
                </div>
              )}

              <div className="tracker-form-actions">
                <button
                  type="button"
                  className="tracker-cancel-button"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="tracker-submit-button"
                  disabled={isSaving}
                >
                  <Save size={16} />

                  {isSaving
                    ? 'Menyimpan...'
                    : editingId !== null
                      ? 'Simpan Perubahan'
                      : 'Simpan Catatan'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}

export default SleepTracker;