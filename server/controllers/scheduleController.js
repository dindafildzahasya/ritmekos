
import db from '../config/database.js';

// Validasi format waktu HH:MM.
function isValidTime(value) {
  return (
    typeof value === 'string' &&
    /^([01]\d|2[0-3]):([0-5]\d)$/.test(value)
  );
}

// Menyeragamkan format data jadwal dari database.
function formatSchedule(row) {
  return {
    id_schedule: row.id_schedule,
    targetSleep: String(row.target_tidur).slice(0, 5),
    targetWake: String(row.target_bangun).slice(0, 5),
    sleepReminderEnabled:
      Number(row.sleep_reminder_enabled) === 1,
    wakeReminderEnabled:
      Number(row.wake_reminder_enabled) === 1,
    updatedAt: row.updated_at
  };
}

// Mengambil jadwal milik responden yang sedang login.
export async function getMySchedule(req, res, next) {
  try {
    const userId = req.session.user.id_user;

    const [rows] = await db.execute(
      `SELECT
          id_schedule,
          target_tidur,
          target_bangun,
          sleep_reminder_enabled,
          wake_reminder_enabled,
          updated_at
       FROM sleep_schedules
       WHERE id_user = ?
       LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        schedule: null
      });
    }

    const row = rows[0];

    return res.status(200).json({
      success: true,
      schedule: formatSchedule(row)
    });

  } catch (error) {
    next(error);
  }
}

// Membuat atau memperbarui jadwal responden.
export async function saveMySchedule(req, res, next) {
  try {
    const userId = req.session.user.id_user;

    const { targetSleep, targetWake } = req.body;

    // Memastikan kedua waktu memiliki format yang benar.
    if (
      !isValidTime(targetSleep) ||
      !isValidTime(targetWake)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Format waktu tidur dan bangun tidak valid.'
      });
    }

    // Waktu tidur dan bangun tidak boleh sama.
    if (targetSleep === targetWake) {
      return res.status(400).json({
        success: false,
        message: 'Waktu tidur dan bangun tidak boleh sama.'
      });
    }

    // UNIQUE KEY pada id_user memastikan setiap responden
    // hanya mempunyai satu jadwal aktif.
    await db.execute(
      `INSERT INTO sleep_schedules
        (id_user, target_tidur, target_bangun)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
        target_tidur = VALUES(target_tidur),
        target_bangun = VALUES(target_bangun)`,
      [userId, targetSleep, targetWake]
    );

    // Mengambil data terbaru setelah penyimpanan.
    const [rows] = await db.execute(
      `SELECT
          id_schedule,
          target_tidur,
          target_bangun,
          sleep_reminder_enabled,
          wake_reminder_enabled,
          updated_at
       FROM sleep_schedules
       WHERE id_user = ?
       LIMIT 1`,
      [userId]
    );

    const row = rows[0];

    return res.status(200).json({
      success: true,
      message: 'Jadwal tidur berhasil disimpan.',
      schedule: formatSchedule(row)
    });

  } catch (error) {
    next(error);
  }
}

// Mengaktifkan atau menonaktifkan kedua pengingat.
export async function updateMyReminders(req, res, next) {
  try {
    const userId = req.session.user.id_user;

    const {
      sleepReminderEnabled,
      wakeReminderEnabled
    } = req.body;

    // Memastikan kedua status menggunakan boolean.
    if (
      typeof sleepReminderEnabled !== 'boolean' ||
      typeof wakeReminderEnabled !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Status pengingat harus berupa boolean.'
      });
    }

    // Memastikan pengguna sudah memiliki jadwal tidur.
    const [existingRows] = await db.execute(
      `SELECT id_schedule
       FROM sleep_schedules
       WHERE id_user = ?
       LIMIT 1`,
      [userId]
    );

    if (existingRows.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'Simpan jadwal tidur terlebih dahulu.'
      });
    }

    // Memperbarui status pengingat milik pengguna.
    await db.execute(
      `UPDATE sleep_schedules
       SET
          sleep_reminder_enabled = ?,
          wake_reminder_enabled = ?
       WHERE id_user = ?`,
      [
        sleepReminderEnabled ? 1 : 0,
        wakeReminderEnabled ? 1 : 0,
        userId
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Pengaturan pengingat berhasil diperbarui.',
      reminders: {
        sleepReminderEnabled,
        wakeReminderEnabled
      }
    });

  } catch (error) {
    next(error);
  }
}