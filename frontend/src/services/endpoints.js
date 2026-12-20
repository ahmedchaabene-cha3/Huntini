// Points d'entree de l'API, regroupes par domaine (une seule source de verite pour les URL).
import { api, qs } from "./api";

export const authApi = {
  me: () => api.get("/auth/me/"),
  updateMe: (data) => api.patch("/auth/me/", data),
  login: (email, password) => api.post("/auth/login/", { email, password }),
  logout: () => api.post("/auth/logout/"),
  register: (data) => api.post("/auth/register/", data),
  verify: (token) => api.post("/auth/verify/", { token }),
  resendVerification: () => api.post("/auth/verify/resend/"),
  changePassword: (data) => api.post("/auth/password/", data),
  requestReset: (email) => api.post("/auth/password-reset/", { email }),
  confirmReset: (data) => api.post("/auth/password-reset/confirm/", data),
};

export const publicApi = {
  meta: () => api.get("/meta/"),
  stats: () => api.get("/stats/"),
  programs: (params = {}) => api.get(`/programs/${qs(params)}`),
  program: (slug) => api.get(`/programs/${slug}/`),
  assetUrl: (slug) => `/api/programs/${slug}/file/`,
  leaderboard: (params = {}) => api.get(`/leaderboard/${qs(params)}`),
  researcher: (username) => api.get(`/researchers/${encodeURIComponent(username)}/`),
  contact: (data) => api.post("/contact/", data),
};

export const studentApi = {
  dashboard: () => api.get("/student/dashboard/"),
  reports: (params = {}) => api.get(`/student/reports/${qs(params)}`),
  badges: () => api.get("/student/badges/"),
  /** Sas d'un programme : etat de l'acces, puis acceptation de l'engagement */
  access: (slug) => api.get(`/programs/${slug}/access/`),
  acceptAccess: (slug) => api.post(`/programs/${slug}/access/`, { accept: true }),
  submitReport: (slug, formData) => api.post(`/programs/${slug}/reports/`, formData),
};

export const reportApi = {
  get: (id) => api.get(`/reports/${id}/`),
  comment: (id, body) => api.post(`/reports/${id}/comments/`, { body }),
  transition: (id, data) => api.post(`/reports/${id}/transition/`, data),
  dispute: (id, reason) => api.post(`/reports/${id}/dispute/`, { reason }),
  /** data : { action: pay | confirm | dispute | owed | settled, note } */
  reward: (id, data) => api.post(`/reports/${id}/reward/`, data),
  attachmentUrl: (id) => `/api/reports/${id}/attachment/`,
};

export const orgApi = {
  dashboard: () => api.get("/org/dashboard/"),
  programs: () => api.get("/org/programs/"),
  program: (id) => api.get(`/org/programs/${id}/`),
  createProgram: (formData) => api.post("/org/programs/", formData),
  updateProgram: (id, formData) => api.patch(`/org/programs/${id}/`, formData),
  stats: (id) => api.get(`/org/programs/${id}/stats/`),
  accessLog: (id) => api.get(`/org/programs/${id}/access/`),
  setAccess: (id, data) => api.post(`/org/programs/${id}/access/`, data),
  reports: (params = {}) => api.get(`/org/reports/${qs(params)}`),
};

export const adminApi = {
  dashboard: () => api.get("/admin/dashboard/"),
  programs: (status) => api.get(`/admin/programs/${qs({ status })}`),
  program: (id) => api.get(`/admin/programs/${id}/`),
  reviewProgram: (id, data) => api.post(`/admin/programs/${id}/`, data),
  disputes: (status) => api.get(`/admin/disputes/${qs({ status })}`),
  dispute: (id) => api.get(`/admin/disputes/${id}/`),
  resolveDispute: (id, data) => api.post(`/admin/disputes/${id}/`, data),
  rewards: () => api.get("/admin/rewards/"),
  users: (params = {}) => api.get(`/admin/users/${qs(params)}`),
  updateUser: (id, data) => api.patch(`/admin/users/${id}/`, data),
  authorizationUrl: (programId) => `/api/programs/${programId}/authorization/`,
};
