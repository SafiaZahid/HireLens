import { useEffect, useState } from "react";
import Icon from "../../components/ui/Icon";
import FileUploader from "../../components/FileUploader";
import { Avatar, Field, PageHeader } from "../../components/ui";
import { usersApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle } from "../../utils/hooks";

export default function CompanyProfile() {
  useDocumentTitle("Company profile");
  const { user, setUser } = useAuth();
  const toast = useToast();
  const make = (u) => ({ companyName: u.companyName || "", companyAbout: u.companyAbout || "", companyWebsite: u.companyWebsite || "", companyLocation: u.companyLocation || "", name: u.name || "", phone: u.phone || "" });
  const [form, setForm] = useState(make(user));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm(make(user)), [user._id]); // eslint-disable-line
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const dirty = JSON.stringify(form) !== JSON.stringify(make(user));

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.companyName.trim()) er.companyName = "Company name is required.";
    if (form.companyWebsite && !/^https?:\/\/\S+\.\S+/i.test(form.companyWebsite)) er.companyWebsite = "Start with http:// or https://";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const res = await usersApi.updateMe(form);
      setUser(res.user);
      toast.success("Company profile saved.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  const saveLogo = async (patch, ok) => {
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
      <PageHeader title="Company profile" subtitle="This is what candidates see on every job you post." />
      <div className="split">
        <form className="card stack" onSubmit={save} noValidate>
          <div className="form-grid">
            <Field label="Company name" htmlFor="cn" error={errors.companyName}><input id="cn" className="input" value={form.companyName} onChange={set("companyName")} /></Field>
            <Field label="Location" htmlFor="cl"><input id="cl" className="input" value={form.companyLocation} onChange={set("companyLocation")} placeholder="City" /></Field>
            <Field label="Website" htmlFor="cw" error={errors.companyWebsite}><input id="cw" className="input" value={form.companyWebsite} onChange={set("companyWebsite")} placeholder="https://..." /></Field>
            <Field label="Contact phone" htmlFor="ph"><input id="ph" className="input" value={form.phone} onChange={set("phone")} /></Field>
            <Field label="About the company" htmlFor="ab" className="full" hint={`${form.companyAbout.length}/1200`}><textarea id="ab" className="textarea" maxLength={1200} value={form.companyAbout} onChange={set("companyAbout")} /></Field>
          </div>
          <div><button className={`btn btn-primary ${busy ? "is-loading" : ""}`} disabled={busy || !dirty}>{busy && <span className="spinner" />}<Icon name="save" size={17} />Save profile</button></div>
        </form>
        <div className="card stack">
          <div className="row"><Avatar name={user.companyName} src={user.companyLogoUrl} size={64} square /><div><h3>{user.companyName}</h3><p className="muted">{user.isVerified ? "Verified recruiter" : "Awaiting verification"}</p></div></div>
          <FileUploader kind="image" label="Company logo" current={user.companyLogoUrl}
            onUploaded={(f) => saveLogo({ companyLogoFileId: f.fileId }, "Logo updated.")}
            onRemove={() => saveLogo({ companyLogoFileId: null }, "Logo removed.").catch(() => {})} />
          <p className="hint">Logos are stored in ImageKit. Replacing a logo deletes the old file.</p>
        </div>
      </div>
    </>
  );
}
