import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ic_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('ic_token')) {
      // Keep public browsing intact; clear expired token if /me failed
      if (err.config?.url?.includes('/auth/me')) {
        localStorage.removeItem('ic_token');
      }
    }
    return Promise.reject(err);
  }
);

export default api;
