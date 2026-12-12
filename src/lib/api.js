let csrfTokenCache = null;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

const IS_CROSS_ORIGIN = Boolean(API_BASE_URL);
const CREDENTIALS_MODE = IS_CROSS_ORIGIN ? 'include' : 'same-origin';

function buildApiUrl(endpoint) {
  const path = endpoint.startsWith('/api')
    ? endpoint
    : `/api${endpoint}`;

  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

async function readResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    data = {
      success: false,
      message: 'Respons server tidak dapat dibaca.'
    };
  }

  if (!response.ok) {
    const error = new Error(
      data.message || 'Terjadi kesalahan pada server.'
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

// Mengambil token CSRF dan memastikan session cookie tersimpan.
export async function getCsrfToken(forceRefresh = false) {
  if (csrfTokenCache && !forceRefresh) {
    return csrfTokenCache;
  }

  const response = await fetch(buildApiUrl('/auth/csrf'), {
    method: 'GET',
    credentials: CREDENTIALS_MODE,
    headers: {
      Accept: 'application/json'
    }
  });

  const data = await readResponse(response);

  if (!data.csrfToken) {
    throw new Error('Token keamanan tidak berhasil diperoleh.');
  }

  csrfTokenCache = data.csrfToken;

  return csrfTokenCache;
}

// Fungsi umum untuk request ke backend.
export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    csrf = false,
    headers = {}
  } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (csrf) {
    requestHeaders['X-CSRF-Token'] = await getCsrfToken();
  }

  const response = await fetch(buildApiUrl(endpoint), {
    method,
    credentials: CREDENTIALS_MODE,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await readResponse(response);

  // Login mengirimkan token CSRF baru setelah session diperbarui.
  if (data.csrfToken) {
    csrfTokenCache = data.csrfToken;
  }

  if (method === 'POST' && endpoint.includes('/logout')) {
    csrfTokenCache = null;
  }

  return data;
}