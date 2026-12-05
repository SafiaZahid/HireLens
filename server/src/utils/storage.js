/**
 * File storage layer.
 *  - Production / real use: ImageKit. The browser uploads directly using short-lived signed
 *    parameters from GET /api/upload/auth (the private key never leaves the server). Before any
 *    file reference is saved, the server re-reads the file from ImageKit (getFileDetails) and
 *    validates type, size, owner and origin - it never trusts a URL sent by the client.
 *  - Local dev fallback (only when ImageKit keys are missing and NODE_ENV != production): files are
 *    written to server/uploads so the app can be demoed before keys are configured.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { HttpError } = require("./helpers");

const RULES = {
  resume: {
    exts: ["pdf", "docx"],
    mimes: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    maxBytes: 5 * 1024 * 1024,
    folder: "/hirelens/resumes",
    label: "PDF or DOCX, up to 5 MB",
  },
  image: {
    exts: ["jpg", "jpeg", "png"],
    mimes: ["image/jpeg", "image/png"],
    maxBytes: 2 * 1024 * 1024,
    folder: "/hirelens/images",
    label: "JPG or PNG, up to 2 MB",
  },
};

const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");

const imagekitConfigured = () =>
  !!(process.env.IMAGEKIT_PUBLIC_KEY && process.env.IMAGEKIT_PRIVATE_KEY && process.env.IMAGEKIT_URL_ENDPOINT);
const localAllowed = () => process.env.NODE_ENV !== "production";
const mode = () => (imagekitConfigured() ? "imagekit" : localAllowed() ? "local" : "none");

let ik = null;
const client = () => {
  if (!ik) {
    const ImageKit = require("imagekit");
    ik = new ImageKit({
      publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
      privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
    });
  }
  return ik;
};

const ruleFor = (kind) => {
  const r = RULES[kind];
  if (!r) throw new HttpError(400, "Invalid upload kind. Use 'resume' or 'image'.");
  return r;
};

// ImageKit rejects an upload whose "expire" is more than 1 hour ahead of ITS clock. If this computer's
// clock or timezone is wrong, the default (local time + 30 min) is rejected, so we measure the offset
// against ImageKit's own server time (HTTP Date header) and cache it.
let clock = { offsetMs: 0, at: 0 };
const syncClock = async () => {
  if (Date.now() - clock.at < 10 * 60 * 1000) return clock.offsetMs;
  try {
    const res = await fetch("https://api.imagekit.io", { method: "HEAD", signal: AbortSignal.timeout(4000) });
    const remote = Date.parse(res.headers.get("date"));
    if (!Number.isNaN(remote)) clock = { offsetMs: remote - Date.now(), at: Date.now() };
  } catch (_) {
    /* offline or blocked: fall back to the local clock */
  }
  return clock.offsetMs;
};

/** Parameters the browser needs for an authenticated direct upload to ImageKit. */
const getUploadAuth = async (kind) => {
  const rule = ruleFor(kind);
  const m = mode();
  if (m === "none") throw new HttpError(503, "File storage is not configured. Set the IMAGEKIT_* variables on the server.");
  const base = { mode: m, kind, folder: rule.folder, maxBytes: rule.maxBytes, accept: rule.exts, label: rule.label };
  if (m === "local") return base;
  const offset = await syncClock();
  const expire = Math.floor((Date.now() + offset) / 1000) + 10 * 60; // valid for 10 minutes on ImageKit's clock
  const params = client().getAuthenticationParameters(undefined, expire);
  return {
    ...base,
    ...params, // token, expire, signature
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
  };
};

// Magic-byte sniffing for the local fallback (ImageKit's own metadata is used in imagekit mode).
const sniff = (buf) => {
  if (buf.slice(0, 4).toString() === "%PDF") return "pdf";
  if (buf[0] === 0x50 && buf[1] === 0x4b) return "docx";
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf.slice(1, 4).toString() === "PNG") return "png";
  return null;
};

const MIME_BY_EXT = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

