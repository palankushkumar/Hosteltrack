import axios from 'axios';

// In production, the backend serves both the frontend and the API on the same origin.
// Use a relative /api path so it works wherever the app is deployed.
const API_BASE_URL = process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:5000/api');

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to appropriate login
      const userType = localStorage.getItem('userType');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userType');
      window.location.href = userType === 'warden' ? '/warden-login' : '/student-login';
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
};

// QR Code API calls
export const qrAPI = {
  generate: () => api.get('/qr/generate'),
  validate: (qrData) => api.post('/qr/validate', { qrData }),
};

// Attendance API calls
export const attendanceAPI = {
  mark: (data) => api.post('/attendance/mark', data),
  getHistory: (params = {}) => api.get('/attendance/history', { params }),
  getToday: () => api.get('/attendance/today'),
};

// Warden API calls
export const wardenAPI = {
  getDashboardStats: () => api.get('/warden/dashboard'),
  getAllStudents: (params = {}) => api.get('/warden/students', { params }),
  getAttendanceReport: (params = {}) => api.get('/warden/attendance-report', { params }),
  exportAttendance: (params = {}) => api.get('/warden/attendance/export', { params, responseType: 'blob' }),
  addStudent: (data) => api.post('/warden/students', data),
};

// Leave API calls
export const leaveAPI = {
  getAll: (params = {}) => api.get('/leave', { params }),
  create: (data) => api.post('/leave', data),
  updateStatus: (id, status) => api.patch(`/leave/${id}/status`, { status }),
};

// Notification API calls
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
};

// Health check
export const healthCheck = () => api.get('/health');

export default api;
