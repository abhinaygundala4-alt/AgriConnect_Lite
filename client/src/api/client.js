import axios from 'axios';

const TOKEN_KEY = 'agriconnect_token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 45000, // Accommodates Render free-tier cold start
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Server is taking longer than expected to wake up. Please retry in a moment.';
  }
  if (!err?.response) {
    return 'Unable to reach the server. Please check your connection or ensure the API is running.';
  }
  if (err.response.status >= 500 && !err.response.data?.message) {
    return 'Backend API is unavailable or still starting up (database connecting). Please retry in a moment.';
  }
  return fallback;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}
