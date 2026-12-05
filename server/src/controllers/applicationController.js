const Application = require("../models/Application");
const Job = require("../models/Job");
const Interview = require("../models/Interview");
const { asyncHandler, HttpError, str, toId, isJobOpen } = require("../utils/helpers");
const { computeFit } = require("../utils/fit");
const { verifyUpload } = require("../utils/storage");
const { notify } = require("../utils/notify");

const APPLICANT_FIELDS = "name email phone location headline skills profileImageUrl resumeUrl";
const JOB_FIELDS = "title location jobType status deadline recruiter skills salaryRange";

// What a recruiter may change by hand. "Interview Scheduled" is only reachable by scheduling an interview.
const TRANSITIONS = {
  Applied: ["Shortlisted", "Rejected"],
  Shortlisted: ["Rejected", "Hired", "Applied"],
  "Interview Scheduled": ["Hired", "Rejected"],
  Rejected: ["Shortlisted"],
  Hired: [],
  Withdrawn: [],
};

// POST /api/applications  (applicant)
exports.apply = asyncHandler(async (req, res) => {
  const user = req.user;
  const jobId = toId(req.body.job, "job id");
  const job = await Job.findById(jobId).populate("recruiter", "isVerified isActive");
  if (!job || !job.recruiter?.isActive || !job.recruiter?.isVerified) throw new HttpError(404, "Job not found.");
  if (!isJobOpen(job)) throw new HttpError(400, "This job is closed and no longer accepts applications.");

  // Resume: a freshly uploaded file, or the one saved on the profile.
  let resume;
  const incomingId = str(req.body.resumeFileId);
  if (incomingId && incomingId !== user.resumeFileId) {
    resume = await verifyUpload({ fileId: incomingId, kind: "resume", userId: user._id.toString() });
  } else if (user.resumeUrl && user.resumeFileId) {
    resume = { url: user.resumeUrl, fileId: user.resumeFileId, name: user.resumeName };
  } else {
    throw new HttpError(400, "Please upload your resume (PDF or DOCX) before applying.");
  }
  const coverNote = str(req.body.coverNote).slice(0, 1500);

  const existing = await Application.findOne({ job: job._id, applicant: user._id });
  if (existing && existing.status !== "Withdrawn") throw new HttpError(409, "You have already applied to this job.");

  let app;
  if (existing) {
    // Re-applying after a withdrawal re-opens the same application instead of creating a duplicate.
    existing.status = "Applied";
    existing.resumeUrl = resume.url;
    existing.resumeFileId = resume.fileId;
    existing.resumeName = resume.name;
    existing.coverNote = coverNote;
    existing.appliedAt = new Date();
    existing.history.push({ status: "Applied", note: "Re-applied after withdrawing" });
    app = await existing.save();
  } else {
    app = await Application.create({
      job: job._id,
      applicant: user._id,
      resumeUrl: resume.url,
      resumeFileId: resume.fileId,
      resumeName: resume.name,
      coverNote,
      history: [{ status: "Applied", note: "Application submitted" }],
    });
  }

  const fit = computeFit(user, job, { hasResume: true });
  await notify(job.recruiter._id, {
    type: "application_received",
    title: "New application",
    message: `${user.name} applied for ${job.title} (${fit.score}% fit).`,
    link: `/recruiter/applicants?job=${job._id}`,
  });
  res.status(201).json({ success: true, message: "Application submitted. Good luck!", application: app, fit });
});

// Attaches the latest interview to each application so tables and trackers can show it.
async function withInterviews(apps) {
  const ids = apps.map((a) => a._id);
  const interviews = ids.length
    ? await Interview.find({ application: { $in: ids } }).sort({ scheduledDate: -1 })
    : [];
  const map = new Map();
  interviews.forEach((i) => {
    const key = i.application.toString();
    if (!map.has(key) || (i.status === "Scheduled" && map.get(key).status !== "Scheduled")) map.set(key, i);
  });
  return apps.map((a) => {
    const o = a.toObject();
    o.interview = map.get(a._id.toString()) || null;
    return o;
  });
}

// Shared by GET and the CSV export so both apply the same visibility rules.
async function scopedApplications(user, query) {
  const filter = {};
  const status = str(query.status);
  if (status) {
    if (!Application.STATUSES.includes(status)) throw new HttpError(400, "Invalid status filter.");
    filter.status = status;
  }
  if (user.role === "applicant") {
    filter.applicant = user._id;
  } else if (user.role === "recruiter") {
    const mine = await Job.find({ recruiter: user._id }).select("_id");
    const mineIds = mine.map((j) => j._id.toString());
    if (query.job) {
      const jobId = toId(query.job, "job id");
      if (!mineIds.includes(jobId)) throw new HttpError(403, "You can only view applicants for your own job postings.");
      filter.job = jobId;
    } else {
      filter.job = { $in: mine.map((j) => j._id) };
    }
    filter.status = filter.status || { $ne: "Withdrawn" };
  } else if (query.job) {
    filter.job = toId(query.job, "job id");
  }
  return filter;
}

