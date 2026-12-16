import api from './api';

export const authApi = {
  register: (body) => api.post('/auth/register', body),
  login: (body) => api.post('/auth/login', body),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  updateProfile: (body) => api.put('/auth/profile', body),
  changePassword: (body) => api.put('/auth/password', body),
  forgotPassword: (body) => api.post('/auth/forgot-password', body),
  resetPassword: (body) => api.post('/auth/reset-password', body),
};

export const itemsApi = {
  list: (params) => api.get('/items', { params }),
  create: (body) => api.post('/items', body),
  rediscover: () => api.get('/items/rediscover'),
  dismiss: (id) => api.patch(`/items/${id}/dismiss`),
};

export const categoriesApi = { list: () => api.get('/categories') };

export const analyticsApi = {
  overview: () => api.get('/analytics/overview'),
  activity: (days = 7) => api.get('/analytics/activity', { params: { days } }),
};

Object.assign(itemsApi, {
  get: (id) => api.get(`/items/${id}`),
  update: (id, body) => api.put(`/items/${id}`, body),
  archive: (id) => api.patch(`/items/${id}/archive`),
  restore: (id) => api.patch(`/items/${id}/restore`),
  remove: (id, permanent = false) => api.delete(`/items/${id}`, { params: permanent ? { permanent: true } : {} }),
  uploadAttachment: (id, file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post(`/items/${id}/attachments`, form, { timeout: 60000 });
  },
  removeAttachment: (id, attachmentId) => api.delete(`/items/${id}/attachments/${attachmentId}`),
});

Object.assign(categoriesApi, {
  create: (body) => api.post('/categories', body),
  update: (id, body) => api.put(`/categories/${id}`, body),
  remove: (id) => api.delete(`/categories/${id}`),
});

export const tagsApi = {
  list: () => api.get('/tags'),
  rename: (id, name) => api.put(`/tags/${id}`, { name }),
  remove: (id) => api.delete(`/tags/${id}`),
};
