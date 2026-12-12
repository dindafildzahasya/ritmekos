import mysql from 'mysql2/promise';

const isServerless = Boolean(process.env.VERCEL);

// Vercel wajib menggunakan koneksi SSL ke TiDB.
const useSsl =
  isServerless ||
  String(process.env.DB_SSL ?? '').trim().toLowerCase() === 'true';

const db = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),

  database: process.env.DB_NAME || 'ritmekos_db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',

  waitForConnections: true,

  connectionLimit: Number(
    process.env.DB_CONNECTION_LIMIT || (isServerless ? 2 : 10)
  ),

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