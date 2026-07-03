import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

// Auth
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  createUser: (data) => api.post('/auth/create-user', data),
};

// Zones
export const zoneApi = {
  list: (params) => api.get('/zones', { params }),
  get: (id) => api.get(`/zones/${id}`),
  create: (data) => api.post('/zones', data),
  update: (id, data) => api.put(`/zones/${id}`, data),
  remove: (id) => api.delete(`/zones/${id}`),
};

// Areas
export const areaApi = {
  list: (params) => api.get('/areas', { params }),
  get: (id) => api.get(`/areas/${id}`),
  create: (data) => api.post('/areas', data),
  update: (id, data) => api.put(`/areas/${id}`, data),
  remove: (id) => api.delete(`/areas/${id}`),
};

// Rate Cards
export const rateCardApi = {
  list: (params) => api.get('/rate-cards', { params }),
  get: (id) => api.get(`/rate-cards/${id}`),
  create: (data) => api.post('/rate-cards', data),
  update: (id, data) => api.put(`/rate-cards/${id}`, data),
  remove: (id) => api.delete(`/rate-cards/${id}`),
};

// Orders
export const orderApi = {
  quote: (data) => api.post('/orders/quote', data),
  create: (data) => api.post('/orders', data),
  confirm: (id) => api.patch(`/orders/${id}/confirm`),
  list: (params) => api.get('/orders', { params }),
  get: (id) => api.get(`/orders/${id}`),
  tracking: (id) => api.get(`/orders/${id}/tracking`),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  reschedule: (id, data) => api.patch(`/orders/${id}/reschedule`, data),
  assignAgent: (id, data) => api.patch(`/orders/${id}/assign-agent`, data),
  autoAssign: (id, data) => api.patch(`/orders/${id}/auto-assign`, data),
  dashboardStats: () => api.get('/orders/dashboard/stats'),
};

// Agents
export const agentApi = {
  listAll: (params) => api.get('/agents', { params }),
  myOrders: (params) => api.get('/agents/orders', { params }),
  updateAvailability: (data) => api.patch('/agents/availability', data),
  updateLocation: (data) => api.patch('/agents/location', data),
};

// Admin
export const adminApi = {
  customers: () => api.get('/admin/customers'),
  users: (params) => api.get('/admin/users', { params }),
  toggleUserActive: (id, data) => api.patch(`/admin/users/${id}/status`, data),
};

export default api;
