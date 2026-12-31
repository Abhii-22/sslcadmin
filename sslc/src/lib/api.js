// All calls to the backend go through this file
const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const KEY = 'sslc-admin';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

let current = read();
const listeners = new Set();

export const session = {
  get user() {
    return current.user ?? null;
  },
  set(next) {
    current = next;
    localStorage.setItem(KEY, JSON.stringify(next));
  },
  clear() {
    current = {};
    localStorage.removeItem(KEY);
    listeners.forEach((run) => run());
  },
};

export function onLogout(run) {
  listeners.add(run);
  return () => listeners.delete(run);
}

export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.status = status;
    this.errors = data.errors || {}; // message for each field
    this.existingId = data.existingId;
  }
}

async function request(method, path, { body, form, file } = {}) {
  const token = current.token;
  let res;
  try {
    res = await fetch(`${API}/api${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: form ?? (body && JSON.stringify(body)),
    });
  } catch {
    throw new ApiError('Cannot reach the backend. Check that it is running.', 0);
  }
  if (res.ok && file) return res.blob();
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (res.ok) return data;
  if (res.status === 401 && token && token === current.token) session.clear();
  throw new ApiError(data.message || 'Something went wrong. Please try again.', res.status, data);
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  remove: (path) => request('DELETE', path),
  upload: (path, form, method = 'POST') => request(method, path, { form }),
  file: (path) => request('GET', path, { file: true }),
};

// PDFs and images are saved as /uploads/...
export const fileUrl = (path) => API + path;

// { subject: 'science', page: 2, q: '' } becomes "?subject=science&page=2"
export function query(values) {
  const list = Object.entries(values).filter(([, v]) => v !== '' && v !== null && v !== undefined);
  return list.length ? `?${new URLSearchParams(list)}` : '';
}
