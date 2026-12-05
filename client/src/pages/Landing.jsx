import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import JobCard from "../components/JobCard";
import { FitRing } from "../components/FitLens";
import TipOfTheDay from "../components/TipOfTheDay";
import { jobsApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useLoad, useDocumentTitle } from "../utils/hooks";

const TICKER = ["React Developer", "Product Designer", "DevOps Engineer", "Data Analyst", "QA Automation", "Node.js Engineer", "UX Researcher", "Technical Writer", "Cloud Architect", "Frontend Intern"];
const STEPS = [
  { icon: "user", title: "Build your profile", text: "Add your skills, location and resume once. That's all HireLens needs to score every job." },
  { icon: "target", title: "See your FitLens", text: "Every job shows a transparent match score: what you have, what's missing, and why." },
  { icon: "zap", title: "Apply in one click", text: "Apply with your saved resume. Duplicate applications and closed jobs are blocked for you." },
  { icon: "trending-up", title: "Track to the offer", text: "Follow a live journey from Applied to Hired and see interview details the moment they're set." },
];

export default function Landing() {
  useDocumentTitle("See your fit before you apply");
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");
  const { data } = useLoad(() => jobsApi.list({ limit: 6, sort: "newest" }), [user?._id]);
  const jobs = data?.jobs || [];
  const companies = [...new Set(jobs.map((j) => j.recruiter?.companyName).filter(Boolean))];

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (loc.trim()) p.set("location", loc.trim());
    navigate(`${user?.role === "applicant" ? "/applicant/jobs" : "/jobs"}?${p}`);
  };

  return (
    <main>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow"><i>NEW</i> FitLens: a match score you can actually understand</span>
            <h1>Know your <span className="lens-word">fit</span><br />before you apply.</h1>
            <p className="lead">HireLens scores every job against your skills, location and readiness, and tells you exactly what to learn to land it. Recruiters get applicants ranked the same way.</p>
            <form className="search-bar" onSubmit={search} role="search">
              <div className="input-icon"><Icon name="search" size={18} /><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title or skill" aria-label="Job title or skill" /></div>
              <div className="input-icon"><Icon name="map-pin" size={18} /><input className="input" value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Location" aria-label="Location" /></div>
              <button className="btn btn-primary" style={{ minHeight: 48 }}>Search</button>
            </form>
            <div className="hero-tags"><span>Popular:</span>{["React", "Node.js", "Remote", "Internship"].map((t) => <Link key={t} to={`/jobs?q=${t}`}>{t}</Link>)}</div>
          </div>

          <div style={{ position: "relative" }} aria-hidden="true">
            <div className="demo-card">
              <div className="row" style={{ marginBottom: 18 }}>
                <span className="avatar square" style={{ "--s": "48px" }}>NB</span>
                <div className="grow"><b style={{ fontFamily: "var(--font-display)", fontSize: 18 }}>MERN Stack Developer</b><div className="muted" style={{ fontSize: 13.5 }}>NexaByte · Karachi · Full-Time</div></div>
              </div>
              <div className="lens" style={{ padding: 18 }}>
                <div className="lens-head"><FitRing score={83} size={78} /><div><div className="lens-eyebrow"><Icon name="sparkles" size={14} />FitLens</div><h3 style={{ fontSize: 20 }}>Strong fit</h3></div></div>
                <div className="lens-title">Matched</div>
                <div className="chips">{["React", "Node.js", "Express", "Git"].map((s) => <span key={s} className="chip chip-good"><Icon name="check" size={12} />{s}</span>)}</div>
                <div className="lens-title">Learn this to reach 100%</div>
                <div className="chips"><span className="chip chip-miss chip-btn"><Icon name="plus" size={12} />MongoDB <b className="gain">+14</b></span></div>
              </div>
            </div>
            <div className="float-chip a"><Icon name="check-circle" size={20} style={{ color: "var(--good)" }} />Shortlisted</div>
            <div className="float-chip b"><Icon name="calendar" size={20} style={{ color: "var(--spark)" }} />Interview · Tue 3 PM</div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true"><div className="marquee-track">{[...TICKER, ...TICKER].map((t, i) => <span key={i}>{t}</span>)}</div></div>

      <section className="section" id="fitlens">
        <div className="container">
          <div className="section-head"><span className="kicker">The signature feature</span><h2>A match score with nothing to hide.</h2><p>No black box. Your FitLens score is 100 points, built from three parts you can see and improve.</p></div>
          <div className="circles">
            {[[70, "Skills coverage", "Required skills you already have"], [15, "Location", "Remote role or your city"], [15, "Readiness", "Resume on file, profile complete"], [jobs.length ? data.total : 0, "Open jobs", "Scored for you right now"]].map(([v, t, d], i) => (
              <div className="circle-stat rise" key={t} style={{ animationDelay: `${i * 0.08}s` }}>
                <div className="ring" style={{ "--v": i === 3 ? 100 : v }}><b>{v}{i < 3 ? "" : ""}</b></div>
                <h3 style={{ fontSize: 18 }}>{t}</h3><p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ background: "var(--surface-2)" }}>
        <div className="container">
          <div className="section-head"><span className="kicker">How it works</span><h2>From profile to offer in four steps.</h2></div>
          <div className="steps">
            {STEPS.map((s, i) => (
              <div className="step" key={s.title}><span className="n">0{i + 1}</span><span className="ic"><Icon name={s.icon} size={24} /></span><h3>{s.title}</h3><p>{s.text}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="container split" style={{ alignItems: "center" }}>
          <div className="section-head" style={{ marginBottom: 0 }}><span className="kicker">Career blog</span><h2>A new interview tip, every day.</h2><p>Short, practical advice you can use today, plus guides on resumes, salary and remote interviews.</p><Link to="/blog" className="btn btn-outline" style={{ marginTop: 18 }}>Read the blog <Icon name="arrow-right" size={16} /></Link></div>
          <TipOfTheDay />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row between" style={{ marginBottom: 32, flexWrap: "wrap" }}>
            <div className="section-head" style={{ marginBottom: 0 }}><span className="kicker">Latest openings</span><h2>Fresh roles, hiring now.</h2></div>
            <Link to="/jobs" className="btn btn-outline">View all jobs <Icon name="arrow-right" size={16} /></Link>
          </div>
          {jobs.length === 0 ? <p className="muted">No open jobs yet. Recruiters can post the first one.</p> : (
            <div className="job-grid">{jobs.map((j) => <JobCard key={j._id} job={j} linkBase={user?.role === "applicant" ? "/applicant/jobs" : "/jobs"} />)}</div>
          )}
        </div>
      </section>

      {companies.length > 1 && (
        <div className="marquee logo-marquee" aria-label="Companies hiring"><div className="marquee-track">{[...companies, ...companies, ...companies, ...companies].map((c, i) => <span key={i}>{c}</span>)}</div></div>
      )}

      <section className="section">
        <div className="container">
          <div className="band">
            <div style={{ position: "relative", zIndex: 1 }}>
              <h2>Hiring? Rank every applicant by fit.</h2>
              <p>Post a job in minutes, see each candidate scored against your requirements, preview resumes in place, shortlist, and schedule interviews, all in one dashboard.</p>
              <div className="row-wrap">
                <Link to="/register?role=recruiter" className="btn btn-spark btn-lg">Start hiring</Link>
                <Link to="/login" className="btn btn-lg" style={{ color: "#fff", border: "1.5px solid rgba(255,255,255,.3)" }}>Sign in</Link>
              </div>
            </div>
            <div style={{ position: "relative", zIndex: 1, display: "grid", gap: 10 }} aria-hidden="true">
              {[["Fatima Zahra", 91, "Shortlisted"], ["Ali Raza", 83, "Applied"], ["Sana Malik", 58, "Applied"]].map(([n, s, st]) => (
                <div key={n} className="row" style={{ background: "rgba(255,255,255,.08)", borderRadius: 18, padding: "12px 16px" }}>
                  <FitRing score={s} size={50} /><div className="grow"><b>{n}</b><div style={{ fontSize: 13, color: "#9fb4e3" }}>{st}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
