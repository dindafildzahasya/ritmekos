
import { useEffect } from 'react';

import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const CHECK_INTERVAL = 15000;

// Membuat identitas tanggal berdasarkan waktu lokal perangkat.
function getLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Membuat waktu pengingat pada tanggal tertentu.
function createScheduledTime(date, time) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time || '')) {
    return null;
  }

  const [hours, minutes] = time.split(':').map(Number);

  const scheduled = new Date(date);
  scheduled.setHours(hours, minutes, 0, 0);

  return scheduled;
}

// Mencari pengingat yang waktunya terlewati di antara dua pemeriksaan.
function findDueReminders(previousTime, currentTime, schedule) {
  if (!schedule) return [];

  const reminders = [
    {
      type: 'sleep',
      enabled: schedule.sleepReminderEnabled,
      time: schedule.targetSleep,
      title: 'Waktunya Beristirahat 🌙',
      body: 'Sudah waktunya tidur. Yuk, mulai bersiap untuk beristirahat.'
    },
    {
      type: 'wake',
      enabled: schedule.wakeReminderEnabled,
      time: schedule.targetWake,
      title: 'Selamat Pagi! ☀️',
      body: 'Sudah waktunya bangun dan memulai aktivitas harianmu.'
    }
  ];

  const dueReminders = [];

  // Memeriksa setiap tanggal di antara dua pemeriksaan.
  const currentDay = new Date(previousTime);
  currentDay.setHours(0, 0, 0, 0);

  const lastDay = new Date(currentTime);
  lastDay.setHours(0, 0, 0, 0);

  while (currentDay <= lastDay) {
    for (const reminder of reminders) {
      if (!reminder.enabled) continue;

      const scheduledTime = createScheduledTime(
        currentDay,
        reminder.time
      );

      if (
        scheduledTime &&
        scheduledTime > previousTime &&
        scheduledTime <= currentTime
      ) {
        dueReminders.push({
          ...reminder,
          scheduledTime
        });
      }
    }

    currentDay.setDate(currentDay.getDate() + 1);
  }

  return dueReminders.sort(
    (a, b) => a.scheduledTime - b.scheduledTime
  );
}

function SleepReminderManager() {
  const { user, loading } = useAuth();

  useEffect(() => {
    const userId = user?.id_user;

    // Reminder hanya berjalan untuk responden yang login.
    if (
      loading ||
      !userId ||
      user.role !== 'responden'
    ) {
      return;
    }

    let mounted = true;
    let schedule = null;

    // Menyimpan waktu pemeriksaan terakhir.
    // Rentang awal satu menit membantu menangkap waktu
    // reminder yang bertepatan dengan proses pemuatan.
    let lastCheck = new Date(Date.now() - 60000);

    const memoryCache = new Set();

    // Menampilkan notifikasi browser.
    function showReminder(reminder) {
      if (
        !('Notification' in window) ||
        Notification.permission !== 'granted'
      ) {
        return;
      }

      const dateKey = getLocalDateKey(
        reminder.scheduledTime
      );

      // Setiap pengguna dan jenis reminder memiliki
      // penanda pengiriman tersendiri.
      const storageKey = [
        'ritmekos-reminder',
        userId,
        reminder.type,
        dateKey
      ].join(':');

      // Mencegah notifikasi yang sama muncul berulang.
      if (memoryCache.has(storageKey)) return;

      try {
        if (localStorage.getItem(storageKey)) {
          memoryCache.add(storageKey);
          return;
        }
      } catch (error) {
        console.warn('Penyimpanan reminder tidak tersedia:', error);
      }

      try {
        const notification = new Notification(
          reminder.title,
          {
            body: reminder.body,
            tag: `ritmekos-${userId}-${reminder.type}-${dateKey}`,
            renotify: false
          }
        );

        // Penanda disimpan setelah notifikasi berhasil dibuat.
        memoryCache.add(storageKey);

        try {
          localStorage.setItem(
            storageKey,
            new Date().toISOString()
          );
        } catch (error) {
          console.warn('Gagal menyimpan penanda reminder:', error);
        }

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

      } catch (error) {
        console.error(
          'Gagal menampilkan notifikasi RitmeKos:',
          error
        );
      }
    }

    // Memeriksa apakah ada jadwal yang waktunya sudah tiba.
    function checkReminders() {
      if (!mounted || !schedule) return;

      const now = new Date();

      const dueReminders = findDueReminders(
        lastCheck,
        now,
        schedule
      );

      for (const reminder of dueReminders) {
        showReminder(reminder);
      }

      lastCheck = now;
    }

    // Mengambil jadwal terbaru dari backend.
    async function loadSchedule() {
      try {
        const data = await apiRequest('/schedules/me');

        if (!mounted) return;

        schedule = data.schedule;

        // Periksa jadwal setelah data berhasil dimuat.
        checkReminders();

      } catch (error) {
        if (mounted) {
          console.error(
            'Gagal mengambil jadwal Sleep Reminder:',
            error.message
          );
        }
      }
    }

    // Memperbarui jadwal ketika pengguna mengubah
    // jadwal atau status reminder melalui halaman.
    function handleScheduleUpdate() {
      loadSchedule();
    }

    // Memeriksa jadwal saat pengguna kembali
    // ke tab RitmeKos.
    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        checkReminders();
      }
    }

    loadSchedule();

    // Pemeriksaan berkala selama aplikasi berjalan.
    const intervalId = window.setInterval(
      checkReminders,
      CHECK_INTERVAL
    );

    window.addEventListener(
      'ritmekos:schedule-updated',
      handleScheduleUpdate
    );

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    window.addEventListener(
      'focus',
      handleVisibilityChange
    );

    return () => {
      mounted = false;

      window.clearInterval(intervalId);

      window.removeEventListener(
        'ritmekos:schedule-updated',
        handleScheduleUpdate
      );

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener(
        'focus',
        handleVisibilityChange
      );
    };
  }, [loading, user?.id_user, user?.role]);

  // Komponen ini tidak menampilkan elemen visual.
  return null;
}

export default SleepReminderManager;