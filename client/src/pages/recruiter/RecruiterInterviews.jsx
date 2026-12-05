import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import Modal, { ConfirmDialog } from "../../components/ui/Modal";
import ScheduleModal from "../../components/ScheduleModal";
import { Avatar, EmptyState, ErrorState, Field, PageHeader, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { interviewsApi } from "../../api/endpoints";
import { useToast } from "../../context/ToastContext";
import { formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function RecruiterInterviews() {
  useDocumentTitle("Interviews");
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => interviewsApi.list(), []);
  const [tab, setTab] = useState("Scheduled");
  const [resched, setResched] = useState(null);
  const [complete, setComplete] = useState(null);
  const [outcome, setOutcome] = useState("");
  const [cancel, setCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const all = data?.interviews || [];
  const by = (s) => all.filter((i) => i.status === s);
  const shown = by(tab);

  const run = async (id, body, done) => {
    setBusy(true);
    try {
      const res = await interviewsApi.update(id, body);
      toast.success(res.message);
      done();
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Interview scheduler" subtitle="Track scheduled interviews and record the outcome."
        actions={<Link to="/recruiter/applicants" className="btn btn-outline"><Icon name="users" size={16} />Schedule from applicants</Link>} />
      <div className="toolbar"><Tabs value={tab} onChange={setTab} items={["Scheduled", "Completed", "Cancelled"].map((s) => ({ value: s, label: s, count: by(s).length }))} /></div>
      {loading ? <SkeletonRows /> : error ? <ErrorState message={error} onRetry={reload} /> : shown.length === 0 ? (
        <EmptyState icon="calendar" title={`No ${tab.toLowerCase()} interviews`} text="Shortlist a candidate, then schedule an interview from the Applicants page." />
      ) : (
        <div className="card card-flush table-wrap">
          <table className="table">
            <thead><tr><th>Candidate</th><th>Job</th><th>When</th><th>Mode</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i._id}>
                  <td><div className="cell-user"><Avatar name={i.applicant?.name} src={i.applicant?.profileImageUrl} size={40} /><div><b>{i.applicant?.name}</b><small>{i.applicant?.email}</small></div></div></td>
                  <td>{i.job?.title}</td>
                  <td className="nowrap"><b>{formatDateTime(i.scheduledDate)}</b></td>
                  <td>{i.mode}{i.meetingLinkOrLocation && <div className="truncate faint" style={{ maxWidth: 200, fontSize: 12.5 }}>{i.mode === "Online" ? <a href={i.meetingLinkOrLocation} target="_blank" rel="noreferrer">{i.meetingLinkOrLocation}</a> : i.meetingLinkOrLocation}</div>}</td>
                  <td><StatusBadge status={i.status} />{i.application?.status && i.status === "Completed" && <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>Candidate: {i.application.status}</div>}</td>
                  <td><div className="actions">
                    {i.status === "Scheduled" && (<>
                      <button className="btn btn-outline btn-sm" onClick={() => setResched(i)}>Reschedule</button>
                      <button className="btn btn-primary btn-sm" onClick={() => { setOutcome(""); setComplete(i); }}>Complete</button>
                      <button className="btn btn-danger-ghost btn-sm" onClick={() => setCancel(i)}>Cancel</button>
                    </>)}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {resched && <ScheduleModal interview={resched} onClose={() => setResched(null)} onDone={() => { setResched(null); reload(); }} />}
      {complete && (
        <Modal size="sm" title="Complete interview" onClose={() => !busy && setComplete(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setComplete(null)} disabled={busy}>Back</button><button className={`btn btn-primary ${busy ? "is-loading" : ""}`} disabled={busy} onClick={() => run(complete._id, { status: "Completed", outcome: outcome || undefined }, () => setComplete(null))}>{busy && <span className="spinner" />}Mark completed</button></>}>
          <Field label={`Outcome for ${complete.applicant?.name}`} htmlFor="oc" hint="You can also decide later from the Applicants page.">
            <select id="oc" className="select" value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="">Decide later</option><option value="Hired">Hire candidate</option><option value="Rejected">Reject candidate</option></select>
          </Field>
        </Modal>
      )}
      {cancel && <ConfirmDialog title="Cancel this interview?" message={`${cancel.applicant?.name} will be notified and moved back to Shortlisted.`} confirmLabel="Cancel interview" busy={busy} onConfirm={() => run(cancel._id, { status: "Cancelled" }, () => setCancel(null))} onClose={() => setCancel(null)} />}
    </>
  );
}
