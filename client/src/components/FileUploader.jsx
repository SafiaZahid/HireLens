import { useRef, useState } from "react";
import Icon from "./ui/Icon";
import { uploadFile } from "../api/upload";
import { useAuth } from "../context/AuthContext";

/**
 * Upload box with drag & drop, type/size checks, progress and a preview (image thumbnail or file name).
 * onUploaded({ fileId, url, name }) fires once the file is stored; the parent saves it via the API.
 */
export default function FileUploader({ kind, label, current, currentName, onUploaded, onRemove, disabled, shape = "file" }) {
  const { user } = useAuth();
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");

  const accept = kind === "resume" ? ".pdf,.docx" : ".jpg,.jpeg,.png";
  const hint = kind === "resume" ? "PDF or DOCX, up to 5 MB" : "JPG or PNG, up to 2 MB";

  const handle = async (file) => {
    if (!file) return;
    setError("");
    setProgress(0);
    if (kind === "image") setPreview(URL.createObjectURL(file));
    try {
      const out = await uploadFile({ file, kind, userId: user._id, onProgress: setProgress });
      await onUploaded(out);
    } catch (e) {
      setError(e.message || "Upload failed.");
      setPreview("");
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  const busy = progress !== null;
  const img = preview || (kind === "image" ? current : "");

  return (
    <div className="field">
      {label && <label>{label}</label>}
      <div
        className={`uploader ${drag ? "drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled && !busy) handle(e.dataTransfer.files?.[0]); }}
      >
        <span className="u-ic" style={shape === "round" ? { borderRadius: "50%" } : undefined}>
          {img ? <img src={img} alt="" /> : <Icon name={kind === "resume" ? "file-text" : "upload"} size={24} />}
        </span>
        <div className="grow">
          <div style={{ fontWeight: 650 }} className="truncate">
            {busy ? "Uploading..." : kind === "resume" ? currentName || (current ? "Resume uploaded" : "No resume yet") : current ? "Image uploaded" : "No image yet"}
          </div>
          <div className="hint">{hint} · drag & drop or browse</div>
          {busy && <div className="progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>}
        </div>
        <div className="row-wrap" style={{ justifyContent: "flex-end" }}>
          {current && kind === "resume" && <a className="btn btn-ghost btn-sm" href={current} target="_blank" rel="noreferrer">View</a>}
          <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()} disabled={disabled || busy}>
            {current ? "Replace" : "Choose file"}
          </button>
          {current && onRemove && !busy && (
            <button type="button" className="btn btn-danger-ghost btn-sm btn-icon" onClick={onRemove} aria-label="Remove file" disabled={disabled}>
              <Icon name="trash" size={16} />
            </button>
          )}
        </div>
        <input ref={input} type="file" accept={accept} hidden onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      {error && <span className="error-text" role="alert">{error}</span>}
    </div>
  );
}
