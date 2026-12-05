import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import TagInput from "../../components/ui/TagInput";
import { ErrorState, Field, PageHeader, PageLoader } from "../../components/ui";
import { jobsApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { dateInputValue, todayInput } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

const EMPTY = { title: "", location: "", jobType: "Full-Time", salaryMin: "", salaryMax: "", deadline: "", description: "", requirements: [], skills: [] };

export default function JobForm() {
  const { id } = useParams();
  const editing = !!id;
  useDocumentTitle(editing ? "Edit job" : "Post a job");
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const { loading, error, data, reload } = useLoad(() => (editing ? jobsApi.get(id) : Promise.resolve(null)), [id]);

  useEffect(() => {
    if (data?.job) {
      const j = data.job;
      setForm({ title: j.title, location: j.location, jobType: j.jobType, salaryMin: j.salaryMin ?? "", salaryMax: j.salaryMax ?? "", deadline: dateInputValue(j.deadline), description: j.description, requirements: j.requirements || [], skills: j.skills || [] });
    }
  }, [data]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.title.trim()) er.title = "Job title is required.";
    if (form.jobType !== "Remote" && !form.location.trim()) er.location = "Location is required.";
    if (form.description.trim().length < 20) er.description = "Describe the role (at least 20 characters).";
    if (form.skills.length < 1) er.skills = "Add at least one skill. It powers the FitLens match score.";
    if (form.salaryMin && form.salaryMax && Number(form.salaryMin) > Number(form.salaryMax)) er.salaryMax = "Maximum must be above minimum.";
    if (form.deadline && form.deadline < todayInput()) er.deadline = "Deadline cannot be in the past.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { ...form, salaryMin: form.salaryMin === "" ? null : Number(form.salaryMin), salaryMax: form.salaryMax === "" ? null : Number(form.salaryMax), deadline: form.deadline || null };
      const res = editing ? await jobsApi.update(id, body) : await jobsApi.create(body);
      toast.success(res.message);
      navigate("/recruiter/jobs");
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (editing && loading) return <PageLoader />;
  if (editing && error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title={editing ? "Edit job" : "Post a job"} subtitle="Clear skills make FitLens scores meaningful for candidates and for you." actions={<Link to="/recruiter/jobs" className="btn btn-ghost">Cancel</Link>} />
      {!user.isVerified && <div className="notice"><Icon name="shield" size={20} />Your account is awaiting admin verification. You can draft here, but publishing is enabled once an admin verifies you.</div>}
      <form className="card stack" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Job title" htmlFor="t" error={errors.title} className="full"><input id="t" className="input" value={form.title} onChange={set("title")} placeholder="e.g. MERN Stack Developer" maxLength={120} /></Field>
          <Field label="Job type" htmlFor="jt"><select id="jt" className="select" value={form.jobType} onChange={set("jobType")}><option>Full-Time</option><option>Part-Time</option><option>Remote</option><option>Internship</option></select></Field>
          <Field label={form.jobType === "Remote" ? "Location (optional)" : "Location"} htmlFor="l" error={errors.location} hint={form.jobType === "Remote" ? "Leave empty for fully remote, or add a limit such as \"Pakistan only\"." : undefined}>
            <input id="l" className="input" value={form.location} onChange={set("location")} placeholder={form.jobType === "Remote" ? "Remote (anywhere)" : "City, e.g. Karachi"} />
          </Field>
          <Field label="Minimum salary (PKR / month)" htmlFor="smin"><input id="smin" type="number" min="0" step="1000" className="input" value={form.salaryMin} onChange={set("salaryMin")} /></Field>
          <Field label="Maximum salary (PKR / month)" htmlFor="smax" error={errors.salaryMax}><input id="smax" type="number" min="0" step="1000" className="input" value={form.salaryMax} onChange={set("salaryMax")} /></Field>
          <Field label="Application deadline" htmlFor="dl" error={errors.deadline} hint="Leave empty to stay open until you close it."><input id="dl" type="date" className="input" min={todayInput()} value={form.deadline} onChange={set("deadline")} /></Field>
          <Field label="Required skills" htmlFor="sk" error={errors.skills} className="full" hint="Press Enter after each skill, e.g. React, Node.js, MongoDB. Used for FitLens."><TagInput id="sk" value={form.skills} onChange={(skills) => setForm({ ...form, skills })} placeholder="Add a skill" max={20} /></Field>
          <Field label="Description" htmlFor="d" error={errors.description} className="full"><textarea id="d" className="textarea" style={{ minHeight: 160 }} maxLength={6000} value={form.description} onChange={set("description")} placeholder="What will the person do? What makes the role great?" /></Field>
          <Field label="Requirements (optional bullet points)" htmlFor="rq" className="full"><TagInput id="rq" value={form.requirements} onChange={(requirements) => setForm({ ...form, requirements })} placeholder="e.g. 2+ years with Node.js" max={20} /></Field>
        </div>
        {errors.form && <div className="notice" role="alert"><Icon name="alert-triangle" size={18} />{errors.form}</div>}
        <div className="row-wrap">
          <button className={`btn btn-primary btn-lg ${busy ? "is-loading" : ""}`} disabled={busy}>{busy && <span className="spinner" />}{editing ? "Save changes" : "Publish job"}</button>
        </div>
      </form>
    </>
  );
}
