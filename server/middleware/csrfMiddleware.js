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

  // Memeriksa Origin apabila browser mengirimkannya.
  const origin = req.get('Origin');

  const allowedOrigin =
    process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

  if (
    origin === 'null' ||
    (origin && origin !== allowedOrigin)
  ) {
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