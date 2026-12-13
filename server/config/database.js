import mysql from 'mysql2/promise';

// Railway MySQL menyediakan MYSQLHOST, MYSQLPORT, MYSQLUSER,
// MYSQLPASSWORD, dan MYSQLDATABASE sebagai reference variables.
// DB_* tetap didukung agar konfigurasi lokal lama tidak terganggu.
const useSsl =
  String(process.env.DB_SSL ?? '').trim().toLowerCase() === 'true';

const db = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'ritmekos_db',
  user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',

  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
  charset: 'utf8mb4',

  ...(useSsl
    ? {
        ssl: {
          minVersion: 'TLSv1.2'
        }
      }
    : {})
});

export default db;
