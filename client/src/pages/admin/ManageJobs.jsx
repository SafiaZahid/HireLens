import { useState } from "react";
import Icon from "../../components/ui/Icon";
import { ConfirmDialog } from "../../components/ui/Modal";
import { EmptyState, ErrorState, PageHeader, SearchBox, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { jobsApi } from "../../api/endpoints";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { useDebounced, useDocumentTitle, useLoad } from "../../utils/hooks";

export default function ManageJobs() {
  useDocumentTitle("Manage jobs");
  const toast = useToast();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const [tab, setTab] = useState("");
  const [page, setPage] = useState(1);
  const { loading, error, data, reload } = useLoad(() => jobsApi.list({ scope: "all", q: dq, status: tab, page, limit: 15, sort: "newest" }), [dq, tab, page]);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const jobs = data?.jobs || [];

  const close = async (j) => {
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
      toast.success("Job removed.");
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
      <PageHeader title="Manage jobs" subtitle="Remove spam or expired listings across the platform." />
      <div className="toolbar"><SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search jobs" />
        <Tabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} items={[{ value: "", label: "All" }, { value: "Open", label: "Open" }, { value: "Closed", label: "Closed" }]} /></div>
      {loading && !data ? <SkeletonRows /> : error ? <ErrorState message={error} onRetry={reload} /> : jobs.length === 0 ? <EmptyState icon="briefcase" title="No jobs found" /> : (
        <>
          <div className="card card-flush table-wrap">
            <table className="table">
              <thead><tr><th>Job</th><th>Company</th><th>Status</th><th>Applicants</th><th>Posted</th><th /></tr></thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j._id}>
                    <td><b>{j.title}</b><div className="faint" style={{ fontSize: 13 }}>{j.location} · {j.jobType}</div></td>
                    <td>{j.recruiter?.companyName || j.recruiter?.name}</td>
                    <td><StatusBadge status={j.isOpen ? "Open" : "Closed"} />{j.status === "Open" && !j.isOpen && <div className="faint" style={{ fontSize: 12 }}>Expired</div>}</td>
                    <td>{j.applicantCount}</td>
                    <td>{formatDate(j.createdAt)}</td>
                    <td><div className="actions">
                      <button className="btn btn-outline btn-sm" onClick={() => close(j)}>{j.status === "Open" ? "Close" : "Reopen"}</button>
                      <button className="btn btn-danger-ghost btn-sm btn-icon" onClick={() => setDel(j)} aria-label={`Delete ${j.title}`}><Icon name="trash" size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && <nav className="pager"><button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="muted">Page {data.page} of {data.pages}</span><button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></nav>}
        </>
      )}
      {del && <ConfirmDialog title="Remove this job?" message={`"${del.title}" and ${del.applicantCount} application(s) will be permanently deleted.`} confirmLabel="Remove job" busy={busy} onConfirm={remove} onClose={() => setDel(null)} />}
    </>
  );
}
