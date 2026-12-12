import { useState } from 'react';

import { Link } from 'react-router';

import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  MoonStar,
  UserRound
} from 'lucide-react';

import { useAuth } from '../context/AuthContext.jsx';

function Register() {
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');
    setMessageType('');

    if (password !== confirmPassword) {
      setMessage('Konfirmasi password tidak cocok.');
      setMessageType('error');
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setMessage('Password tidak boleh lebih dari 72 byte.');
      setMessageType('error');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await register({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password
      });

      setMessage(data.message);
      setMessageType('success');

      setEmail('');
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      setMessage(error.message);
      setMessageType('error');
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
            <p className="form-eyebrow">PENDAFTARAN AKUN</p>
            <h2>Buat akun RitmeKos</h2>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">Username</label>

              <div className="input-wrapper">
                <UserRound size={19} />

                <input
                  id="username"
                  type="text"
                  placeholder="Buat username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  minLength={3}
                  maxLength={50}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">Alamat Email</label>

              <div className="input-wrapper">
                <Mail size={19} aria-hidden="true" />

                <input
                  id="email"
                  type="email"
                  placeholder="nama@gmail.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  maxLength={254}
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
                  placeholder="Buat password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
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

            <div className="form-group">
              <label htmlFor="confirmPassword">
                Konfirmasi Password
              </label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan ulang password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {message && (
              <div
                className={`form-message ${messageType}`}
                role={messageType === 'error' ? 'alert' : 'status'}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sedang mendaftar...' : 'Daftar'}
              {!isSubmitting && <span>→</span>}
            </button>
          </form>

          <p className="auth-switch">
            Sudah memiliki akun?
            <Link to="/login"> Masuk sekarang</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default Register;