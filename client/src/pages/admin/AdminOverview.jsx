import { Link } from "react-router-dom";
import { ErrorState, PageHeader, SkeletonCards, StatCard, StatusBadge } from "../../components/ui";
import { Funnel, Trend } from "../recruiter/RecruiterOverview";
import { statsApi } from "../../api/endpoints";
import { formatDate } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function AdminOverview() {
  useDocumentTitle("Overview");
  const { loading, error, data, reload } = useLoad(() => statsApi.get(), []);
  const s = data?.stats;
  return (
    <>
      <PageHeader title="Platform overview" subtitle="Users, jobs and hiring activity across HireLens." />
      {loading ? <SkeletonCards n={6} /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          {s.pendingRecruiters > 0 && <div className="notice"><b>{s.pendingRecruiters} recruiter{s.pendingRecruiters > 1 ? "s" : ""} awaiting verification.</b><Link to="/admin/users?status=unverified">Review now</Link></div>}
          <div className="stat-grid">
            <StatCard icon="users" label="Total users" value={s.users} delay={0} />
            <StatCard icon="building" label="Recruiters" value={s.recruiters} tone="spark" delay={1} />
            <StatCard icon="user" label="Applicants" value={s.applicants} tone="good" delay={2} />
            <StatCard icon="briefcase" label="Active jobs" value={s.activeJobs} hint={`${s.totalJobs} total`} delay={3} />
            <StatCard icon="clipboard" label="Applications" value={s.applications} tone="warn" delay={4} />
            <StatCard icon="calendar" label="Scheduled interviews" value={s.scheduledInterviews} tone="spark" delay={5} />
          </div>
          <div className="split">
            <section className="card"><div className="section-title"><h2>Applications, last 14 days</h2></div><Trend trend={data.trend} /></section>
            <section className="card"><div className="section-title"><h2>Pipeline</h2></div><Funnel byStatus={data.byStatus} order={["Applied", "Shortlisted", "Interview Scheduled", "Hired", "Rejected", "Withdrawn"]} /></section>
          </div>
          <section className="card" style={{ marginTop: 20 }}>
            <div className="section-title"><h2>Newest members</h2><Link to="/admin/users">Manage users</Link></div>
            <div className="table-wrap"><table className="table"><tbody>
              {data.recentUsers.map((u) => <tr key={u._id}><td><b>{u.name}</b><div className="faint" style={{ fontSize: 13 }}>{u.email}</div></td><td style={{ textTransform: "capitalize" }}>{u.role}</td><td>{u.role === "recruiter" && <StatusBadge status={u.isVerified ? "Open" : "Applied"} />}</td><td>{formatDate(u.createdAt)}</td></tr>)}
            </tbody></table></div>
          </section>
        </>
      )}
    </>
  );
}
