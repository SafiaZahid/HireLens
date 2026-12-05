import { request } from "./client";

export const authApi = {
  register: (body) => request("/auth/register", { method: "POST", body }),
  login: (body) => request("/auth/login", { method: "POST", body }),
  me: () => request("/auth/me"),
};

export const usersApi = {
  list: (query) => request("/users", { query }),
  create: (body) => request("/users", { method: "POST", body }),
  update: (id, body) => request(`/users/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/users/${id}`, { method: "DELETE" }),
  updateMe: (body) => request("/users/me", { method: "PUT", body }),
  saved: () => request("/users/me/saved"),
  save: (jobId) => request(`/users/me/saved/${jobId}`, { method: "POST" }),
  unsave: (jobId) => request(`/users/me/saved/${jobId}`, { method: "DELETE" }),
};

export const jobsApi = {
  list: (query) => request("/jobs", { query }),
  get: (id) => request(`/jobs/${id}`),
  insights: () => request("/jobs/insights"),
  create: (body) => request("/jobs", { method: "POST", body }),
  update: (id, body) => request(`/jobs/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/jobs/${id}`, { method: "DELETE" }),
};

export const applicationsApi = {
  apply: (body) => request("/applications", { method: "POST", body }),
  list: (query) => request("/applications", { query }),
  setStatus: (id, status, note) => request(`/applications/${id}/status`, { method: "PUT", body: { status, note } }),
  withdraw: (id) => request(`/applications/${id}/withdraw`, { method: "PUT" }),
};

export const interviewsApi = {
  list: (query) => request("/interviews", { query }),
  schedule: (body) => request("/interviews", { method: "POST", body }),
  update: (id, body) => request(`/interviews/${id}`, { method: "PUT", body }),
};

export const statsApi = { get: () => request("/stats") };

export const notificationsApi = {
  list: () => request("/notifications"),
  read: (id) => request(`/notifications/${id}/read`, { method: "PUT" }),
  readAll: () => request("/notifications/read-all", { method: "PUT" }),
};
