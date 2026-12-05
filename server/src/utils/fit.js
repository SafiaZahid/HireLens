/**
 * FitLens - the signature feature.
 * A transparent 0-100 match score between an applicant and a job:
 *   70 pts  skills coverage (job skills the applicant has / job skills required)
 *   15 pts  location (remote job, same city, or unknown)
 *   15 pts  readiness (resume on file 10 + phone or photo 5)
 * It returns the reasoning (matched / missing skills, points per part) so the UI can explain it.
 */
const MAX = { skills: 70, location: 15, readiness: 15 };

const ALIASES = {
  reactjs: "react",
  nodejs: "node",
  expressjs: "express",
  mongo: "mongodb",
  js: "javascript",
  ts: "typescript",
  postgres: "postgresql",
  tailwindcss: "tailwind",
  vuejs: "vue",
  nextjs: "next",
  reactnative: "react native",
};

const normalize = (s) => {
  const base = String(s || "").trim().toLowerCase();
  const compact = base.replace(/[\s.\-_]/g, "");
  return ALIASES[compact] || base;
};

const unique = (list) => {
  const seen = new Set();
  const out = [];
  (list || []).forEach((raw) => {
    const key = normalize(raw);
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push({ key, label: String(raw).trim() });
    }
  });
  return out;
};

const verdictFor = (score) => (score >= 80 ? "Strong fit" : score >= 60 ? "Good fit" : score >= 40 ? "Partial fit" : "Stretch");

const sameArea = (a, b) => {
  const x = String(a || "").toLowerCase();
  const y = String(b || "").toLowerCase();
  return !!x && !!y && (x.includes(y) || y.includes(x) || x.split(/[,/]/)[0].trim() === y.split(/[,/]/)[0].trim());
};

/** `hasResume` lets the recruiter view use the resume attached to the application. */
function computeFit(applicant, job, { hasResume } = {}) {
  const jobSkills = unique(job.skills);
  const mine = new Set(unique(applicant.skills).map((s) => s.key));
  const matched = jobSkills.filter((s) => mine.has(s.key)).map((s) => s.label);
  const missing = jobSkills.filter((s) => !mine.has(s.key)).map((s) => s.label);

  const skills = jobSkills.length ? Math.round((MAX.skills * matched.length) / jobSkills.length) : 0;

  let location = 0;
  if (job.jobType === "Remote") location = MAX.location;
  else if (!applicant.location) location = 5;
  else if (sameArea(applicant.location, job.location)) location = MAX.location;

  const resume = hasResume !== undefined ? hasResume : !!applicant.resumeUrl;
  const readiness = (resume ? 10 : 0) + (applicant.phone || applicant.profileImageUrl ? 5 : 0);

  const score = Math.min(100, skills + location + readiness);
  return {
    score,
    verdict: verdictFor(score),
    matched,
    missing,
    totalSkills: jobSkills.length,
    parts: {
      skills: { pts: skills, max: MAX.skills },
      location: { pts: location, max: MAX.location },
      readiness: { pts: readiness, max: MAX.readiness },
    },
  };
}

module.exports = { computeFit, normalize, unique, verdictFor, MAX };
