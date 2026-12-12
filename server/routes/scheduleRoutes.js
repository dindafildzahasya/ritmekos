
import { Router } from 'express';

import {
  getMySchedule,
  saveMySchedule,
  updateMyReminders
} from '../controllers/scheduleController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

import {
  requireCsrf
} from '../middleware/csrfMiddleware.js';

const router = Router();

// Mengambil jadwal responden yang sedang login.
router.get(
  '/me',
  requireAuth,
  requireRole('responden'),
  getMySchedule
);

// Membuat atau memperbarui jadwal tidur.
router.put(
  '/me',
  requireAuth,
  requireRole('responden'),
  requireCsrf,
  saveMySchedule
);

// Mengaktifkan atau menonaktifkan kedua pengingat.
router.patch(
  '/me/reminders',
  requireAuth,
  requireRole('responden'),
  requireCsrf,
  updateMyReminders
);

export default router;
