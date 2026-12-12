import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';

import {
  register,
  login,
  getCurrentUser,
  logout
} from '../controllers/authController.js';

import { requireAuth } from '../middleware/authMiddleware.js';
import { requireCsrf } from '../middleware/csrfMiddleware.js';

const router = Router();
// Maksimal 10 percobaan login dalam 15 menit
// untuk setiap alamat IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: 'draft-8',
  legacyHeaders: false,

  message: {
    success: false,
    message: 'Terlalu banyak percobaan login. Silakan coba kembali setelah 15 menit.'
  }
});

// Menghasilkan token CSRF untuk frontend.
router.get('/csrf', (req, res) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString('hex');
  }

  res.status(200).json({
    success: true,
    csrfToken: req.session.csrfToken
  });
});

// Registrasi responden.
router.post('/register', requireCsrf, register);

// Login Admin dan Responden.
router.post('/login', loginLimiter, requireCsrf, login);

// Memeriksa status login.
router.get('/me', getCurrentUser);

// Logout.
router.post('/logout', requireAuth, requireCsrf, logout);

export default router;