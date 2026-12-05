import axios from 'axios';

export const resolveApiBaseUrl = () => {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getAuthErrorMessage = (err, fallbackMessage) => {
  const status = err.response?.status;
  const serverMessage = err.response?.data?.message;

  if (serverMessage) return serverMessage;

  if (status === 405 || (status === 404 && !import.meta.env.VITE_API_URL)) {
    return 'Backend API unreachable (HTTP ' + status + '). The frontend is sending requests to the static host instead of the Express server. Set VITE_API_URL to your deployed backend URL (ending in /api) and redeploy.';
  }

  if (err.code === 'ERR_NETWORK' || !err.response) {
    return 'Cannot connect to the BugTracker backend server. Please verify the API server is running and VITE_API_URL is configured.';
  }

  return err.message || fallbackMessage;
};

// Request interceptor to attach JWT auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('bugtrack_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle session expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if invalid or expired
      if (localStorage.getItem('bugtrack_token')) {
        localStorage.removeItem('bugtrack_token');
        localStorage.removeItem('bugtrack_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
