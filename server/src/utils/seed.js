require("dotenv").config();
const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Interview = require("../models/Interview");

/** Creates the default admin only if no admin exists. */
const seedAdmin = async () => {
  const existing = await User.findOne({ role: "admin" });
  if (existing) return existing;
  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_PASSWORD must be set in production to create the default admin.");
  }
  const admin = await User.create({
    name: process.env.ADMIN_NAME || "Platform Admin",
    email: (process.env.ADMIN_EMAIL || "admin@hirelens.com").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "Admin@12345",
    role: "admin",
  });
  console.log(`Default admin created: ${admin.email}`);
  return admin;
};

const PASSWORD = "Password@123";
// Public dummy PDF so the recruiter's resume preview works on sample data.
const DUMMY_PDF = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

const RECRUITERS = [
  { name: "Hina Siddiqui", email: "hr@nexabyte.com", companyName: "NexaByte Technologies", companyLocation: "Karachi", companyWebsite: "https://nexabyte.example.com", companyAbout: "Product studio building fintech and logistics software for South Asia.", isVerified: true },
  { name: "Omar Farooq", email: "talent@cloudnine.com", companyName: "CloudNine Systems", companyLocation: "Lahore", companyWebsite: "https://cloudnine.example.com", companyAbout: "Cloud consultancy helping teams ship reliable platforms.", isVerified: true },
  { name: "Zara Ahmed", email: "zara@pixelforge.com", companyName: "PixelForge Studio", companyLocation: "Islamabad", companyAbout: "Design-led agency (awaiting admin verification).", isVerified: false },
];

const APPLICANTS = [
  { name: "Ali Raza", email: "ali@example.com", location: "Karachi", headline: "MERN stack developer", phone: "0300-1234567", skills: ["React", "Node.js", "MongoDB", "Express", "JavaScript", "Git"] },
  { name: "Fatima Zahra", email: "fatima@example.com", location: "Lahore", headline: "Frontend engineer", phone: "0301-2223334", skills: ["React", "TypeScript", "Tailwind", "Figma", "JavaScript"] },
  { name: "Usman Tariq", email: "usman@example.com", location: "Islamabad", headline: "Backend developer", skills: ["Node.js", "PostgreSQL", "Docker", "AWS", "Express"] },
  { name: "Sana Malik", email: "sana@example.com", location: "Karachi", headline: "Fresh graduate", skills: ["JavaScript", "HTML", "CSS", "React"] },
];

const inDays = (n) => new Date(Date.now() + n * 86400000);

const JOBS = (r) => [
  { rec: 0, title: "MERN Stack Developer", description: "Build and ship features across our React front-end and Node/Express APIs. You will own features end to end, from schema design to deployment.", requirements: ["2+ years building production MERN apps", "Comfortable with REST API design", "Git workflow and code reviews"], skills: ["React", "Node.js", "MongoDB", "Express", "Git"], location: "Karachi", jobType: "Full-Time", salaryMin: 180000, salaryMax: 280000, deadline: inDays(21) },
  { rec: 0, title: "Frontend Engineer (React)", description: "Craft accessible, fast interfaces for our fintech dashboards. Work closely with design to turn Figma into polished components.", requirements: ["Strong React + TypeScript", "Eye for detail", "Experience with design systems"], skills: ["React", "TypeScript", "Tailwind", "Figma"], location: "Remote", jobType: "Remote", salaryMin: 200000, salaryMax: 320000, deadline: inDays(14) },
  { rec: 0, title: "Junior Web Developer Intern", description: "Six-month paid internship learning modern web development with senior mentors. Great for recent graduates.", requirements: ["Basic HTML/CSS/JS", "Eager to learn"], skills: ["HTML", "CSS", "JavaScript", "React"], location: "Karachi", jobType: "Internship", salaryMin: 40000, salaryMax: 60000, deadline: inDays(30) },
  { rec: 1, title: "Backend Engineer (Node.js)", description: "Design scalable services and data pipelines. You will improve reliability, observability and performance of our core platform.", requirements: ["3+ years Node.js", "SQL and NoSQL experience", "Docker in production"], skills: ["Node.js", "PostgreSQL", "Docker", "AWS", "Express"], location: "Lahore", jobType: "Full-Time", salaryMin: 250000, salaryMax: 400000, deadline: inDays(25) },
  { rec: 1, title: "DevOps Engineer", description: "Own CI/CD, infrastructure as code and monitoring across multiple client environments.", requirements: ["Kubernetes or ECS", "Terraform", "On-call mindset"], skills: ["AWS", "Docker", "Kubernetes", "Terraform", "Linux"], location: "Lahore", jobType: "Full-Time", salaryMin: 300000, salaryMax: 450000, deadline: inDays(18) },
  { rec: 1, title: "QA Automation Engineer", description: "Build automated test suites and improve release confidence for web applications.", requirements: ["Playwright or Cypress", "API testing with Postman"], skills: ["JavaScript", "Playwright", "Postman", "Git"], location: "Remote", jobType: "Remote", salaryMin: 150000, salaryMax: 230000, deadline: inDays(12) },
  { rec: 1, title: "Part-Time Technical Writer", description: "Write clear developer documentation and tutorials for our platform, 20 hours a week.", requirements: ["Excellent English writing"], skills: ["Technical Writing", "Markdown", "Git"], location: "Islamabad", jobType: "Part-Time", salaryMin: 60000, salaryMax: 90000, deadline: inDays(10) },
  { rec: 0, title: "Product Designer", description: "Lead UX for our logistics suite from research to high-fidelity prototypes.", requirements: ["Portfolio of shipped products"], skills: ["Figma", "UX Research", "Prototyping"], location: "Karachi", jobType: "Full-Time", salaryMin: 170000, salaryMax: 260000, deadline: inDays(20) },
];

