import { useEffect, useState } from 'react';

import {
  Moon,
  Sun,
  Clock3,
  Save,
  CalendarClock,
  CheckCircle2,
  Info,
  BellRing
} from 'lucide-react';

import DashboardLayout from '../components/DashboardLayout.jsx';
import { apiRequest } from '../lib/api.js';

const DEFAULT_SCHEDULE = {
  targetSleep: '22:00',
  targetWake: '06:00'
};

// Memberi tahu pengelola reminder bahwa jadwal berubah.
function notifyScheduleUpdated() {
  window.dispatchEvent(
    new Event('ritmekos:schedule-updated')
  );
}

// Menghitung durasi target tidur.
function calculateDuration(sleepTime, wakeTime) {
  if (!sleepTime || !wakeTime || sleepTime === wakeTime) {
    return null;
  }

  const [sleepHour, sleepMinute] = sleepTime.split(':').map(Number);
  const [wakeHour, wakeMinute] = wakeTime.split(':').map(Number);

  const sleepMinutes = sleepHour * 60 + sleepMinute;
  let wakeMinutes = wakeHour * 60 + wakeMinute;

  if (wakeMinutes < sleepMinutes) {
    wakeMinutes += 24 * 60;
  }

  const duration = wakeMinutes - sleepMinutes;

  return {
    hours: Math.floor(duration / 60),
    minutes: duration % 60,
    totalMinutes: duration,
    formatted: `${Math.floor(duration / 60)} jam ${duration % 60} menit`
  };
}

// Memberikan status evaluasi kesehatan durasi tidur.
function getDurationStatus(duration) {
  if (!duration) {
    return {
      tone: 'warning',
      badge: 'Tidak valid',
      hint: 'Waktu tidur dan waktu bangun tidak boleh sama.'
    };
  }

  if (duration.totalMinutes < 360) {
    return {
      tone: 'warning',
      badge: 'Terlalu singkat',
      hint: 'Kurang dari 6 jam. Pertimbangkan memajukan jam tidurmu.'
    };
  }

  if (duration.totalMinutes < 420) {
    return {
      tone: 'fair',
      badge: 'Cukup singkat',
      hint: 'Mendekati ideal. Tambah 30–60 menit agar lebih segar.'
    };
  }

  if (duration.totalMinutes <= 540) {
    return {
      tone: 'ideal',
      badge: 'Durasi ideal',
      hint: 'Sesuai anjuran istirahat harian dewasa (7–9 jam).'
    };
  }

  return {
    tone: 'fair',
    badge: 'Cukup panjang',
    hint: 'Lebih dari 9 jam. Pastikan jam bangun tetap konsisten.'
  };
}

