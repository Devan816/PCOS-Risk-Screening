import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

export const extractApiError = (err, fallbackMessage) => {
  if (err?.response?.data?.error) {
    return err.response.data.error;
  }
  if (!err?.response) {
    return 'Cannot reach the backend server. Please ensure the Flask API is running on http://127.0.0.1:5000.';
  }
  if (err.response.status >= 500) {
    return 'Backend server error or Flask API is offline (check terminal running python app.py).';
  }
  return fallbackMessage;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pcosense_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/admin-login') ||
      reqUrl.includes('/auth/forgot-password') ||
      reqUrl.includes('/auth/reset-password');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('pcosense_token');
      localStorage.removeItem('pcosense_user');
      window.dispatchEvent(new CustomEvent('pcosense:unauthorized'));
    }
    return Promise.reject(error);
  }
);

// ----------------- Screening Endpoints -----------------

export const submitScreening = async (formData) => {
  const response = await api.post('/screening', formData);
  return response.data;
};

export const getScreeningById = async (idOrSession) => {
  const response = await api.get(`/screening/${idOrSession}`);
  return response.data;
};

// ----------------- User Dashboard & Personal History -----------------

export const getUserDashboardData = async () => {
  const response = await api.get('/user/dashboard');
  return response.data;
};

export const getPublicDashboardData = async () => {
  const response = await api.get('/dashboard');
  return response.data;
};

export const getScreeningHistory = async () => {
  const response = await api.get('/history');
  return response.data;
};

export const deleteSingleScreening = async (id) => {
  const response = await api.delete(`/history/${id}`);
  return response.data;
};

export const clearScreeningHistory = async (scope = 'user') => {
  const response = await api.delete(`/history?scope=${scope}`);
  return response.data;
};

// ----------------- Feedback -----------------

export const submitFeedback = async (feedbackData) => {
  const response = await api.post('/feedback', feedbackData);
  return response.data;
};

// ----------------- ML & System Health -----------------

export const getMlInfo = async () => {
  const response = await api.get('/ml-info');
  return response.data;
};

export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// ----------------- Authentication & Profile -----------------

export const registerUser = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data;
};

export const loginUser = async (payload) => {
  const response = await api.post('/auth/login', payload);
  return response.data;
};

export const adminLogin = async (payload) => {
  const response = await api.post('/auth/admin-login', payload);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const updateUserProfile = async (payload) => {
  const response = await api.put('/auth/profile', payload);
  return response.data;
};

export const changePassword = async (payload) => {
  const response = await api.put('/auth/change-password', payload);
  return response.data;
};

export const forgotPassword = async (email) => {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await api.post('/auth/reset-password', payload);
  return response.data;
};

// ----------------- Menstrual Cycle Tracker -----------------

export const getCycleLogs = async () => {
  const response = await api.get('/tracker/cycles');
  return response.data;
};

export const saveCycleLog = async (payload) => {
  const response = await api.post('/tracker/cycles', payload);
  return response.data;
};

export const deleteCycleLog = async (id) => {
  const response = await api.delete(`/tracker/cycles/${id}`);
  return response.data;
};

// ----------------- Admin Portal -----------------

export const getAdminMetrics = async () => {
  const response = await api.get('/admin/dashboard');
  return response.data;
};

export const getAdminUsers = async () => {
  const response = await api.get('/admin/users');
  return response.data;
};

export const toggleUserStatus = async (userId, isActive) => {
  const response = await api.put(`/admin/users/${userId}/status`, { is_active: isActive });
  return response.data;
};

export const getAdminAuditLogs = async () => {
  const response = await api.get('/admin/audit-logs');
  return response.data;
};

export const getAdminFeedback = async () => {
  const response = await api.get('/admin/feedback');
  return response.data;
};

// ----------------- Educational Resources -----------------

export const getEducationArticles = async (lang = '') => {
  const query = lang ? `?lang=${lang}` : '';
  const response = await api.get(`/education${query}`);
  return response.data;
};

export const createEducationArticle = async (payload) => {
  const response = await api.post('/admin/education', payload);
  return response.data;
};

// ----------------- AI Health Report Analysis -----------------

export const analyzeHealthReport = async (formData) => {
  const isMultipart = formData instanceof FormData;
  const response = await api.post('/reports/analyze', formData, {
    headers: isMultipart ? { 'Content-Type': 'multipart/form-data' } : undefined,
    timeout: 30000,
  });
  return response.data;
};

export const getHealthReports = async () => {
  const response = await api.get('/reports');
  return response.data;
};

export const getHealthReportById = async (reportId) => {
  const response = await api.get(`/reports/${reportId}`);
  return response.data;
};

export const deleteHealthReport = async (reportId) => {
  const response = await api.delete(`/reports/${reportId}`);
  return response.data;
};

// ----------------- Food & Nutrition -----------------

export const getNutritionData = async () => {
  const response = await api.get('/wellness/nutrition');
  return response.data;
};

export const updateNutritionPreferences = async (payload) => {
  const response = await api.put('/wellness/nutrition', payload);
  return response.data;
};

export const updateWaterIntake = async (payload) => {
  const response = await api.post('/wellness/water', payload);
  return response.data;
};

// ----------------- Yoga & Exercise -----------------

export const getYogaData = async () => {
  const response = await api.get('/wellness/yoga');
  return response.data;
};

export const logYogaActivity = async (payload) => {
  const response = await api.post('/wellness/yoga', payload);
  return response.data;
};

export const deleteYogaActivity = async (activityId) => {
  const response = await api.delete(`/wellness/yoga/${activityId}`);
  return response.data;
};

// ----------------- Mental Wellness (Mood & Sleep) -----------------

export const getMentalWellness = async () => {
  const response = await api.get('/wellness/mental');
  return response.data;
};

export const saveMoodRecord = async (payload) => {
  const response = await api.post('/wellness/mood', payload);
  return response.data;
};

export const deleteMoodRecord = async (recordId) => {
  const response = await api.delete(`/wellness/mood/${recordId}`);
  return response.data;
};

export const saveSleepRecord = async (payload) => {
  const response = await api.post('/wellness/sleep', payload);
  return response.data;
};

export const deleteSleepRecord = async (recordId) => {
  const response = await api.delete(`/wellness/sleep/${recordId}`);
  return response.data;
};

// ----------------- Combined Insights -----------------

export const getCombinedInsights = async (range = 'month') => {
  const response = await api.get(`/wellness/insights?range=${range}`);
  return response.data;
};

export default api;
