import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Memeriksa apakah session pengguna masih aktif.
  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const data = await apiRequest('/auth/me');

        if (mounted) {
          setUser(data.user);
        }
      } catch (error) {
        if (mounted) {
          setUser(null);

          if (error.status !== 401) {
            console.error('Session check failed:', error.message);
          }
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  // Login ke backend.
  async function login(credentials) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
      csrf: true
    });

    setUser(data.user);

    return data;
  }

  // Register responden.
  async function register(userData) {
    return await apiRequest('/auth/register', {
      method: 'POST',
      body: userData,
      csrf: true
    });
  }

  // Logout dari backend.
  async function logout() {
    await apiRequest('/auth/logout', {
      method: 'POST',
      csrf: true
    });

    setUser(null);
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth harus digunakan di dalam AuthProvider.'
    );
  }

  return context;
}