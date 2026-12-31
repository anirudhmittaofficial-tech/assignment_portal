const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_URL
  ? RAW_API_URL.endsWith('/api')
    ? RAW_API_URL
    : `${RAW_API_URL}/api`
  : '/api';
const API_ORIGIN = API_BASE.startsWith('http') ? new URL(API_BASE).origin : '';

export function resolveFileUrl(fileUrl) {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  return `${API_ORIGIN}${fileUrl}`;
}

export function getStoredToken() {
  return localStorage.getItem('sp_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('sp_token', token);
  } else {
    localStorage.removeItem('sp_token');
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const details = Array.isArray(data.errors)
      ? data.errors.map((e) => e.message).join(', ')
      : '';
    const message = details || data.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),

  getAssignments: (status) =>
    request(status ? `/assignments?status=${encodeURIComponent(status)}` : '/assignments'),
  createAssignment: (payload) =>
    request('/assignments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAssignment: (id, payload) =>
    request(`/assignments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAssignment: (id) =>
    request(`/assignments/${id}`, { method: 'DELETE' }),

  submitAssignment: (assignmentId, payload) =>
    request(`/assignments/${assignmentId}/submissions`, {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  getSubmissionsForAssignment: (assignmentId) =>
    request(`/assignments/${assignmentId}/submissions`),
  getMySubmissions: () => request('/assignments/submissions/me'),
  gradeSubmission: (submissionId, payload) =>
    request(`/assignments/submissions/${submissionId}/grade`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  publishResults: (assignmentId) =>
    request(`/assignments/${assignmentId}/publish`, {
      method: 'PATCH',
    }),
};
