import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import JobCard from "../../components/JobCard";
import TipOfTheDay from "../../components/TipOfTheDay";
import { EmptyState, ErrorState, PageHeader, SkeletonCards, StatCard } from "../../components/ui";
import { interviewsApi, jobsApi, statsApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function ApplicantOverview() {
  useDocumentTitle("Dashboard");
  const { user } = useAuth();
  const stats = useLoad(() => statsApi.get(), []);
  const insights = useLoad(() => jobsApi.insights(), [user.skills?.length]);
  const next = useLoad(() => interviewsApi.list({ upcoming: "true" }), []);
  const s = stats.data?.stats;
  const upcoming = next.data?.interviews?.[0];
  const missingProfile = !user.resumeUrl || !(user.skills?.length > 0) || !user.location;

  return (
    <>
      <PageHeader title="Your career pulse" subtitle="Where you stand, what fits you best, and what to learn next." actions={<Link to="/applicant/jobs" className="btn btn-primary"><Icon name="search" size={17} />Browse jobs</Link>} />

      {missingProfile && (
        <div className="notice"><Icon name="sparkles" size={20} /><div className="grow">Complete your profile to sharpen your FitLens scores: {[!user.skills?.length && "add skills", !user.location && "set your location", !user.resumeUrl && "upload a resume"].filter(Boolean).join(", ")}.</div><Link to="/applicant/profile" className="btn btn-sm btn-outline">Complete profile</Link></div>
      )}

      {stats.loading ? <SkeletonCards n={4} /> : s && (
        <div className="stat-grid">
          <StatCard icon="clipboard" label="Applications" value={s.applications} delay={0} />
          <StatCard icon="check-circle" label="Shortlisted" value={s.shortlisted} tone="warn" delay={1} />
          <StatCard icon="calendar" label="Upcoming interviews" value={s.upcomingInterviews} tone="spark" delay={2} />
          <StatCard icon="bookmark" label="Saved jobs" value={s.saved} tone="good" delay={3} />
        </div>
      )}

      {upcoming && (
        <div className="card row" style={{ marginBottom: 24, borderColor: "var(--spark)" }}>
          <span className="stat-ic tone-spark"><Icon name="calendar" size={22} /></span>
          <div className="grow"><b>Next interview: {upcoming.job?.title}</b><div className="muted">{formatDateTime(upcoming.scheduledDate)} · {upcoming.mode}</div></div>
          <Link to="/applicant/interviews" className="btn btn-outline btn-sm">View details</Link>
        </div>
      )}

      <div className="split">
        <section>
          <div className="section-title"><h2>Best matches for you</h2><Link to="/applicant/jobs">See all</Link></div>
          {insights.loading ? <div className="skeleton" style={{ height: 240, borderRadius: 18 }} /> : insights.error ? <ErrorState message={insights.error} onRetry={insights.reload} /> :
            insights.data.topMatches.length === 0 ? <EmptyState icon="briefcase" title="No new matches" text="You've applied to everything open, or no jobs are posted yet." /> : (
              <div className="stack">{insights.data.topMatches.slice(0, 3).map((j) => <JobCard key={j._id} job={j} linkBase="/applicant/jobs" />)}</div>
            )}
        </section>
        <section className="card">
          <div className="lens-eyebrow" style={{ color: "var(--spark-ink)" }}><Icon name="trending-up" size={15} /> Skill gap radar</div>
          <h3 style={{ margin: "6px 0 4px" }}>Skills the market wants</h3>
          <p className="muted" style={{ fontSize: 13.5, marginBottom: 16 }}>Most requested skills across open jobs that aren't on your profile yet.</p>
          {insights.data?.skillGaps?.length ? (
            <div className="funnel">
              {insights.data.skillGaps.map((g) => (
                <div className="funnel-row" key={g.skill} style={{ gridTemplateColumns: "110px 1fr 70px" }}>
                  <span className="truncate">{g.skill}</span>
                  <span className="track"><span className="fill" style={{ width: `${(g.jobs / insights.data.openJobs) * 100}%`, background: "var(--spark)" }} /></span>
                  <span className="faint" style={{ fontSize: 12.5 }}>{g.jobs} jobs</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">{insights.loading ? "Analysing open jobs..." : "No gaps found. Your skills cover the market."}</p>}
          <Link to="/applicant/profile" className="btn btn-outline btn-sm" style={{ marginTop: 18 }}>Update my skills</Link>
        </section>
        <div style={{ gridColumn: "2" }}><TipOfTheDay compact /></div>
      </div>
    </>
  );
}