/** Local dev fallback: validate and store a raw upload. */
const saveLocal = async ({ kind, userId, originalName, buffer }) => {
  if (mode() !== "local") throw new HttpError(403, "Local storage is disabled.");
  const rule = ruleFor(kind);
  if (!buffer || !buffer.length) throw new HttpError(400, "No file received.");
  if (buffer.length > rule.maxBytes) throw new HttpError(400, `File is too large. Allowed: ${rule.label}.`);
  const ext = String(originalName || "").split(".").pop().toLowerCase();
  const real = sniff(buffer);
  const okType = rule.exts.includes(ext) && real && (real === ext || (real === "jpg" && ext === "jpeg"));
  if (!okType) throw new HttpError(400, `Invalid file type. Allowed: ${rule.label}.`);
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const fileId = `local_${userId}_${crypto.randomBytes(8).toString("hex")}.${real}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, fileId), buffer);
  const base = (process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");
  return { fileId, url: `${base}/uploads/${fileId}`, name: originalName, size: buffer.length };
};

/**
 * Re-validate a file the client claims to have uploaded and return the trusted { url, fileId, name }.
 * The URL always comes from the storage provider, never from the request body.
 */
const verifyUpload = async ({ fileId, kind, userId }) => {
  const rule = ruleFor(kind);
  if (typeof fileId !== "string" || !fileId || fileId.length > 200) throw new HttpError(400, "Invalid file reference.");
  const m = mode();

  if (m === "local") {
    if (!/^local_[a-f0-9]{24}_[a-f0-9]{16}\.(pdf|docx|jpg|png)$/.test(fileId) || !fileId.includes(`_${userId}_`)) {
      throw new HttpError(400, "File not found. Please upload it again.");
    }
    const full = path.join(UPLOAD_DIR, fileId);
    if (!fs.existsSync(full)) throw new HttpError(400, "File not found. Please upload it again.");
    const ext = fileId.split(".").pop();
    if (!rule.exts.includes(ext)) throw new HttpError(400, `Invalid file type. Allowed: ${rule.label}.`);
    const base = (process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, "");
    return { fileId, url: `${base}/uploads/${fileId}`, name: fileId, size: fs.statSync(full).size };
  }

  if (m !== "imagekit") throw new HttpError(503, "File storage is not configured.");

  let d;
  try {
    d = await client().getFileDetails(fileId);
  } catch (_) {
    throw new HttpError(400, "File not found in storage. Please upload it again.");
  }
  const endpoint = process.env.IMAGEKIT_URL_ENDPOINT.replace(/\/$/, "");
  const mime = String(d.mime || "").toLowerCase();
  const ext = String(d.name || "").split(".").pop().toLowerCase();
  const typeOk = rule.mimes.includes(mime) || (rule.exts.includes(ext) && (!mime || mime === "application/octet-stream"));

  if (!String(d.url || "").startsWith(endpoint + "/")) throw new HttpError(400, "File does not belong to this storage account.");
  if (!String(d.filePath || "").startsWith(rule.folder + "/")) throw new HttpError(400, "File was not uploaded to the expected folder.");
  if (!String(d.name || "").startsWith(String(userId))) throw new HttpError(400, "This file was uploaded by another user.");
  if (!typeOk) {
    await removeFile(fileId);
    throw new HttpError(400, `Invalid file type. Allowed: ${rule.label}.`);
  }
  if (d.size > rule.maxBytes) {
    await removeFile(fileId);
    throw new HttpError(400, `File is too large. Allowed: ${rule.label}.`);
  }
  return { fileId: d.fileId, url: d.url, name: cleanName(String(d.name).slice(String(userId).length + 1) || d.name), size: d.size };
};

// ImageKit appends a random suffix to unique file names (name_AbC123xy.pdf); show the original name.
const cleanName = (n) => String(n).replace(/_[A-Za-z0-9]{6,10}(\.\w+)$/, "$1");

/** Best-effort delete; never throws (an orphan file must not block the user's action). */
const removeFile = async (fileId) => {
  if (!fileId) return;
  try {
    if (String(fileId).startsWith("local_")) {
      const full = path.join(UPLOAD_DIR, path.basename(fileId));
      if (fs.existsSync(full)) fs.unlinkSync(full);
    } else if (imagekitConfigured() && !String(fileId).startsWith("seed-")) {
      await client().deleteFile(fileId);
    }
  } catch (err) {
    console.warn("Could not delete stored file:", fileId, err.message);
  }
};

module.exports = { RULES, UPLOAD_DIR, mode, getUploadAuth, saveLocal, verifyUpload, removeFile, MIME_BY_EXT };
