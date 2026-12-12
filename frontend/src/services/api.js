const API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
const API_BASE = `${API_ORIGIN}/api`;

export function getUploadUrl(folder, filename) {
  return `${API_BASE}/uploads/${folder}/${filename}`;
}
let csrfTokenMemory = '';

function getCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function getCsrfToken() {
  return csrfTokenMemory || getCookie('csrf_token');
}

async function ensureCsrfToken() {
  let token = getCsrfToken();
  if (token) return token;
  try {
    const res = await fetch(`${API_BASE}/auth/csrf-token`, { credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (data.csrf_token) {
      csrfTokenMemory = data.csrf_token;
      return csrfTokenMemory;
    }
  } catch {
    // Ignore; request will fail with 403 if CSRF token is required
  }
  return '';
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();

  const headers = {
    ...options.headers,
  };

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      headers['X-CSRF-Token'] = token;
    }
  }

  // If body is not FormData, default to application/json
  let body = options.body;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const config = {
    ...options,
    body,
    headers,
    credentials: 'include', // Ensures Flask session cookies are passed
  };

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));

  if (data.csrf_token) {
    csrfTokenMemory = data.csrf_token;
  }
  if (endpoint === '/auth/logout' && response.ok) {
    csrfTokenMemory = '';
  }

  if (!response.ok) {
    const errorMsg = data.message || data.error || 'An error occurred during request.';
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  demoLogin: (role) => request(`/auth/demo-login/${role}`, { method: 'POST' }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),

  // Public
  getStats: () => request('/public/stats'),
  getCompanies: () => request('/public/companies'),
  getInternships: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/internships${query ? `?${query}` : ''}`);
  },
  getInternshipDetail: (id) => request(`/internships/${id}`),
  getExternalInternshipDetail: (id) => request(`/external-internships/${id}`),
  sendContact: (payload) => request('/public/contact', { method: 'POST', body: payload }),

  // Student
  getStudentDashboard: () => request('/student/dashboard'),
  getStudentInternships: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/student/internships${query ? `?${query}` : ''}`);
  },
  applyInternship: (id, payload) => request(`/student/apply/${id}`, { method: 'POST', body: payload }),
  getStudentApplications: (status) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/student/applications${query}`);
  },
  getStudentPlacement: () => request('/student/my-internship'),
  getCertificate: (certId) => request(`/student/certificate/${certId}`),
  getStudentProfile: () => request('/student/profile'),
  updateStudentProfile: (payload) => request('/student/profile', { method: 'PUT', body: payload }),
  uploadStudentFile: (formData) => request('/student/upload', { method: 'POST', body: formData }),
  changeStudentPassword: (payload) => request('/student/change-password', { method: 'POST', body: payload }),

  // Company
  getCompanyDashboard: () => request('/company/dashboard'),
  getCompanyInternships: () => request('/company/internships'),
  createCompanyInternship: (payload) => request('/company/internships', { method: 'POST', body: payload }),
  getCompanyInternship: (id) => request(`/company/internships/${id}`),
  updateCompanyInternship: (id, payload) => request(`/company/internships/${id}`, { method: 'PUT', body: payload }),
  deleteCompanyInternship: (id) => request(`/company/internships/${id}`, { method: 'DELETE' }),
  getCompanyApplications: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/company/applications${query ? `?${query}` : ''}`);
  },
  updateApplicationStatus: (appId, payload) => request(`/company/applications/${appId}/status`, { method: 'POST', body: payload }),
  getCompanySelectedStudents: () => request('/company/selected-students'),
  completeInternship: (recordId) => request(`/company/complete-internship/${recordId}`, { method: 'POST' }),
  getCompanyProfile: () => request('/company/profile'),
  updateCompanyProfile: (payload) => request('/company/profile', { method: 'PUT', body: payload }),
  uploadCompanyLogo: (formData) => request('/company/upload-logo', { method: 'POST', body: formData }),
  changeCompanyPassword: (payload) => request('/company/change-password', { method: 'POST', body: payload }),

  // Admin
  getAdminDashboard: () => request('/admin/dashboard'),
  getAdminStudents: () => request('/admin/students'),
  toggleStudentStatus: (userId) => request(`/admin/students/${userId}/toggle`, { method: 'POST' }),
  getAdminCompanies: () => request('/admin/companies'),
  toggleCompanyStatus: (userId) => request(`/admin/companies/${userId}/toggle`, { method: 'POST' }),
  getAdminInternships: () => request('/admin/internships'),
  toggleInternshipStatus: (id) => request(`/admin/internships/${id}/toggle`, { method: 'POST' }),
  getAdminApplications: (status) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/admin/applications${query}`);
  },
  overrideApplicationStatus: (appId, payload) => request(`/admin/applications/${appId}/override`, { method: 'POST', body: payload }),
  getAdminReports: () => request('/admin/reports'),
  updateAdminSettings: (payload) => request('/admin/settings', { method: 'POST', body: payload }),
  getAdminExternalInternships: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/admin/external-internships${query ? `?${query}` : ''}`);
  },
  importExternalInternships: (payload = {}) => request('/admin/external-internships/import', { method: 'POST', body: payload }),
  updateAdminExternalInternship: (id, payload) => request(`/admin/external-internships/${id}`, { method: 'PUT', body: payload }),
  approveExternalInternship: (id) => request(`/admin/external-internships/${id}/approve`, { method: 'POST' }),
  rejectExternalInternship: (id) => request(`/admin/external-internships/${id}/reject`, { method: 'POST' }),
  setExternalListingStatus: (id, payload) => request(`/admin/external-internships/${id}/status`, { method: 'POST', body: payload }),
  refreshExternalInternship: (id) => request(`/admin/external-internships/${id}/refresh`, { method: 'POST' }),
  deleteExternalInternship: (id) => request(`/admin/external-internships/${id}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (notifId) => request(`/notifications/${notifId}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'POST' }),
};
