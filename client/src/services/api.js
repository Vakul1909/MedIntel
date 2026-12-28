import axios from 'axios';

/** All requests go to the Express backend (never directly to Flask). */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// ---------- endpoint helpers ----------
export const predictionApi = {
  predict: (disease, features) => api.post(`/predictions/${disease}`, { features }).then((r) => r.data.data),
  history: (params) => api.get('/predictions/history', { params }).then((r) => r.data.data),
  get: (id) => api.get(`/predictions/${id}`).then((r) => r.data.data.prediction),
  remove: (id) => api.delete(`/predictions/${id}`).then((r) => r.data),
  removeAll: () => api.delete('/predictions').then((r) => r.data),
  stats: (days = 14) => api.get('/predictions/stats', { params: { days } }).then((r) => r.data.data),
};

export const modelApi = {
  info: () => api.get('/models/info').then((r) => r.data.data),
  metrics: (disease) => api.get(`/models/metrics/${disease}`).then((r) => r.data.data.report),
  health: () => api.get('/health').then((r) => r.data.data),
};
