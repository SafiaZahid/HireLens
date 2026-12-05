import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import TagInput from "../../components/ui/TagInput";
import FileUploader from "../../components/FileUploader";
import { Avatar, Field, PageHeader } from "../../components/ui";
import { usersApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle } from "../../utils/hooks";

export default function Profile() {
  useDocumentTitle("Profile & resume");
  const { user, setUser } = useAuth();
  const toast = useToast();
  const make = (u) => ({ name: u.name || "", phone: u.phone || "", headline: u.headline || "", location: u.location || "", skills: u.skills || [] });
  const [form, setForm] = useState(make(user));
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  useEffect(() => setForm(make(user)), [user._id]); // eslint-disable-line

  const dirty = JSON.stringify(form) !== JSON.stringify(make(user));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setErrors({ name: "Enter your name." });
    setErrors({});
    setBusy(true);
    try {
      const res = await usersApi.updateMe(form);
      setUser(res.user);
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  // Files save immediately after a successful upload; the server re-verifies the fileId with ImageKit.
  const saveFile = (patch, ok) => async () => {
    try {
      const res = await usersApi.updateMe(patch);
      setUser(res.user);
      toast.success(ok);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  };

  return (
    <>
      <PageHeader title="Profile & resume" subtitle="Your skills and resume power every FitLens score and application." />
      <div className="split">
        <form className="card stack" onSubmit={save} noValidate>
          <div className="form-grid">
            <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" className="input" value={form.name} onChange={set("name")} /></Field>
            <Field label="Phone" htmlFor="phone"><input id="phone" className="input" value={form.phone} onChange={set("phone")} /></Field>
            <Field label="Headline" htmlFor="headline" className="full"><input id="headline" className="input" placeholder="e.g. MERN stack developer" value={form.headline} onChange={set("headline")} maxLength={120} /></Field>
            <Field label="Location" htmlFor="loc" hint="Used for the location part of FitLens."><input id="loc" className="input" placeholder="e.g. Karachi" value={form.location} onChange={set("location")} /></Field>
            <Field label="Email"><input className="input" value={user.email} disabled /></Field>
            <Field label="Skills" htmlFor="skills" className="full" hint="Press Enter after each skill. These are matched against job skills.">
              <TagInput id="skills" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} placeholder="React, Node.js, Figma..." max={40} />
            </Field>
          </div>
          <div className="row-wrap">
            <button className={`btn btn-primary ${busy ? "is-loading" : ""}`} disabled={busy || !dirty}>{busy && <span className="spinner" />}<Icon name="save" size={17} />Save changes</button>
            {dirty && <button type="button" className="btn btn-ghost" onClick={() => setForm(make(user))}>Discard</button>}
          </div>
        </form>

        <div className="stack">
          <div className="card stack">
            <div className="row"><Avatar name={user.name} src={user.profileImageUrl} size={64} /><div><h3>{user.name}</h3><p className="muted">{user.headline || "Add a headline"}</p></div></div>
            <FileUploader kind="image" shape="round" label="Profile photo" current={user.profileImageUrl}
              onUploaded={(f) => saveFile({ profileImageFileId: f.fileId }, "Profile photo updated.")()}
              onRemove={() => saveFile({ profileImageFileId: null }, "Profile photo removed.")().catch(() => {})} />
          </div>
          <div className="card stack">
            <FileUploader kind="resume" label="Resume" current={user.resumeUrl} currentName={user.resumeName}
              onUploaded={(f) => saveFile({ resumeFileId: f.fileId }, "Resume uploaded.")()}
              onRemove={() => saveFile({ resumeFileId: null }, "Resume removed.")().catch(() => {})} />
            <Link to="/applicant/resume-builder" className="btn btn-outline btn-sm"><Icon name="edit" size={15} />No resume yet? Build one</Link>
            <p className="hint">Replacing a resume deletes the old file from storage, except copies already attached to your applications.</p>
          </div>
        </div>
      </div>
    </>
  );
}
