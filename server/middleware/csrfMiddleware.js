import { timingSafeEqual } from 'node:crypto';

export function requireCsrf(req, res, next) {
  const expectedToken = req.session?.csrfToken;
  const submittedToken = req.get('X-CSRF-Token');

  // Token harus tersedia di session dan request.
  if (
    typeof expectedToken !== 'string' ||
    typeof submittedToken !== 'string'
  ) {
    return res.status(403).json({
      success: false,
      message: 'Token keamanan tidak tersedia atau tidak valid.'
    });
  }

  // Karena frontend dan API disajikan dari origin yang sama di Railway,
  // origin request otomatis menjadi origin yang diizinkan. FRONTEND_ORIGIN
  // tetap dapat dipakai sebagai allowlist tambahan (pisahkan dengan koma).
  const origin = req.get('Origin');
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  const configuredOrigins = String(process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const allowedOrigins = new Set([requestOrigin, ...configuredOrigins]);

  if (origin === 'null' || (origin && !allowedOrigins.has(origin))) {
    return res.status(403).json({
      success: false,
      message: 'Sumber permintaan tidak diizinkan.'
    });
  }

  // Membandingkan token secara aman.
  const expectedBuffer = Buffer.from(expectedToken);
  const submittedBuffer = Buffer.from(submittedToken);

  if (
    expectedBuffer.length !== submittedBuffer.length ||
    !timingSafeEqual(expectedBuffer, submittedBuffer)
  ) {
    return res.status(403).json({
      success: false,
      message: 'Token keamanan tidak valid.'
    });
  }

  next();
}
