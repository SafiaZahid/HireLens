// Thin fetch wrapper: base URL, auth header, JSON parsing and friendly errors.
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

let token = null;
let onUnauthorized = null;

export const setToken = (t) => {
  token = t || null;
};
export const hasToken = () => !!token;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const buildUrl = (path, query) => {
  const qs = new URLSearchParams();
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") qs.append(k, String(v).trim());
  });
  const s = qs.toString();
  return `${BASE}${path}${s ? `?${s}` : ""}`;
};

export async function request(path, { method = "GET", body, query, asText = false, signal } = {}) {
  const headers = { Accept: asText ? "text/html" : "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Cannot reach the server. Check your connection and that the API is running.", 0);
  }

  if (asText && res.ok) return res.text();

  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* non-JSON body */
  }

  if (!res.ok || (data && data.success === false)) {
    // An expired/invalid token on an authenticated call ends the session.
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError((data && data.message) || `Request failed (${res.status}).`, res.status, data);
  }
  return data;
}

export const API_BASE = BASE;

/** Authenticated file download (e.g. CSV export) - the token is a header, so a plain <a href> would not work. */
export async function download(path, query, filename) {
  const res = await fetch(buildUrl(path, query), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let msg = `Download failed (${res.status}).`;
    try { msg = (await res.json()).message || msg; } catch (_) { /* ignore */ }
    throw new ApiError(msg, res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const authHeader = () => (token ? { Authorization: `Bearer ${token}` } : {});