// GET /api/applications  - applicant: own; recruiter: applicants of own jobs; admin: everything
exports.list = asyncHandler(async (req, res) => {
  const user = req.user;
  const filter = await scopedApplications(user, req.query);
  const apps = await Application.find(filter)
    .populate("applicant", APPLICANT_FIELDS)
    .populate({ path: "job", select: JOB_FIELDS, populate: { path: "recruiter", select: "name companyName companyLogoUrl" } })
    .sort({ appliedAt: -1 })
    .limit(500);

  let out = await withInterviews(apps);
  if (user.role !== "applicant") {
    // FitLens: every applicant is scored against the job they applied to.
    out = out.map((o, i) => ({ ...o, fit: o.applicant && o.job ? computeFit(o.applicant, apps[i].job, { hasResume: !!o.resumeUrl }) : null }));
    if (str(req.query.sort) === "fit") out.sort((a, b) => (b.fit?.score ?? -1) - (a.fit?.score ?? -1));
  }
  res.json({ success: true, count: out.length, applications: out });
});

const csvCell = (v) => {
  let s = v === undefined || v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

// GET /api/applications/export?job=<id>  (recruiter) - shortlisted / interview / hired candidates as CSV
exports.exportCsv = asyncHandler(async (req, res) => {
  if (req.user.role === "applicant") throw new HttpError(403, "Access denied.");
  const filter = await scopedApplications(req.user, { job: req.query.job });
  filter.status = { $in: ["Shortlisted", "Interview Scheduled", "Hired"] };
  const apps = await Application.find(filter).populate("applicant", APPLICANT_FIELDS).populate("job", JOB_FIELDS).sort({ appliedAt: -1 });
  const rows = [["Job", "Candidate", "Email", "Phone", "Location", "Status", "FitLens %", "Matched skills", "Missing skills", "Applied on", "Resume"]];
  apps.forEach((a) => {
    const fit = computeFit(a.applicant, a.job, { hasResume: true });
    rows.push([
      a.job.title, a.applicant.name, a.applicant.email, a.applicant.phone, a.applicant.location, a.status,
      fit.score, fit.matched.join("; "), fit.missing.join("; "), a.appliedAt.toISOString().slice(0, 10), a.resumeUrl,
    ]);
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="shortlisted-candidates.csv"');
  res.send("﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"));
});

// PUT /api/applications/:id/status  (recruiter who owns the job)
exports.setStatus = asyncHandler(async (req, res) => {
  const app = await Application.findById(toId(req.params.id, "application id")).populate("job");
  if (!app) throw new HttpError(404, "Application not found.");
  if (!app.job || !app.job.recruiter.equals(req.user._id)) throw new HttpError(403, "You can only review applicants of your own job postings.");

  const next = str(req.body.status);
  if (next === "Interview Scheduled") throw new HttpError(400, "Schedule an interview to move a candidate to Interview Scheduled.");
  if (!Application.STATUSES.includes(next)) throw new HttpError(400, "Invalid status.");
  if (!TRANSITIONS[app.status].includes(next)) throw new HttpError(400, `A ${app.status} application cannot be moved to ${next}.`);

  app.status = next;
  app.history.push({ status: next, note: str(req.body.note).slice(0, 300) || undefined });
  await app.save();

  const copy = {
    Shortlisted: ["You have been shortlisted", `Good news - you were shortlisted for ${app.job.title}.`],
    Rejected: ["Application update", `Your application for ${app.job.title} was not taken forward.`],
    Hired: ["You're hired!", `Congratulations - you were selected for ${app.job.title}.`],
    Applied: ["Application update", `Your application for ${app.job.title} is back under review.`],
  }[next];
  await notify(app.applicant, { type: "application_update", title: copy[0], message: copy[1], link: "/applicant/applications" });
  res.json({ success: true, message: `Candidate marked as ${next}.`, application: app });
});

// PUT /api/applications/:id/withdraw  (the applicant who owns it)
exports.withdraw = asyncHandler(async (req, res) => {
  const app = await Application.findById(toId(req.params.id, "application id")).populate("job", "title recruiter");
  if (!app) throw new HttpError(404, "Application not found.");
  if (!app.applicant.equals(req.user._id)) throw new HttpError(403, "You can only withdraw your own applications.");
  if (!["Applied", "Shortlisted"].includes(app.status)) {
    throw new HttpError(400, `You can no longer withdraw an application that is ${app.status}.`);
  }
  app.status = "Withdrawn";
  app.history.push({ status: "Withdrawn", note: "Withdrawn by applicant" });
  await app.save();
  if (app.job) {
    await notify(app.job.recruiter, {
      type: "application_update",
      title: "Application withdrawn",
      message: `${req.user.name} withdrew their application for ${app.job.title}.`,
      link: `/recruiter/applicants?job=${app.job._id}`,
    });
  }
  res.json({ success: true, message: "Application withdrawn.", application: app });
});
