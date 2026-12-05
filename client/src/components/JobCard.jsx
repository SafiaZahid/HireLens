import { Link } from "react-router-dom";
import Icon from "./ui/Icon";
import { Avatar, StatusBadge } from "./ui";
import { FitRing } from "./FitLens";
import { daysLeft } from "../utils/format";

export default function JobCard({ job, onToggleSave, linkBase = "/jobs" }) {
  const co = job.recruiter || {};
  const dl = daysLeft(job.deadline);
  const matched = new Set((job.fit?.matched || []).map((s) => s.toLowerCase()));
  const shown = (job.skills || []).slice(0, 4);
  return (
    <article className="job-card rise">
      <div className="row" style={{ alignItems: "flex-start" }}>
        <Avatar name={co.companyName || co.name} src={co.companyLogoUrl} size={52} square />
        <div className="grow">
          <h3><Link to={`${linkBase}/${job._id}`}>{job.title}</Link></h3>
          <div className="co truncate">{co.companyName || co.name}</div>
        </div>
        {job.fit ? <FitRing score={job.fit.score} size={58} /> : null}
        {onToggleSave && (
          <button className={`btn btn-ghost btn-icon btn-sm save-btn ${job.saved ? "on" : ""}`} onClick={() => onToggleSave(job)} aria-label={job.saved ? "Remove from saved jobs" : "Save job"} aria-pressed={!!job.saved}>
            <Icon name="bookmark" size={19} />
          </button>
        )}
      </div>
      <div className="job-meta">
        <span><Icon name="map-pin" size={15} />{job.location}</span>
        <span><Icon name="briefcase" size={15} />{job.jobType}</span>
        {job.salaryRange && <span><Icon name="wallet" size={15} />{job.salaryRange}</span>}
      </div>
      <div className="chips">
        {shown.map((s) => (
          <span key={s} className={`chip ${job.fit ? (matched.has(s.toLowerCase()) ? "chip-good" : "chip-miss") : "chip-plain"}`}>{s}</span>
        ))}
        {job.skills?.length > 4 && <span className="chip chip-plain">+{job.skills.length - 4}</span>}
      </div>
      <div className="foot">
        <span className="faint" style={{ fontSize: 13 }}>
          {!job.isOpen ? "Closed" : dl === null ? "Open until filled" : dl <= 0 ? "Closes today" : `${dl} day${dl > 1 ? "s" : ""} left`}
        </span>
        {job.myApplication ? <StatusBadge status={job.myApplication.status} /> : job.fit ? <span className="faint" style={{ fontSize: 13, fontWeight: 650 }}>{job.fit.verdict}</span> : null}
      </div>
    </article>
  );
}
