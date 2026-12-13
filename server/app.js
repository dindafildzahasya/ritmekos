import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDirectory = path.resolve(currentDirectory, '../dist');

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

const sessionStore = new MySQLStore(
  {
    createDatabaseTable: true,
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: 8 * 60 * 60 * 1000
  },
  db
);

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

// Sajikan hasil build React dari Vite pada origin yang sama dengan API.
app.use(express.static(frontendDistDirectory, { index: false }));

// Fallback untuk client-side routes React Router.
app.use((req, res, next) => {
  if (req.method !== 'GET') {
    return next();
  }

  res.sendFile(path.join(frontendDistDirectory, 'index.html'), (error) => {
    if (error) next(error);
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