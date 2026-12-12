import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import {
  Eye,
  EyeOff,
  LockKeyhole,
  MoonStar,
  UserRound
} from 'lucide-react';

import { useAuth } from '../context/AuthContext.jsx';

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');
    setIsSubmitting(true);

    try {
      const data = await login({
        username,
        password
      });

      // Mengarahkan pengguna sesuai role database.
      if (data.user.role === 'admin') {
        navigate('/dashboard/admin', { replace: true });
      } else {
        navigate('/dashboard/respondent', { replace: true });
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <main className="auth-panel">
        <div className="auth-content">
          <div className="auth-brand-inline" aria-label="RitmeKos">
            <span className="auth-brand-mark">
              <MoonStar size={22} strokeWidth={2.1} />
            </span>
            <span className="auth-brand-name">RitmeKos</span>
          </div>

          <div className="auth-heading">
            <p className="form-eyebrow">AKUN RITMEKOS</p>
            <h2>Selamat datang kembali</h2>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username</label>

              <div className="input-wrapper">
                <UserRound size={19} />

                <input
                  id="username"
                  type="text"
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan password'
                      : 'Lihat password'
                  }
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            {message && (
              <div className="form-message error" role="alert">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sedang masuk...' : 'Masuk'}
              {!isSubmitting && <span>→</span>}
            </button>
          </form>

          <p className="auth-switch">
            Belum memiliki akun?
            <Link to="/register"> Daftar sekarang</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default Login;