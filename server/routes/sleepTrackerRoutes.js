import { Router } from 'express';

import {
  getMySleepLogs,
  createSleepLog,
  updateSleepLog,
  deleteSleepLog
} from '../controllers/sleepTrackerController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import {
  requireCsrf
} from '../middleware/csrfMiddleware.js';

const router = Router();

// Semua endpoint hanya dapat diakses responden
// yang sudah login.
router.use(requireAuth, requireRole('responden'));

// READ: Mengambil seluruh catatan milik pengguna.
router.get('/me', getMySleepLogs);

// CREATE: Membuat catatan baru.
router.post('/', requireCsrf, createSleepLog);

// UPDATE: Mengubah catatan berdasarkan ID.
router.put('/:id', requireCsrf, updateSleepLog);

// DELETE: Menghapus catatan berdasarkan ID.
router.delete('/:id', requireCsrf, deleteSleepLog);

export default router;