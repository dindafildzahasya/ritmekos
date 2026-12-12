import db from '../config/database.js';

// Memvalidasi tanggal dengan format YYYY-MM-DD.
function isValidDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// Mengambil tanggal saat ini berdasarkan waktu Jakarta.
function getTodayJakarta() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// Memvalidasi waktu dengan format HH:MM.
function isValidTime(value) {
  return (
    typeof value === 'string' &&
    /^([01]\d|2[0-3]):([0-5]\d)$/.test(value)
  );
}

// Memvalidasi input tanggal dan waktu.
function validateLogInput(date, sleepTime, wakeTime) {
  if (!isValidDate(date)) {
    return 'Format tanggal tidur tidak valid.';
  }

  if (date > getTodayJakarta()) {
    return 'Tanggal tidur tidak boleh melebihi hari ini.';
  }

  if (!isValidTime(sleepTime) || !isValidTime(wakeTime)) {
    return 'Format waktu tidur atau bangun tidak valid.';
  }

  if (sleepTime === wakeTime) {
    return 'Waktu tidur dan bangun tidak boleh sama.';
  }

  return null;
}

// Mengambil satu catatan milik pengguna.
async function findMySleepLog(logId, userId) {
  const [rows] = await db.execute(
    `SELECT
        id_log,
        DATE_FORMAT(tanggal_tidur, '%Y-%m-%d') AS date,
        TIME_FORMAT(target_tidur, '%H:%i') AS targetSleep,
        TIME_FORMAT(target_bangun, '%H:%i') AS targetWake,
        TIME_FORMAT(waktu_tidur, '%H:%i') AS sleepTime,
        TIME_FORMAT(waktu_bangun, '%H:%i') AS wakeTime,
        created_at AS createdAt
     FROM sleep_logs
     WHERE id_log = ? AND id_user = ?
     LIMIT 1`,
    [logId, userId]
  );

  return rows[0] || null;
}

// READ: Mengambil seluruh catatan tidur responden.
export async function getMySleepLogs(req, res, next) {
  try {
    const userId = req.session.user.id_user;

    const [rows] = await db.execute(
      `SELECT
          id_log AS id,
          DATE_FORMAT(tanggal_tidur, '%Y-%m-%d') AS date,
          TIME_FORMAT(target_tidur, '%H:%i') AS targetSleep,
          TIME_FORMAT(target_bangun, '%H:%i') AS targetWake,
          TIME_FORMAT(waktu_tidur, '%H:%i') AS sleepTime,
          TIME_FORMAT(waktu_bangun, '%H:%i') AS wakeTime,
          created_at AS createdAt
       FROM sleep_logs
       WHERE id_user = ?
       ORDER BY tanggal_tidur DESC, id_log DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      logs: rows
    });

  } catch (error) {
    next(error);
  }
}

// CREATE: Menambahkan catatan tidur baru.
export async function createSleepLog(req, res, next) {
  try {
    const userId = req.session.user.id_user;

    const { date, sleepTime, wakeTime } = req.body;

    const validationError = validateLogInput(
      date,
      sleepTime,
      wakeTime
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    // Mengambil jadwal aktif responden.
    // Target tidak dikirim dari frontend agar pengguna
    // tidak dapat memanipulasi snapshot target.
    const [schedules] = await db.execute(
      `SELECT
          TIME_FORMAT(target_tidur, '%H:%i') AS targetSleep,
          TIME_FORMAT(target_bangun, '%H:%i') AS targetWake
       FROM sleep_schedules
       WHERE id_user = ?
       LIMIT 1`,
      [userId]
    );

    if (schedules.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'Kamu harus mengatur Sleep Schedule terlebih dahulu.'
      });
    }

    const schedule = schedules[0];

    // Snapshot target disimpan ketika catatan dibuat.
    const [result] = await db.execute(
      `INSERT INTO sleep_logs (
          id_user,
          tanggal_tidur,
          target_tidur,
          target_bangun,
          waktu_tidur,
          waktu_bangun
       )
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        date,
        schedule.targetSleep,
        schedule.targetWake,
        sleepTime,
        wakeTime
      ]
    );

    const newLog = await findMySleepLog(
      result.insertId,
      userId
    );

    return res.status(201).json({
      success: true,
      message: 'Catatan tidur berhasil ditambahkan.',
      log: {
        ...newLog,
        id: newLog.id_log
      }
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Catatan tidur untuk tanggal tersebut sudah tersedia.'
      });
    }

    next(error);
  }
}

// UPDATE: Mengubah tanggal dan waktu aktual.
export async function updateSleepLog(req, res, next) {
  try {
    const userId = req.session.user.id_user;
    const logId = Number(req.params.id);

    if (!Number.isSafeInteger(logId) || logId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID catatan tidak valid.'
      });
    }

    const { date, sleepTime, wakeTime } = req.body;

    const validationError = validateLogInput(
      date,
      sleepTime,
      wakeTime
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    // Memastikan catatan memang milik responden yang login.
    const existingLog = await findMySleepLog(logId, userId);

    if (!existingLog) {
      return res.status(404).json({
        success: false,
        message: 'Catatan tidur tidak ditemukan.'
      });
    }

    // Snapshot target tidak ikut diperbarui.
    await db.execute(
      `UPDATE sleep_logs
       SET
          tanggal_tidur = ?,
          waktu_tidur = ?,
          waktu_bangun = ?
       WHERE id_log = ? AND id_user = ?`,
      [
        date,
        sleepTime,
        wakeTime,
        logId,
        userId
      ]
    );

    const updatedLog = await findMySleepLog(logId, userId);

    return res.status(200).json({
      success: true,
      message: 'Catatan tidur berhasil diperbarui.',
      log: {
        ...updatedLog,
        id: updatedLog.id_log
      }
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Sudah ada catatan pada tanggal tidur tersebut.'
      });
    }

    next(error);
  }
}

// DELETE: Menghapus catatan milik responden.
export async function deleteSleepLog(req, res, next) {
  try {
    const userId = req.session.user.id_user;
    const logId = Number(req.params.id);

    if (!Number.isSafeInteger(logId) || logId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID catatan tidak valid.'
      });
    }

    const [result] = await db.execute(
      `DELETE FROM sleep_logs
       WHERE id_log = ? AND id_user = ?`,
      [logId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Catatan tidur tidak ditemukan.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Catatan tidur berhasil dihapus.'
    });

  } catch (error) {
    next(error);
  }
}
