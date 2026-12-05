import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import { ErrorState, PageHeader, SkeletonCards, StatCard } from "../../components/ui";
import { statsApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export const Trend = ({ trend }) => {
  const max = Math.max(1, ...trend.map((t) => t.count));
  return <div className="bars" role="img" aria-label="Applications over the last 14 days">{trend.map((t) => <span key={t.date} data-tip={`${t.date}: ${t.count}`} style={{ height: `${Math.max(4, (t.count / max) * 100)}%` }} />)}</div>;
};
export const Funnel = ({ byStatus, order = ["Applied", "Shortlisted", "Interview Scheduled", "Hired", "Rejected"] }) => {
  const max = Math.max(1, ...order.map((s) => byStatus[s] || 0));
  return <div className="funnel">{order.map((s) => <div className="funnel-row" key={s}><span>{s}</span><span className="track"><span className="fill" style={{ width: `${((byStatus[s] || 0) / max) * 100}%` }} /></span><span>{byStatus[s] || 0}</span></div>)}</div>;
};

export default function RecruiterOverview() {
  useDocumentTitle("Dashboard");
  const { user } = useAuth();
  const { loading, error, data, reload } = useLoad(() => statsApi.get(), []);
  const s = data?.stats;
  return (
    <>
      <PageHeader title={user.companyName || "Recruiter dashboard"} subtitle="Your hiring pipeline at a glance." actions={<Link to="/recruiter/jobs/new" className="btn btn-primary"><Icon name="plus" size={17} />Post a job</Link>} />
      {!user.isVerified && <div className="notice"><Icon name="shield" size={20} /><div>Your recruiter account is awaiting admin verification. You can complete your company profile now and post jobs as soon as it's verified.</div></div>}
      {loading ? <SkeletonCards n={5} /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          <div className="stat-grid">
            <StatCard icon="briefcase" label="Open jobs" value={s.openJobs} hint={`${s.totalJobs} total`} delay={0} />
            <StatCard icon="users" label="Applicants" value={s.applicants} tone="spark" delay={1} />
            <StatCard icon="clock" label="Awaiting review" value={s.newApplicants} tone="warn" delay={2} />
            <StatCard icon="check-circle" label="Shortlisted" value={s.shortlisted} tone="good" delay={3} />
            <StatCard icon="calendar" label="Upcoming interviews" value={s.upcomingInterviews} delay={4} />
          </div>
          <div className="split">
            <section className="card"><div className="section-title"><h2>Applications, last 14 days</h2></div><Trend trend={data.trend} /></section>
            <section className="card"><div className="section-title"><h2>Pipeline</h2><Link to="/recruiter/applicants">Review</Link></div><Funnel byStatus={data.byStatus} /></section>
          </div>
        </>
      )}
    </>
  );
}
