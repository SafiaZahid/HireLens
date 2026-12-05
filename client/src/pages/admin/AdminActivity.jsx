import { useState } from "react";
import { Avatar, EmptyState, ErrorState, PageHeader, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { applicationsApi, interviewsApi } from "../../api/endpoints";
import { formatDate, formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function AdminActivity() {
  useDocumentTitle("Applications & interviews");
  const [tab, setTab] = useState("applications");
  const apps = useLoad(() => applicationsApi.list(), []);
  const ivs = useLoad(() => interviewsApi.list(), []);
  const cur = tab === "applications" ? apps : ivs;
  const rows = tab === "applications" ? apps.data?.applications : ivs.data?.interviews;
  return (
    <>
      <PageHeader title="Applications & interviews" subtitle="Everything happening across the platform." actions={<Tabs value={tab} onChange={setTab} items={[{ value: "applications", label: "Applications", count: apps.data?.count }, { value: "interviews", label: "Interviews", count: ivs.data?.count }]} />} />
      {cur.loading ? <SkeletonRows /> : cur.error ? <ErrorState message={cur.error} onRetry={cur.reload} /> : !rows?.length ? <EmptyState icon="layers" title="Nothing here yet" /> : (
        <div className="card card-flush table-wrap">
          {tab === "applications" ? (
            <table className="table"><thead><tr><th>Applicant</th><th>Job</th><th>Company</th><th>Status</th><th>Applied</th></tr></thead><tbody>
              {rows.map((a) => <tr key={a._id}><td><div className="cell-user"><Avatar name={a.applicant?.name} src={a.applicant?.profileImageUrl} size={36} /><div><b>{a.applicant?.name}</b><small>{a.applicant?.email}</small></div></div></td><td>{a.job?.title}</td><td>{a.job?.recruiter?.companyName}</td><td><StatusBadge status={a.status} /></td><td>{formatDate(a.appliedAt)}</td></tr>)}
            </tbody></table>
          ) : (
            <table className="table"><thead><tr><th>Candidate</th><th>Job</th><th>Recruiter</th><th>When</th><th>Mode</th><th>Status</th></tr></thead><tbody>
              {rows.map((i) => <tr key={i._id}><td><b>{i.applicant?.name}</b></td><td>{i.job?.title}</td><td>{i.recruiter?.companyName || i.recruiter?.name}</td><td className="nowrap">{formatDateTime(i.scheduledDate)}</td><td>{i.mode}</td><td><StatusBadge status={i.status} /></td></tr>)}
            </tbody></table>
          )}
        </div>
      )}
    </>
  );
}
