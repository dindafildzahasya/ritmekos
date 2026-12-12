
import db from '../config/database.js';

// Menghitung durasi tidur dalam menit.
function calculateDuration(startTime, endTime) {
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const start = startHour * 60 + startMinute;
  let end = endHour * 60 + endMinute;

  if (end < start) {
    end += 24 * 60;
  }

  return end - start;
}

// Mengubah menit menjadi format jam dan menit.
function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}j ${remainingMinutes}m`;
}

// Mengambil daftar semua responden beserta jadwal dan jumlah catatan.
export async function getAllRespondents(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT
          u.id_user AS id,
          u.username,
          DATE_FORMAT(u.created_at, '%Y-%m-%d') AS createdAt,

          TIME_FORMAT(ss.target_tidur, '%H:%i') AS targetSleep,
          TIME_FORMAT(ss.target_bangun, '%H:%i') AS targetWake,

          COUNT(sl.id_log) AS totalLogs

       FROM users u

       LEFT JOIN sleep_schedules ss
          ON u.id_user = ss.id_user

       LEFT JOIN sleep_logs sl
          ON u.id_user = sl.id_user

       WHERE u.role = 'responden'

       GROUP BY
          u.id_user,
          u.username,
          u.created_at,
          ss.target_tidur,
          ss.target_bangun

       ORDER BY
          u.created_at DESC,
          u.id_user DESC`
    );

    const respondents = rows.map((row) => ({
      ...row,
      id: Number(row.id),
      totalLogs: Number(row.totalLogs),
      targetSleep: row.targetSleep || null,
      targetWake: row.targetWake || null
    }));

    const totalRespondents = respondents.length;

    const totalSchedules = respondents.filter(
      (respondent) =>
        respondent.targetSleep && respondent.targetWake
    ).length;

    const totalWithoutSchedule =
      totalRespondents - totalSchedules;

    const schedulePercentage = totalRespondents > 0
      ? Math.round((totalSchedules / totalRespondents) * 100)
      : 0;

    return res.status(200).json({
      success: true,

      summary: {
        totalRespondents,
        totalSchedules,
        totalWithoutSchedule,
        schedulePercentage
      },

      respondents
    });

  } catch (error) {
    next(error);
  }
}

// Mengambil semua catatan tidur dari seluruh responden.
export async function getAllSleepLogs(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT
          sl.id_log AS id,
          u.username,

          DATE_FORMAT(
            sl.tanggal_tidur,
            '%Y-%m-%d'
          ) AS date,

          TIME_FORMAT(
            sl.target_tidur,
            '%H:%i'
          ) AS targetSleep,

          TIME_FORMAT(
            sl.target_bangun,
            '%H:%i'
          ) AS targetWake,

          TIME_FORMAT(
            sl.waktu_tidur,
            '%H:%i'
          ) AS sleepTime,

          TIME_FORMAT(
            sl.waktu_bangun,
            '%H:%i'
          ) AS wakeTime,

          sl.created_at AS createdAt

       FROM sleep_logs sl

       INNER JOIN users u
          ON sl.id_user = u.id_user

       WHERE u.role = 'responden'

       ORDER BY
          sl.tanggal_tidur DESC,
          sl.created_at DESC,
          sl.id_log DESC`
    );

    const logs = rows.map((row) => {
      const actualDuration = calculateDuration(
        row.sleepTime,
        row.wakeTime
      );

      const targetDuration = calculateDuration(
        row.targetSleep,
        row.targetWake
      );

      return {
        ...row,

        id: Number(row.id),

        durationMinutes: actualDuration,
        duration: formatDuration(actualDuration),

        targetDurationMinutes: targetDuration,
        targetDuration: formatDuration(targetDuration),

        meetsTarget: actualDuration >= targetDuration
      };
    });

    const activeRespondents = new Set(
      logs.map((log) => log.username)
    ).size;

    const targetMetCount = logs.filter(
      (log) => log.meetsTarget
    ).length;

    return res.status(200).json({
      success: true,

      summary: {
        totalLogs: logs.length,
        activeRespondents,
        targetMetCount
      },

      logs
    });

  } catch (error) {
    next(error);
  }
}

// Mengambil statistik utama Dashboard Admin.
export async function getAdminSummary(req, res, next) {
  try {
    // Menghitung jumlah responden.
    const [respondentRows] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM users
       WHERE role = 'responden'`
    );

    // Menghitung jumlah responden yang sudah memiliki jadwal.
    const [scheduleRows] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM users u
       INNER JOIN sleep_schedules ss
          ON u.id_user = ss.id_user
       WHERE u.role = 'responden'`
    );

    // Menghitung jumlah semua catatan tidur.
    const [logRows] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM sleep_logs sl
       INNER JOIN users u
          ON sl.id_user = u.id_user
       WHERE u.role = 'responden'`
    );

    // Mengambil lima catatan tidur terbaru.
    const [recentRows] = await db.execute(
      `SELECT
          sl.id_log AS id,
          u.username,

          DATE_FORMAT(
            sl.tanggal_tidur,
            '%Y-%m-%d'
          ) AS date,

          TIME_FORMAT(
            sl.waktu_tidur,
            '%H:%i'
          ) AS sleep,

          TIME_FORMAT(
            sl.waktu_bangun,
            '%H:%i'
          ) AS wake

       FROM sleep_logs sl

       INNER JOIN users u
          ON sl.id_user = u.id_user

       WHERE u.role = 'responden'

       ORDER BY
          sl.tanggal_tidur DESC,
          sl.created_at DESC,
          sl.id_log DESC

       LIMIT 5`
    );

    const totalRespondents = Number(
      respondentRows[0].total
    );

    const totalSchedules = Number(
      scheduleRows[0].total
    );

    const totalLogs = Number(
      logRows[0].total
    );

    const totalWithoutSchedule =
      totalRespondents - totalSchedules;

    const schedulePercentage = totalRespondents > 0
      ? Math.round((totalSchedules / totalRespondents) * 100)
      : 0;

    const recentLogs = recentRows.map((row) => ({
      id: Number(row.id),
      username: row.username,
      date: row.date,
      sleep: row.sleep,
      wake: row.wake,
      duration: formatDuration(
        calculateDuration(row.sleep, row.wake)
      )
    }));

    return res.status(200).json({
      success: true,

      summary: {
        totalRespondents,
        totalSchedules,
        totalLogs,
        totalWithoutSchedule,
        schedulePercentage,
        recentLogs
      }
    });

  } catch (error) {
    next(error);
  }
}