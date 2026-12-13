import express from 'express';
import helmet from 'helmet';
import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';

import db from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import scheduleRoutes from './routes/scheduleRoutes.js';
import sleepTrackerRoutes from './routes/sleepTrackerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const isServerless = Boolean(process.env.VERCEL);

const useSsl =
  isServerless ||
  String(process.env.DB_SSL ?? '').trim().toLowerCase() === 'true';

if (
  !process.env.SESSION_SECRET ||
  process.env.SESSION_SECRET === 'GANTI_DENGAN_SECRET_RANDOM'
) {
  throw new Error('SESSION_SECRET belum dikonfigurasi dengan benar.');
}

if (isProduction) {
  app.set('trust proxy', 1);
}

// Security headers.
app.use(helmet());

// Membaca request JSON.
app.use(express.json({ limit: '10kb' }));

// Membaca form URL encoded.
app.use(express.urlencoded({ extended: false }));

// Membuat MySQL session store.
const MySQLStore = MySQLStoreFactory(session);

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ritmekos_db',

  createDatabaseTable: true,
  clearExpired: !isServerless,
  checkExpirationInterval: 15 * 60 * 1000,
  expiration: 8 * 60 * 60 * 1000,
  connectionLimit: isServerless ? 1 : 5,
  ...(useSsl
    ? {
        ssl: {
          minVersion: 'TLSv1.2',
        }
      }
    : {})
});

// Mengaktifkan session.
app.use(
  session({
    name: 'ritmekos.sid',
    secret: process.env.SESSION_SECRET,

    store: sessionStore,

    resave: false,
    saveUninitialized: false,
    rolling: true,

    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000
    }
  })
);

// Health check backend dan database.
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT DATABASE() AS databaseName'
    );

    res.status(200).json({
      success: true,
      message: 'Backend dan database berhasil terhubung.',
      database: rows[0].databaseName
    });
  } catch (error) {
    console.error('Health check error:', error.message);

    res.status(503).json({
      success: false,
      message: 'Database belum dapat diakses.'
    });
  }
});

// Semua endpoint autentikasi.
app.use('/api/auth', authRoutes);

// Semua endpoint jadwal tidur.
app.use('/api/schedules', scheduleRoutes);

app.use('/api/sleep-logs', sleepTrackerRoutes);

app.use('/api/admin', adminRoutes);

// API yang tidak ditemukan.
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint tidak ditemukan.'
  });
});

// Penanganan error.
app.use((error, req, res, next) => {
  console.error('Server error:', error);

  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan pada server.'
  });
});

export default app;