import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import Modal, { ConfirmDialog } from "../../components/ui/Modal";
import FitLens, { FitRing } from "../../components/FitLens";
import ResumeModal from "../../components/ResumeModal";
import ScheduleModal from "../../components/ScheduleModal";
import { Avatar, EmptyState, ErrorState, PageHeader, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { applicationsApi, jobsApi } from "../../api/endpoints";
import { download } from "../../api/client";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function Applicants() {
  useDocumentTitle("Applicants");
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const jobId = params.get("job") || "";
  const [tab, setTab] = useState("all");
  const [resume, setResume] = useState(null);
  const [lens, setLens] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [reject, setReject] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [exporting, setExporting] = useState(false);

  const jobs = useLoad(() => jobsApi.list({ scope: "mine", limit: 50 }), []);
  const { loading, error, data, reload } = useLoad(() => applicationsApi.list({ job: jobId, sort: "fit" }), [jobId]);
  const apps = data?.applications || [];
  const count = (s) => apps.filter((a) => a.status === s).length;
  const shown = tab === "all" ? apps : apps.filter((a) => a.status === tab);

  const move = async (a, status) => {
    setBusyId(a._id);
    try {
      const res = await applicationsApi.setStatus(a._id, status);
      toast.success(res.message);
      setReject(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId("");
    }
  };
  const exportCsv = async () => {
    setExporting(true);
    try {
      await download("/applications/export", { job: jobId }, "shortlisted-candidates.csv");
      toast.success("CSV downloaded.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PageHeader title="Applicants" subtitle="Ranked by FitLens. Review resumes, shortlist and schedule interviews."
        actions={<button className={`btn btn-outline ${exporting ? "is-loading" : ""}`} onClick={exportCsv} disabled={exporting}><Icon name="download" size={16} />Export shortlisted (CSV)</button>} />
      <div className="toolbar">
        <select className="select" aria-label="Filter by job" value={jobId} onChange={(e) => setParams(e.target.value ? { job: e.target.value } : {})} style={{ minWidth: 240 }}>
          <option value="">All my jobs</option>
          {(jobs.data?.jobs || []).map((j) => <option key={j._id} value={j._id}>{j.title}</option>)}
        </select>
        <Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All", count: apps.length }, { value: "Applied", label: "New", count: count("Applied") }, { value: "Shortlisted", label: "Shortlisted", count: count("Shortlisted") }, { value: "Interview Scheduled", label: "Interview", count: count("Interview Scheduled") }, { value: "Hired", label: "Hired", count: count("Hired") }, { value: "Rejected", label: "Rejected", count: count("Rejected") }]} />
      </div>

      {loading ? <SkeletonRows /> : error ? <ErrorState message={error} onRetry={reload} /> : shown.length === 0 ? (
        <EmptyState icon="users" title="No applicants here" text="Applications will appear as soon as candidates apply to your jobs." action={<Link className="btn btn-outline" to="/recruiter/jobs">View my jobs</Link>} />
      ) : (
        <div className="card card-flush table-wrap">
          <table className="table">
            <thead><tr><th>Candidate</th><th>FitLens</th><th>Job</th><th>Status</th><th>Applied</th><th /></tr></thead>
            <tbody>
              {shown.map((a, i) => (
                <tr key={a._id}>
                  <td><div className="cell-user"><Avatar name={a.applicant?.name} src={a.applicant?.profileImageUrl} size={40} /><div><b>{a.applicant?.name}</b><small>{a.applicant?.email}</small></div></div></td>
                  <td>{a.fit && <button className="row" style={{ background: "none", border: 0, padding: 0, gap: 10 }} onClick={() => setLens(a)} aria-label={`View FitLens for ${a.applicant?.name}`}>
                    <FitRing score={a.fit.score} size={46} />
                    <span style={{ textAlign: "left", fontSize: 12.5 }}>{i === 0 && tab === "all" && a.status === "Applied" && <span className="fit-pill" style={{ marginBottom: 2 }}>Top match</span>}<div className="faint">{a.fit.matched.length}/{a.fit.totalSkills} skills</div></span>
                  </button>}</td>
                  <td>{a.job?.title}</td>
                  <td><StatusBadge status={a.status} />{a.interview?.status === "Scheduled" && <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>{formatDateTime(a.interview.scheduledDate)}</div>}</td>
                  <td>{formatDate(a.appliedAt)}</td>
                  <td><div className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setResume(a)}><Icon name="eye" size={15} />Resume</button>
                    {a.status === "Applied" && <button className="btn btn-primary btn-sm" disabled={busyId === a._id} onClick={() => move(a, "Shortlisted")}>Shortlist</button>}
                    {a.status === "Shortlisted" && <button className="btn btn-spark btn-sm" onClick={() => setSchedule(a)}><Icon name="calendar" size={15} />Schedule</button>}
                    {["Shortlisted", "Interview Scheduled"].includes(a.status) && <button className="btn btn-outline btn-sm" disabled={busyId === a._id} onClick={() => move(a, "Hired")}>Hire</button>}
                    {["Applied", "Shortlisted", "Interview Scheduled"].includes(a.status) && <button className="btn btn-danger-ghost btn-sm" onClick={() => setReject(a)}>Reject</button>}
                    {a.status === "Rejected" && <button className="btn btn-outline btn-sm" disabled={busyId === a._id} onClick={() => move(a, "Shortlisted")}>Reconsider</button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {resume && <ResumeModal url={resume.resumeUrl} name={`${resume.applicant?.name} - resume`} onClose={() => setResume(null)} />}
      {lens && (
        <Modal title={lens.applicant?.name} size="lg" onClose={() => setLens(null)}>
          <div className="stack">
            {lens.fit && <FitLens fit={lens.fit} canEdit={false} title="FitLens" subject={lens.applicant?.name?.split(" ")[0]} />}
            <dl className="kv">
              <dt>Email</dt><dd>{lens.applicant?.email}</dd>
              {lens.applicant?.phone && (<><dt>Phone</dt><dd>{lens.applicant.phone}</dd></>)}
              {lens.applicant?.location && (<><dt>Location</dt><dd>{lens.applicant.location}</dd></>)}
              {lens.applicant?.headline && (<><dt>Headline</dt><dd>{lens.applicant.headline}</dd></>)}
              <dt>Cover note</dt><dd>{lens.coverNote || <span className="faint">None provided</span>}</dd>
            </dl>
          </div>
        </Modal>
      )}
      {schedule && <ScheduleModal application={schedule} onClose={() => setSchedule(null)} onDone={() => { setSchedule(null); reload(); }} />}
      {reject && <ConfirmDialog title="Reject this candidate?" message={`${reject.applicant?.name} will be notified that their application for ${reject.job?.title} was not taken forward.`} confirmLabel="Reject" busy={busyId === reject._id} onConfirm={() => move(reject, "Rejected")} onClose={() => setReject(null)} />}
    </>
  );
}
