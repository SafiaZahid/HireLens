export const formatDate = (iso, opts) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d)) return "-";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...opts });
};
export const formatDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(d) ? "-" : d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};
export const timeAgo = (iso) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : formatDate(iso);
};
export const daysLeft = (iso) => {
  if (!iso) return null;
  const end = new Date(iso);
  end.setHours(23, 59, 59, 999);
  return Math.ceil((end - Date.now()) / 86400000);
};
export const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
export const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
export const slug = (s = "") => s.replace(/\s+/g, "-");
export const roleHome = (role) => ({ admin: "/admin", recruiter: "/recruiter", applicant: "/applicant" }[role] || "/");

// <input type="datetime-local"> value for "now + offset minutes", in local time.
export const localInputValue = (offsetMinutes = 0) => {
  const d = new Date(Date.now() + offsetMinutes * 60000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const dateInputValue = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");
export const todayInput = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const safeStorage = {
  get(key, store = "local") {
    try { return (store === "session" ? sessionStorage : localStorage).getItem(key); } catch (_) { return null; }
  },
  set(key, value, store = "local") {
    try { (store === "session" ? sessionStorage : localStorage).setItem(key, value); } catch (_) { /* storage unavailable */ }
  },
  remove(key, store = "local") {
    try { (store === "session" ? sessionStorage : localStorage).removeItem(key); } catch (_) { /* ignore */ }
  },
};
