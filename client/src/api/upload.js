import { request, API_BASE, authHeader } from "./client";

const extOf = (name = "") => name.split(".").pop().toLowerCase();

/**
 * Authenticated upload flow:
 *  1. GET /api/upload/auth  -> signed, short-lived parameters (the ImageKit private key never reaches the browser)
 *  2. upload the file straight from the browser to ImageKit
 *  3. return { fileId, url, name } - the caller sends the fileId to our API, which re-verifies it server-side.
 * When ImageKit is not configured on the server (dev only), the same call falls back to local dev storage.
 */
export async function uploadFile({ file, kind, userId, onProgress }) {
  const auth = await request("/upload/auth", { query: { kind } });

  if (!auth.accept.includes(extOf(file.name))) throw new Error(`Invalid file type. Allowed: ${auth.label}.`);
  if (file.size > auth.maxBytes) throw new Error(`File is too large. Allowed: ${auth.label}.`);

  const send = (url, body, headers = {}) =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
      xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
      xhr.onload = () => {
        let data = {};
        try { data = JSON.parse(xhr.responseText); } catch (_) { /* ignore */ }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.message || `Upload failed (${xhr.status}).`));
      };
      xhr.send(body);
    });

  const safe = file.name.replace(/[^\w.\-]+/g, "_");

  if (auth.mode === "local") {
    const data = await send(`${API_BASE}/upload/local?kind=${kind}&name=${encodeURIComponent(file.name)}`, file, {
      ...authHeader(),
      "Content-Type": "application/octet-stream",
    });
    return { fileId: data.fileId, url: data.url, name: file.name };
  }

  const form = new FormData();
  form.append("file", file);
  form.append("fileName", `${userId}_${safe}`); // the server checks this prefix to make sure the file is yours
  form.append("publicKey", auth.publicKey);
  form.append("signature", auth.signature);
  form.append("expire", auth.expire);
  form.append("token", auth.token);
  form.append("folder", auth.folder);
  form.append("useUniqueFileName", "true");
  const data = await send("https://upload.imagekit.io/api/v1/files/upload", form);
  return { fileId: data.fileId, url: data.url, name: file.name };
}

/** "imagekit" when keys are configured on the server, "local" for the dev fallback. */
export const storageMode = () =>
  fetch(`${API_BASE}/health`).then((r) => r.json()).then((d) => d.storage).catch(() => null);
