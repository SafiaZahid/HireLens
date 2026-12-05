const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Query-string values can be arrays/objects (?search[a]=b). Only accept real strings.
const str = (v) => (typeof v === "string" ? v.trim() : "");

module.exports = { asyncHandler, HttpError, escapeRegex, str };

const mongoose = require("mongoose");
const toId = (v, label = "id") => {
  if (!mongoose.isValidObjectId(v)) throw new HttpError(400, `Invalid ${label}.`);
  return v;
};

// Accepts an array of strings or a comma-separated string; trims, de-duplicates and caps length.
const toList = (v, max = 30, itemMax = 80) => {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  const seen = new Set();
  const out = [];
  arr.forEach((x) => {
    const t = typeof x === "string" ? x.trim().slice(0, itemMax) : "";
    if (t && !seen.has(t.toLowerCase()) && out.length < max) {
      seen.add(t.toLowerCase());
      out.push(t);
    }
  });
  return out;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Job is accepting applications only while Open and before its deadline day ends.
const isJobOpen = (job) => job.status === "Open" && (!job.deadline || new Date(job.deadline) >= startOfToday());

module.exports.toId = toId;
module.exports.toList = toList;
module.exports.startOfToday = startOfToday;
module.exports.isJobOpen = isJobOpen;
