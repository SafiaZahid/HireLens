import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import { ConfirmDialog } from "../../components/ui/Modal";
import { Avatar, EmptyState, ErrorState, PageHeader, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { applicationsApi } from "../../api/endpoints";
import { useToast } from "../../context/ToastContext";
import { formatDate, formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

const STEPS = ["Applied", "Shortlisted", "Interview", "Decision"];
const IDX = { Applied: 0, Shortlisted: 1, "Interview Scheduled": 2, Hired: 3, Rejected: 3 };

/** Application journey: a live tracker built from the application's status history. */
function Journey({ app }) {
  if (app.status === "Withdrawn") return null;
  const reached = Math.max(0, ...app.history.filter((h) => h.status !== "Rejected" && IDX[h.status] !== undefined).map((h) => IDX[h.status]));
  const cur = IDX[app.status];
  return (
    <div className="journey" aria-label={`Application journey: ${app.status}`}>
      {STEPS.map((label, i) => {
        let cls = "";
        let text = label;
        if (app.status === "Rejected") {
          if (i <= reached && i < 3) cls = "done";
          else if (i === 3) { cls = "bad"; text = "Rejected"; }
        } else if (app.status === "Hired") {
          cls = "done";
          if (i === 3) text = "Hired";
        } else if (i < cur) cls = "done";
        else if (i === cur) cls = "current";
        return (
          <div key={label} className={`j-step ${cls}`}>
            <span className="j-dot">{cls === "done" && <Icon name="check" size={14} strokeWidth={3} />}{cls === "bad" && <Icon name="x" size={14} strokeWidth={3} />}</span>
            {text}
          </div>
        );
      })}
    </div>
  );
}

export default function MyApplications() {
  useDocumentTitle("My applications");
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => applicationsApi.list(), []);
  const [tab, setTab] = useState("all");
  const [withdraw, setWithdraw] = useState(null);
  const [open, setOpen] = useState({});
  const [busy, setBusy] = useState(false);

  const apps = data?.applications || [];
  const groups = {
    all: apps,
    active: apps.filter((a) => ["Applied", "Shortlisted", "Interview Scheduled"].includes(a.status)),
    done: apps.filter((a) => ["Hired", "Rejected", "Withdrawn"].includes(a.status)),
  };
  const shown = groups[tab];

  const doWithdraw = async () => {
    setBusy(true);
    try {
      await applicationsApi.withdraw(withdraw._id);
      toast.success("Application withdrawn.");
      setWithdraw(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My applications" subtitle="Follow each application from Applied to the final decision."
        actions={<Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All", count: groups.all.length }, { value: "active", label: "In progress", count: groups.active.length }, { value: "done", label: "Closed", count: groups.done.length }]} />} />
      {loading ? <SkeletonRows n={3} h={170} /> : error ? <ErrorState message={error} onRetry={reload} /> : shown.length === 0 ? (
        <EmptyState icon="clipboard" title="No applications here" text="Apply to a job and its progress will show up here." action={<Link className="btn btn-primary" to="/applicant/jobs">Browse jobs</Link>} />
      ) : shown.map((a) => {
        const co = a.job?.recruiter || {};
        const iv = a.interview && a.interview.status === "Scheduled" ? a.interview : null;
        const canWithdraw = ["Applied", "Shortlisted"].includes(a.status);
        return (
          <article key={a._id} className="card app-card rise">
            <div className="row" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
              <Avatar name={co.companyName} src={co.companyLogoUrl} size={50} square />
              <div className="grow">
                <h3><Link to={`/applicant/jobs/${a.job?._id}`} style={{ color: "var(--ink)" }}>{a.job?.title || "Job removed"}</Link></h3>
                <p className="muted">{co.companyName} · applied {formatDate(a.appliedAt)}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <Journey app={a} />
            {iv && (
              <div className="notice info" style={{ margin: 0 }}>
                <Icon name="calendar" size={20} />
                <div className="grow">
                  <b>{iv.mode} interview · {formatDateTime(iv.scheduledDate)}</b>
                  <div style={{ fontWeight: 500 }}>{iv.meetingLinkOrLocation && (iv.mode === "Online" ? <a href={iv.meetingLinkOrLocation} target="_blank" rel="noreferrer">{iv.meetingLinkOrLocation}</a> : iv.meetingLinkOrLocation)}{iv.notes ? ` · ${iv.notes}` : ""}</div>
                </div>
              </div>
            )}
            <div className="row-wrap">
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen({ ...open, [a._id]: !open[a._id] })}><Icon name={open[a._id] ? "chevron-down" : "chevron-right"} size={16} />History</button>
              <a className="btn btn-ghost btn-sm" href={a.resumeUrl} target="_blank" rel="noreferrer"><Icon name="file-text" size={16} />Resume sent</a>
              <span className="grow" />
              {canWithdraw && <button className="btn btn-danger-ghost btn-sm" onClick={() => setWithdraw(a)}>Withdraw</button>}
              {a.status === "Withdrawn" && a.job && <Link className="btn btn-outline btn-sm" to={`/applicant/jobs/${a.job._id}`}><Icon name="repeat" size={15} />Re-apply</Link>}
            </div>
            {open[a._id] && <div className="history">{[...a.history].reverse().map((h, i) => <div key={i}><span><b>{h.status}</b>{h.note ? ` · ${h.note}` : ""}</span><span className="faint">{formatDateTime(h.at)}</span></div>)}</div>}
          </article>
        );
      })}
      {withdraw && <ConfirmDialog title="Withdraw application?" message={`Withdraw your application for ${withdraw.job?.title}? You can only withdraw before the interview or final decision, and you may re-apply later while the job is open.`} confirmLabel="Withdraw" busy={busy} onConfirm={doWithdraw} onClose={() => setWithdraw(null)} />}
    </>
  );
}
