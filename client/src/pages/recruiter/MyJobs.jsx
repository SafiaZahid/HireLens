import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import { ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageHeader, SearchBox, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { jobsApi } from "../../api/endpoints";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function MyJobs() {
  useDocumentTitle("My jobs");
  const toast = useToast();
  const { loading, error, data, reload } = useLoad(() => jobsApi.list({ scope: "mine", limit: 50 }), []);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("all");
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const jobs = data?.jobs || [];
  const open = jobs.filter((j) => j.isOpen);
  const closed = jobs.filter((j) => !j.isOpen);
  const shown = (tab === "open" ? open : tab === "closed" ? closed : jobs).filter((j) => j.title.toLowerCase().includes(q.toLowerCase()));

  const toggle = async (j) => {
    try {
      const res = await jobsApi.update(j._id, { status: j.status === "Open" ? "Closed" : "Open" });
      toast.success(res.message);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await jobsApi.remove(del._id);
      toast.success("Job deleted.");
      setDel(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My jobs" subtitle="Edit, close or remove your postings." actions={<Link to="/recruiter/jobs/new" className="btn btn-primary"><Icon name="plus" size={17} />Post a job</Link>} />
      <div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search your jobs" /><Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All", count: jobs.length }, { value: "open", label: "Open", count: open.length }, { value: "closed", label: "Closed", count: closed.length }]} /></div>
      {loading ? <SkeletonRows /> : error ? <ErrorState message={error} onRetry={reload} /> : shown.length === 0 ? (
        <EmptyState icon="briefcase" title="No jobs found" text="Post your first job to start receiving applications." action={<Link to="/recruiter/jobs/new" className="btn btn-primary">Post a job</Link>} />
      ) : (
        <div className="card card-flush table-wrap">
          <table className="table">
            <thead><tr><th>Job</th><th>Status</th><th>Type</th><th>Applicants</th><th>Deadline</th><th /></tr></thead>
            <tbody>
              {shown.map((j) => (
                <tr key={j._id}>
                  <td><b>{j.title}</b><div className="faint" style={{ fontSize: 13 }}>{j.location}</div></td>
                  <td><StatusBadge status={j.isOpen ? "Open" : "Closed"} /></td>
                  <td>{j.jobType}</td>
                  <td><Link to={`/recruiter/applicants?job=${j._id}`}><b>{j.applicantCount}</b> view</Link></td>
                  <td>{j.deadline ? formatDate(j.deadline) : "None"}</td>
                  <td><div className="actions">
                    <Link className="btn btn-ghost btn-sm" to={`/recruiter/jobs/${j._id}/edit`}><Icon name="edit" size={15} />Edit</Link>
                    <button className="btn btn-outline btn-sm" onClick={() => toggle(j)}>{j.status === "Open" ? "Close" : "Reopen"}</button>
                    <button className="btn btn-danger-ghost btn-sm btn-icon" onClick={() => setDel(j)} aria-label={`Delete ${j.title}`}><Icon name="trash" size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {del && <ConfirmDialog title="Delete this job?" message={`"${del.title}" and all ${del.applicantCount} application(s) and interviews attached to it will be permanently deleted.`} confirmLabel="Delete job" busy={busy} onConfirm={remove} onClose={() => setDel(null)} />}
    </>
  );
}
