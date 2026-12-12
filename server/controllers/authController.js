import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

import db from '../config/database.js';

// Mengambil informasi pengguna yang aman untuk dikirim ke frontend.
function publicUser(user) {
  return {
    id_user: user.id_user,
    username: user.username,
    email: user.email ?? null,
    role: user.role
  };
}

// Membuat ulang session setelah login berhasil.
function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

// Menyimpan session sebelum mengirim response.
function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

// REGISTER RESPONDEN
export async function register(req, res, next) {
  try {
    const username =
      typeof req.body.username === 'string'
        ? req.body.username.trim()
        : '';

    const email =
      typeof req.body.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';

    const password =
      typeof req.body.password === 'string'
        ? req.body.password
        : '';

    // Validasi username.
    if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(username)) {
      return res.status(400).json({
        success: false,
        message: 'Username harus terdiri dari 3–50 karakter dan hanya boleh menggunakan huruf, angka, titik, garis bawah, atau tanda hubung.'
      });
    }

    // Validasi email. Format dasar diperiksa di backend;
    // input type="email" di frontend hanya menjadi bantuan tambahan.
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Alamat email tidak valid.'
      });
    }

    // Validasi password.
    const passwordBytes = Buffer.byteLength(password, 'utf8');

    if (passwordBytes < 8 || passwordBytes > 72) {
      return res.status(400).json({
        success: false,
        message: 'Password harus memiliki minimal 8 karakter dan maksimal 72 byte.'
      });
    }

    // Memeriksa apakah username atau email sudah digunakan.
    const [existingUsers] = await db.execute(
      `SELECT username, email
       FROM users
       WHERE username = ? OR email = ?
       LIMIT 1`,
      [username, email]
    );

    if (existingUsers.some((user) => user.username === username)) {
      return res.status(409).json({
        success: false,
        message: 'Username sudah digunakan.'
      });
    }

    if (existingUsers.some((user) => user.email?.toLowerCase() === email)) {
      return res.status(409).json({
        success: false,
        message: 'Alamat email sudah terdaftar.'
      });
    }

    // Hash password sebelum disimpan.
    const passwordHash = await bcrypt.hash(password, 12);

    // Role selalu ditetapkan sebagai responden.
    // Pengguna tidak dapat menentukan role melalui request.
    const [result] = await db.execute(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES (?, ?, ?, 'responden')`,
      [username, email, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil. Silakan login.',
      user: {
        id_user: result.insertId,
        username,
        email,
        role: 'responden'
      }
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah digunakan.'
      });
    }

    next(error);
  }
}

// LOGIN
export async function login(req, res, next) {
  try {
    const username =
      typeof req.body.username === 'string'
        ? req.body.username.trim()
        : '';

    const password =
      typeof req.body.password === 'string'
        ? req.body.password
        : '';

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username dan password wajib diisi.'
      });
    }

    // Mencari akun berdasarkan username.
    const [users] = await db.execute(
      `SELECT id_user, username, email, password_hash, role
       FROM users
       WHERE username = ?
       LIMIT 1`,
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }

    const user = users[0];

    // Memverifikasi password dengan hash di database.
    // Hash PHP lama menggunakan prefix $2y$.
    // bcryptjs menggunakan format $2b$, sehingga prefix
    // disesuaikan hanya untuk proses verifikasi.
    const compatibleHash = user.password_hash.startsWith('$2y$')
        ? user.password_hash.replace(/^\$2y\$/, '$2b$') : user.password_hash;

    const passwordValid = await bcrypt.compare(password, compatibleHash);

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.'
      });
    }

    // Memastikan role hanya berasal dari database.
    if (!['admin', 'responden'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Role akun tidak valid.'
      });
    }

    // Mengganti session ID untuk mencegah session fixation.
    await regenerateSession(req);

    req.session.user = publicUser(user);

    // Token CSRF baru untuk session yang sudah diperbarui.
    req.session.csrfToken = randomBytes(32).toString('hex');

    await saveSession(req);

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      user: req.session.user,
      csrfToken: req.session.csrfToken
    });

  } catch (error) {
    next(error);
  }
}

// MENDAPATKAN INFORMASI PENGGUNA YANG SEDANG LOGIN
export function getCurrentUser(req, res) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      success: false,
      authenticated: false,
      message: 'Belum login.'
    });
  }

  return res.status(200).json({
    success: true,
    authenticated: true,
    user: req.session.user,
    csrfToken: req.session.csrfToken
  });
}

// LOGOUT
export function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('ritmekos.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });

    return res.status(200).json({
      success: true,
      message: 'Logout berhasil.'
    });
  });
}