function SleepSchedule() {
  const [schedule, setSchedule] = useState(null);

  const [sleepTime, setSleepTime] = useState(
    DEFAULT_SCHEDULE.targetSleep
  );

  const [wakeTime, setWakeTime] = useState(
    DEFAULT_SCHEDULE.targetWake
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingReminder, setIsSavingReminder] = useState(false);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // Mengambil jadwal dari database saat halaman dibuka.
  useEffect(() => {
    let mounted = true;

    async function loadSchedule() {
      try {
        const data = await apiRequest('/schedules/me');

        if (!mounted) return;

        setSchedule(data.schedule);

        if (data.schedule) {
          setSleepTime(data.schedule.targetSleep);
          setWakeTime(data.schedule.targetWake);
        }
      } catch (error) {
        if (mounted) {
          setMessage(error.message);
          setMessageType('error');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    loadSchedule();

    return () => {
      mounted = false;
    };
  }, []);

  const duration = calculateDuration(sleepTime, wakeTime);
  const durationStatus = getDurationStatus(duration);

  const savedDuration = schedule
    ? calculateDuration(
        schedule.targetSleep,
        schedule.targetWake
      )
    : null;

  // Menyimpan jadwal ke MySQL melalui Express.
  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');

    if (sleepTime === wakeTime) {
      setMessage('Waktu tidur dan bangun tidak boleh sama.');
      setMessageType('error');
      return;
    }

    if (!duration || duration.totalMinutes <= 0) {
      setMessage('Periksa kembali jadwal tidur yang dimasukkan.');
      setMessageType('error');
      return;
    }

    setIsSaving(true);

    try {
      const data = await apiRequest('/schedules/me', {
        method: 'PUT',
        body: {
          targetSleep: sleepTime,
          targetWake: wakeTime
        },
        csrf: true
      });

      setSchedule(data.schedule);
      setSleepTime(data.schedule.targetSleep);
      setWakeTime(data.schedule.targetWake);

      setMessage(data.message);
      setMessageType('success');

      // Memperbarui jadwal pada pengelola reminder global.
      notifyScheduleUpdated();
    } catch (error) {
      setMessage(error.message);
      setMessageType('error');
    } finally {
      setIsSaving(false);
    }
  }

  // Mengembalikan form ke jadwal yang tersimpan.
  function handleReset() {
    if (schedule) {
      setSleepTime(schedule.targetSleep);
      setWakeTime(schedule.targetWake);
    } else {
      setSleepTime(DEFAULT_SCHEDULE.targetSleep);
      setWakeTime(DEFAULT_SCHEDULE.targetWake);
    }

    setMessage('');
    setMessageType('');
  }

  // Mengaktifkan atau menonaktifkan salah satu pengingat.
  async function handleReminderToggle(type, enabled) {
    if (!schedule) {
      setMessage('Simpan jadwal tidur terlebih dahulu.');
      setMessageType('error');
      return;
    }

    if (enabled) {
      if (!('Notification' in window)) {
        setMessage('Browser ini tidak mendukung notifikasi.');
        setMessageType('error');
        return;
      }

      let permission = Notification.permission;

      if (permission === 'default') {
        try {
          permission = await Notification.requestPermission();
        } catch {
          permission = 'denied';
        }
      }

      if (permission !== 'granted') {
        setMessage(
          'Izin notifikasi belum diberikan. Aktifkan izin notifikasi RitmeKos melalui pengaturan browser.'
        );
        setMessageType('error');
        return;
      }
    }

    const nextSleepReminder =
      type === 'sleep'
        ? enabled
        : Boolean(schedule.sleepReminderEnabled);

    const nextWakeReminder =
      type === 'wake'
        ? enabled
        : Boolean(schedule.wakeReminderEnabled);

    setIsSavingReminder(true);
    setMessage('');

    try {
      const data = await apiRequest('/schedules/me/reminders', {
        method: 'PATCH',
        body: {
          sleepReminderEnabled: nextSleepReminder,
          wakeReminderEnabled: nextWakeReminder
        },
        csrf: true
      });

      setSchedule((current) => ({
        ...current,
        ...data.reminders
      }));

      setMessage(data.message);
      setMessageType('success');

      // Memperbarui pengaturan pada pengelola reminder global.
      notifyScheduleUpdated();
    } catch (error) {
      setMessage(error.message);
      setMessageType('error');
    } finally {
      setIsSavingReminder(false);
    }
  }

  return (
    <DashboardLayout
      role="responden"
      pageTitle="Sleep Schedule"
    >
      <section className="schedule-intro-banner">
        <div>
          <span className="welcome-eyebrow">
            RUTINITAS HARIANMU
          </span>
          <h2>Atur ritme istirahatmu</h2>
        </div>

        <div className="schedule-banner-icon">
          <CalendarClock size={42} strokeWidth={1.4} />
        </div>
      </section>

      <section className="schedule-page-grid">
        <div className="dashboard-card schedule-editor-card">
          <div className="card-heading">
            <div>
              <span className="card-eyebrow">
                KONFIGURASI TIDUR
              </span>

              <h3>Pengaturan Jadwal Tidur</h3>
            </div>

            <div className="card-icon">
              <Clock3 size={20} />
            </div>
          </div>

          {isLoading ? (
            <div className="schedule-loading">
              Mengambil jadwal tidur...
            </div>
          ) : (
            <form
              className="schedule-form"
              onSubmit={handleSubmit}
            >
              <div className="schedule-input-group">
                <div className="schedule-input-row">
                  <div className="schedule-input-heading">
                    <div className="schedule-input-icon bedtime">
                      <Moon size={20} />
                    </div>

                    <div>
                      <label htmlFor="targetSleep">
                        Target Waktu Tidur
                      </label>
                      <span>Waktu mulai bersiap istirahat</span>
                    </div>
                  </div>
                </div>

                <input
                  id="targetSleep"
                  type="time"
                  value={sleepTime}
                  onChange={(event) => {
                    setSleepTime(event.target.value);
                    setMessage('');
                  }}
                  required
                />
              </div>

              <div className="schedule-input-group">
                <div className="schedule-input-heading">
                  <div className="schedule-input-icon wakeup">
                    <Sun size={20} />
                  </div>

                  <div>
                    <label htmlFor="targetWake">
                      Target Waktu Bangun
                    </label>
                    <span>Waktu memulai aktivitas pagi</span>
                  </div>
                </div>

                <input
                  id="targetWake"
                  type="time"
                  value={wakeTime}
                  onChange={(event) => {
                    setWakeTime(event.target.value);
                    setMessage('');
                  }}
                  required
                />
              </div>

              <div
                className={`schedule-duration-preview ${durationStatus.tone}`}
              >
                <div>
                  <div className="schedule-duration-header">
                    <span>Estimasi durasi tidur</span>
                    <em
                      className={`schedule-duration-badge ${durationStatus.tone}`}
                    >
                      {durationStatus.badge}
                    </em>
                  </div>

                  <strong>
                    {duration
                      ? duration.formatted
                      : 'Tidak valid'}
                  </strong>

                  <small>{durationStatus.hint}</small>
                </div>

                <Clock3 size={22} />
              </div>

              {message && (
                <div
                  className={`schedule-message ${messageType}`}
                  role="status"
                >
                  {messageType === 'success'
                    ? <CheckCircle2 size={18} />
                    : <Info size={18} />}

                  <span>{message}</span>
                </div>
              )}

              <div className="schedule-form-actions">
                <button
                  type="button"
                  className="schedule-reset-button"
                  onClick={handleReset}
                  disabled={isSaving || isSavingReminder}
                >
                  Batalkan
                </button>

                <button
                  type="submit"
                  className="schedule-save-button"
                  disabled={isSaving || isSavingReminder}
                >
                  <Save size={17} />
                  {isSaving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="schedule-side-column">
          <div className="schedule-current-card">
            <h3>Jadwal Tidur Aktif</h3>

            {schedule ? (
              <>
                <div className="current-routine-item">
                  <div className="current-routine-icon">
                    <Moon size={20} />
                  </div>

                  <div>
                    <span>Waktu Tidur</span>
                    <strong>{schedule.targetSleep}</strong>
                  </div>
                </div>

                <div className="current-routine-line" />

                <div className="current-routine-item">
                  <div className="current-routine-icon">
                    <Sun size={20} />
                  </div>

                  <div>
                    <span>Waktu Bangun</span>
                    <strong>{schedule.targetWake}</strong>
                  </div>
                </div>

                <div className="current-schedule-duration">
                  <span>Total Target Istirahat</span>

                  <strong>
                    {savedDuration?.formatted ?? '-'}
                  </strong>
                </div>
              </>
            ) : (
              <div className="schedule-not-set">
                <Clock3 size={30} />
                <strong>Belum ada jadwal</strong>
              </div>
            )}
          </div>

          {/* PENGATURAN PENGINGAT HARIAN */}
          <div className="schedule-reminder-card">
            <div className="schedule-reminder-heading">
              <div className="schedule-reminder-heading-icon">
                <BellRing size={20} />
              </div>

              <div>
                <span className="schedule-reminder-eyebrow">
                  NOTIFIKASI HARIAN
                </span>

                <h3>Pengingat Harian</h3>
              </div>
            </div>

            {schedule ? (
              <div className="schedule-reminder-list">
                {/* PENGINGAT TIDUR */}
                <div className="schedule-reminder-item">
                  <div className="schedule-reminder-item-icon bedtime">
                    <Moon size={19} />
                  </div>

                  <div className="schedule-reminder-item-info">
                    <strong>Pengingat Waktu Tidur</strong>

                    <span>
                      Setiap hari pukul {schedule.targetSleep}
                    </span>

                    <small>
                      {schedule.sleepReminderEnabled
                        ? 'Pengingat aktif'
                        : 'Pengingat nonaktif'}
                    </small>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(
                      schedule.sleepReminderEnabled
                    )}
                    aria-label="Aktifkan Pengingat Waktu Tidur"
                    className={`schedule-toggle ${
                      schedule.sleepReminderEnabled ? 'active' : ''
                    }`}
                    disabled={isSavingReminder || isSaving}
                    onClick={() =>
                      handleReminderToggle(
                        'sleep',
                        !schedule.sleepReminderEnabled
                      )
                    }
                  >
                    <span />
                  </button>
                </div>

                <div className="schedule-reminder-divider" />

                {/* PENGINGAT BANGUN */}
                <div className="schedule-reminder-item">
                  <div className="schedule-reminder-item-icon wakeup">
                    <Sun size={19} />
                  </div>

                  <div className="schedule-reminder-item-info">
                    <strong>Pengingat Waktu Bangun</strong>

                    <span>
                      Setiap hari pukul {schedule.targetWake}
                    </span>

                    <small>
                      {schedule.wakeReminderEnabled
                        ? 'Pengingat aktif'
                        : 'Pengingat nonaktif'}
                    </small>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(
                      schedule.wakeReminderEnabled
                    )}
                    aria-label="Aktifkan Pengingat Waktu Bangun"
                    className={`schedule-toggle ${
                      schedule.wakeReminderEnabled ? 'active' : ''
                    }`}
                    disabled={isSavingReminder || isSaving}
                    onClick={() =>
                      handleReminderToggle(
                        'wake',
                        !schedule.wakeReminderEnabled
                      )
                    }
                  >
                    <span />
                  </button>
                </div>
              </div>
            ) : (
              <div className="schedule-reminder-empty">
                <Info size={19} />

                <span>
                  Simpan jadwal tidur terlebih dahulu
                  untuk menggunakan pengingat.
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
}

export default SleepSchedule;