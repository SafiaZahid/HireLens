import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Modal, { ConfirmDialog } from "../components/ui/Modal";
import FitLens from "../components/FitLens";
import FileUploader from "../components/FileUploader";
import { Avatar, ErrorState, Field, PageLoader, StatusBadge } from "../components/ui";
import { applicationsApi, jobsApi, usersApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { daysLeft, formatDate } from "../utils/format";
import { useDocumentTitle, useLoad } from "../utils/hooks";

function ApplyModal({ job, onClose, onDone }) {
  const { user } = useAuth();
  const toast = useToast();
  const [resume, setResume] = useState(user.resumeUrl ? { fileId: user.resumeFileId, url: user.resumeUrl, name: user.resumeName || "Saved resume" } : null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!resume) return setError("Upload your resume (PDF or DOCX) to apply.");
    setBusy(true);
    setError("");
    try {
      await applicationsApi.apply({ job: job._id, resumeFileId: resume.fileId, coverNote: note });
      toast.success("Application submitted. Good luck!");
      onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Apply to ${job.title}`} onClose={busy ? () => {} : onClose} dismissable={!busy}
      footer={<><button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button><button className={`btn btn-primary ${busy ? "is-loading" : ""}`} onClick={submit} disabled={busy}>{busy && <span className="spinner" />}Submit application</button></>}>
      <div className="stack">
        {job.fit && <p className="muted">Your FitLens score for this role is <b>{job.fit.score}%</b> ({job.fit.verdict.toLowerCase()}).</p>}
        <FileUploader kind="resume" label="Resume (PDF or DOCX)" current={resume?.url} currentName={resume?.name}
          onUploaded={(f) => setResume(f)} onRemove={() => setResume(null)} />
        <Field label="Cover note (optional)" htmlFor="note" hint={`${note.length}/1500`}>
          <textarea id="note" className="textarea" maxLength={1500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tell the recruiter why you're a great fit..." />
        </Field>
        {error && <div className="notice" role="alert"><Icon name="alert-triangle" size={18} />{error}</div>}
      </div>
    </Modal>
  );
}

export default function JobDetails({ embedded = false }) {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { loading, error, data, reload, setData } = useLoad(() => jobsApi.get(id), [id, user?._id]);
  const [applying, setApplying] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  const [busy, setBusy] = useState(false);
  const job = data?.job;
  useDocumentTitle(job?.title);

  if (loading && !data) return <PageLoader />;
  if (error) return <div className="container" style={{ padding: "60px 0" }}><ErrorState message={error} onRetry={reload} /></div>;

  const co = job.recruiter || {};
  const dl = daysLeft(job.deadline);
  const isApplicant = user?.role === "applicant";
  const app = job.myApplication;
  const canApply = isApplicant && job.isOpen && (!app || app.status === "Withdrawn");
  const canWithdraw = app && ["Applied", "Shortlisted"].includes(app.status);

  const addSkills = async (picked) => {
    try {
      const res = await usersApi.updateMe({ skills: [...(user.skills || []), ...picked] });
      setUser(res.user);
      toast.success("Skills added to your profile.");
      await reload();
    } catch (e) {
      toast.error(e.message);
    }
  };
  const doWithdraw = async () => {
    setBusy(true);
    try {
      await applicationsApi.withdraw(app._id);
      toast.success("Application withdrawn.");
      setWithdraw(false);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const toggleSave = async () => {
    try {
      if (job.saved) await usersApi.unsave(job._id);
      else await usersApi.save(job._id);
      setData({ ...data, job: { ...job, saved: !job.saved } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className={embedded ? "" : "container"} style={embedded ? undefined : { padding: "36px 0 20px" }}>
      <Link to={embedded ? "/applicant/jobs" : "/jobs"} className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}><Icon name="arrow-left" size={16} />All jobs</Link>
      <div className="detail">
        <div className="stack" style={{ gap: 20 }}>
          <div className="card">
            <div className="row" style={{ alignItems: "flex-start" }}>
              <Avatar name={co.companyName || co.name} src={co.companyLogoUrl} size={68} square />
              <div className="grow">
                <h1 style={{ fontSize: "clamp(26px, 3.4vw, 38px)" }}>{job.title}</h1>
                <p className="muted" style={{ marginTop: 4 }}>{co.companyName || co.name}{co.companyLocation ? ` · ${co.companyLocation}` : ""}</p>
              </div>
              <StatusBadge status={job.isOpen ? "Open" : "Closed"} />
            </div>
            <div className="job-meta" style={{ marginTop: 18, fontSize: 14.5 }}>
              <span><Icon name="map-pin" size={16} />{job.location}</span>
              <span><Icon name="briefcase" size={16} />{job.jobType}</span>
              {job.salaryRange && <span><Icon name="wallet" size={16} />{job.salaryRange}</span>}
              {job.deadline && <span><Icon name="clock" size={16} />Apply by {formatDate(job.deadline)}{dl !== null && dl >= 0 ? ` (${dl} day${dl === 1 ? "" : "s"} left)` : ""}</span>}
            </div>
          </div>

          <div className="card prose">
            <h2 style={{ marginBottom: 12 }}>About the role</h2>
            <p>{job.description}</p>
            {job.requirements?.length > 0 && (<><h3 style={{ margin: "20px 0 10px" }}>Requirements</h3><ul>{job.requirements.map((r) => <li key={r}>{r}</li>)}</ul></>)}
            <h3 style={{ margin: "20px 0 10px" }}>Skills</h3>
            <div className="chips">{job.skills.map((s) => <span key={s} className="chip">{s}</span>)}</div>
          </div>

          {(co.companyAbout || co.companyWebsite) && (
            <div className="card">
              <h2 style={{ marginBottom: 10 }}>About {co.companyName || "the company"}</h2>
              {co.companyAbout && <p className="muted">{co.companyAbout}</p>}
              {co.companyWebsite && <p style={{ marginTop: 10 }}><a href={co.companyWebsite} target="_blank" rel="noreferrer"><Icon name="globe" size={15} style={{ display: "inline", verticalAlign: "-2px" }} /> {co.companyWebsite}</a></p>}
            </div>
          )}
        </div>

        <aside>
          <div className="card stack" style={{ gap: 14 }}>
            {isApplicant ? (
              <>
                {app && app.status !== "Withdrawn" ? (
                  <div className="row between"><span className="muted">Your application</span><StatusBadge status={app.status} /></div>
                ) : null}
                {canApply && <button className="btn btn-primary btn-lg btn-block" onClick={() => setApplying(true)}><Icon name="zap" size={18} />{app ? "Apply again" : "Apply now"}</button>}
                {!job.isOpen && !app && <div className="notice" style={{ margin: 0 }}><Icon name="clock" size={18} />This job is closed to new applications.</div>}
                {app && app.status !== "Withdrawn" && <Link className="btn btn-outline btn-block" to="/applicant/applications">Track in My Applications</Link>}
                {canWithdraw && <button className="btn btn-danger-ghost btn-block" onClick={() => setWithdraw(true)}>Withdraw application</button>}
                <button className="btn btn-ghost btn-block" onClick={toggleSave}><Icon name="bookmark" size={17} style={job.saved ? { fill: "currentColor", color: "var(--spark)" } : undefined} />{job.saved ? "Saved" : "Save for later"}</button>
              </>
            ) : !user ? (
              <>
                <button className="btn btn-primary btn-lg btn-block" onClick={() => navigate("/login", { state: { from: `/jobs/${job._id}` } })}>Sign in to apply</button>
                <p className="hint" style={{ textAlign: "center" }}>New here? <Link to="/register">Create a free account</Link></p>
              </>
            ) : (
              <p className="muted">You're signed in as a {user.role}. Only applicants can apply to jobs.</p>
            )}
          </div>

          {isApplicant && job.fit && <FitLens fit={job.fit} onAddSkills={addSkills} />}
          {!user && (
            <div className="lens">
              <div className="lens-eyebrow"><Icon name="sparkles" size={14} /> FitLens</div>
              <h3>See how well you fit</h3>
              <p className="muted" style={{ margin: "8px 0 16px", position: "relative", zIndex: 1 }}>Sign in as an applicant to get a transparent match score for this job, the skills you're missing, and what to learn next.</p>
              <Link to="/register" className="btn btn-spark btn-block" style={{ position: "relative", zIndex: 1 }}>Unlock my FitLens</Link>
            </div>
          )}
        </aside>
      </div>

      {applying && <ApplyModal job={job} onClose={() => setApplying(false)} onDone={() => { setApplying(false); reload(); }} />}
      {withdraw && <ConfirmDialog title="Withdraw application?" message={`Your application for ${job.title} will be withdrawn. You can apply again later while the job is open.`} confirmLabel="Withdraw" busy={busy} onConfirm={doWithdraw} onClose={() => setWithdraw(false)} />}
    </div>
  );
}
