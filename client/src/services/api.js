import axios from 'axios';

export const TOKEN_KEY = 'tc_token';
export const UNAUTHORIZED_EVENT = 'tc:unauthorized';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap { success, data, meta } and surface a friendly error message.
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status;
    // An expired/revoked session on a protected call signs the user out everywhere in the app.
    if (status === 401 && localStorage.getItem(TOKEN_KEY) && !err.config?.url?.startsWith('/auth/login')) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    const message = err.response?.data?.message || (err.request ? 'Cannot reach the server' : err.message);
    return Promise.reject({ message, status, errors: err.response?.data?.errors });
  }
);

export default api;