/** Idempotent: skips any sample user whose email already exists, and only seeds jobs once. */
const seedSampleData = async () => {
  const upsert = async (data, role) => {
    let u = await User.findOne({ email: data.email });
    if (!u) u = await User.create({ ...data, role, password: PASSWORD });
    return u;
  };
  const recruiters = [];
  for (const r of RECRUITERS) recruiters.push(await upsert(r, "recruiter"));
  const applicants = [];
  for (const a of APPLICANTS) {
    const u = await upsert(a, "applicant");
    if (!u.resumeUrl && ["ali@example.com", "fatima@example.com", "usman@example.com"].includes(a.email)) {
      u.resumeUrl = DUMMY_PDF;
      u.resumeFileId = "seed-dummy-resume";
      u.resumeName = `${a.name.replace(/\s+/g, "_")}_CV.pdf`;
      await u.save();
    }
    applicants.push(u);
  }

  if (await Job.countDocuments()) return;
  const jobs = [];
  for (const j of JOBS(recruiters)) {
    const { rec, salaryMin, salaryMax, ...rest } = j;
    const k = (n) => `${Math.round(n / 1000)}k`;
    jobs.push(await Job.create({ ...rest, salaryMin, salaryMax, salaryRange: `PKR ${k(salaryMin)} - ${k(salaryMax)} / month`, recruiter: recruiters[rec]._id }));
  }

  const mk = async (applicant, job, status, note) => {
    const history = [{ status: "Applied", note: "Application submitted" }];
    if (status !== "Applied") history.push({ status, note });
    return Application.create({
      job: job._id, applicant: applicant._id, resumeUrl: applicant.resumeUrl || DUMMY_PDF, resumeFileId: applicant.resumeFileId || "seed-dummy-resume",
      resumeName: applicant.resumeName, coverNote: "I'd love to contribute to your team - my experience matches the role closely.", status, history,
    });
  };
  const [ali, fatima, usman, sana] = applicants;
  await mk(ali, jobs[0], "Applied");
  await mk(fatima, jobs[0], "Shortlisted", "Strong portfolio");
  await mk(usman, jobs[0], "Rejected", "Seeking different stack");
  await mk(sana, jobs[0], "Applied");
  await mk(fatima, jobs[1], "Applied");
  await mk(ali, jobs[1], "Applied");
  await mk(sana, jobs[2], "Applied");
  const interviewed = await mk(usman, jobs[3], "Interview Scheduled", "Online interview");
  await Interview.create({
    application: interviewed._id, job: jobs[3]._id, applicant: usman._id, recruiter: recruiters[1]._id,
    scheduledDate: inDays(3), mode: "Online", meetingLinkOrLocation: "https://meet.google.com/abc-defg-hij", notes: "Technical round - 45 minutes.",
  });
  console.log("Sample data inserted (password for all sample users: " + PASSWORD + ")");
};

module.exports = { seedAdmin, seedSampleData };
