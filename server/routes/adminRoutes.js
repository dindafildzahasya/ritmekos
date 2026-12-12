
import { Router } from 'express';

import {
  getAdminSummary,
  getAllRespondents,
  getAllSleepLogs
} from '../controllers/adminMonitoringController.js';

import {
  requireAuth,
  requireRole
} from '../middleware/authMiddleware.js';

const router = Router();

// Semua endpoint Admin harus melewati autentikasi dan role.
router.use(requireAuth, requireRole('admin'));

// Statistik Dashboard Admin.
router.get('/summary', getAdminSummary);

// Daftar seluruh responden.
router.get('/respondents', getAllRespondents);

// Seluruh catatan tidur responden.
router.get('/sleep-logs', getAllSleepLogs);

export default router;
