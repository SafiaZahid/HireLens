import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import JobCard from "../components/JobCard";
import { EmptyState, ErrorState, PageHeader } from "../components/ui";
import { jobsApi, usersApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDebounced, useLoad, useDocumentTitle } from "../utils/hooks";

const TYPES = ["Full-Time", "Part-Time", "Remote", "Internship"];
const SALARY = [["", "Any salary"], ["50000", "PKR 50k+"], ["100000", "PKR 100k+"], ["200000", "PKR 200k+"], ["300000", "PKR 300k+"]];

/** Public job board AND the applicant's "Browse Jobs" (embedded) - same filters, URL-driven. */
export default function JobBoard({ embedded = false }) {
  useDocumentTitle("Find jobs");
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const isApplicant = user?.role === "applicant";
  const linkBase = embedded ? "/applicant/jobs" : "/jobs";

  const [q, setQ] = useState(params.get("q") || "");
  const [location, setLocation] = useState(params.get("location") || "");
  const dq = useDebounced(q);
  const dl = useDebounced(location);
  const jobType = params.get("jobType") || "";
  const salaryMin = params.get("salaryMin") || "";
  const sort = params.get("sort") || (isApplicant ? "fit" : "newest");
  const page = Number(params.get("page")) || 1;

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };
  useEffect(() => {
    if ((params.get("q") || "") !== dq || (params.get("location") || "") !== dl) update({ q: dq, location: dl });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq, dl]);

  const { loading, error, data, reload, setData } = useLoad(
    () => jobsApi.list({ q: dq, location: dl, jobType, salaryMin, sort, page, limit: 9 }),
    [dq, dl, jobType, salaryMin, sort, page, user?._id]
  );

  const toggleSave = async (job) => {
    try {
      if (job.saved) await usersApi.unsave(job._id);
      else await usersApi.save(job._id);
      setData({ ...data, jobs: data.jobs.map((j) => (j._id === job._id ? { ...j, saved: !job.saved } : j)) });
      toast.success(job.saved ? "Removed from saved jobs." : "Job saved.");
    } catch (e) {
      toast.error(e.message);
    }
  };

  const clear = () => { setQ(""); setLocation(""); setParams({}, { replace: true }); };
  const active = dq || dl || jobType || salaryMin;

  return (
    <div className={embedded ? "" : "container"} style={embedded ? undefined : { padding: "40px 0 20px" }}>
      <PageHeader title="Find your next role" subtitle={data ? `${data.total} open position${data.total === 1 ? "" : "s"}${isApplicant ? " · ranked by your FitLens score" : ""}` : "Search open positions"} />
      <div className="board">
        <aside className="filters card" aria-label="Filters">
          <div className="field"><label htmlFor="q">Keyword</label>
            <div className="input-icon"><Icon name="search" size={18} /><input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, skill or company" /></div></div>
          <div className="field"><label htmlFor="loc">Location</label>
            <div className="input-icon"><Icon name="map-pin" size={18} /><input id="loc" className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, or type Remote" /></div></div>
          <div className="field"><label>Job type</label>
            <div className="chips">
              {TYPES.map((t) => (
                <button key={t} type="button" className={`chip ${jobType === t ? "" : "chip-plain"}`} style={{ border: 0 }} aria-pressed={jobType === t} onClick={() => update({ jobType: jobType === t ? "" : t })}>{t}</button>
              ))}
            </div></div>
          <div className="field"><label htmlFor="sal">Minimum salary</label>
            <select id="sal" className="select" value={salaryMin} onChange={(e) => update({ salaryMin: e.target.value })}>{SALARY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="field"><label htmlFor="sort">Sort by</label>
            <select id="sort" className="select" value={sort} onChange={(e) => update({ sort: e.target.value })}>
              {isApplicant && <option value="fit">Best fit (FitLens)</option>}
              <option value="newest">Newest</option><option value="salary">Highest salary</option><option value="deadline">Closing soon</option>
            </select></div>
          {active && <button className="btn btn-ghost btn-sm" onClick={clear}><Icon name="x" size={15} />Clear filters</button>}
        </aside>

        <section aria-live="polite">
          {loading && !data ? (
            <div className="job-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 230, borderRadius: 18 }} />)}</div>
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.jobs.length === 0 ? (
            <EmptyState icon="search" title="No jobs match these filters" text="Try a broader keyword, another location or remove some filters." action={<button className="btn btn-outline" onClick={clear}>Clear filters</button>} />
          ) : (
            <>
              <div className="job-grid" style={{ opacity: loading ? 0.6 : 1, transition: "opacity .2s" }}>
                {data.jobs.map((j) => <JobCard key={j._id} job={j} linkBase={linkBase} onToggleSave={isApplicant ? toggleSave : undefined} />)}
              </div>
              {data.pages > 1 && (
                <nav className="pager" aria-label="Pagination">
                  <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}><Icon name="chevron-left" size={16} />Previous</button>
                  <span className="muted">Page {data.page} of {data.pages}</span>
                  <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => update({ page: String(page + 1) })}>Next<Icon name="chevron-right" size={16} /></button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
