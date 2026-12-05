const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Interview = require("../models/Interview");
const { asyncHandler, HttpError, escapeRegex, str, toId, toList, startOfToday, isJobOpen } = require("../utils/helpers");
const { computeFit, MAX } = require("../utils/fit");
const { deleteIfUnreferenced } = require("../utils/fileRefs");

const RECRUITER_FIELDS = "name companyName companyLogoUrl companyLocation companyWebsite companyAbout";
const JOB_TYPES = ["Full-Time", "Part-Time", "Remote", "Internship"];

const k = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
const buildSalary = (min, max, fallback) => {
  if (min && max) return `PKR ${k(min)} - ${k(max)} / month`;
  if (min) return `From PKR ${k(min)} / month`;
  if (max) return `Up to PKR ${k(max)} / month`;
  return fallback || undefined;
};

const num = (v, label) => {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  if (Number.isNaN(n) || n < 0) throw new HttpError(400, `${label} must be a positive number.`);
  return n;
};

const parseDeadline = (v) => {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, "Deadline is not a valid date.");
  return d;
};

// Recruiters that are deactivated or unverified do not appear on the public board.
const hiddenRecruiterIds = () => User.find({ role: "recruiter", $or: [{ isVerified: false }, { isActive: false }] }).distinct("_id");

/** Adds per-viewer extras (FitLens, saved flag, my application) and the open/closed state. */
async function decorate(jobs, user, { withCounts = false } = {}) {
  const ids = jobs.map((j) => j._id);
  let appMap = new Map();
  let countMap = new Map();
  if (user?.role === "applicant" && ids.length) {
    const apps = await Application.find({ applicant: user._id, job: { $in: ids } }).select("job status");
    appMap = new Map(apps.map((a) => [a.job.toString(), { _id: a._id, status: a.status }]));
  }
  if (withCounts && ids.length) {
    const rows = await Application.aggregate([
      { $match: { job: { $in: ids }, status: { $ne: "Withdrawn" } } },
      { $group: { _id: "$job", count: { $sum: 1 } } },
    ]);
    countMap = new Map(rows.map((r) => [r._id.toString(), r.count]));
  }
  const saved = new Set((user?.savedJobs || []).map(String));

  return jobs.map((j) => {
    const o = j.toObject();
    o.isOpen = isJobOpen(j);
    if (user?.role === "applicant") {
      o.fit = computeFit(user, j);
      o.myApplication = appMap.get(j._id.toString()) || null;
      o.saved = saved.has(j._id.toString());
    }
    if (withCounts) o.applicantCount = countMap.get(j._id.toString()) || 0;
    return o;
  });
}

// GET /api/jobs  ?q=&location=&jobType=&salaryMin=&sort=&page=&limit=&scope=mine|all
exports.list = asyncHandler(async (req, res) => {
  const user = req.user;
  const scope = str(req.query.scope);
  const and = [];

  if (scope === "mine") {
    if (user?.role !== "recruiter") throw new HttpError(403, "Only recruiters can list their own jobs.");
    and.push({ recruiter: user._id });
  } else if (scope === "all") {
    if (user?.role !== "admin") throw new HttpError(403, "Only admins can list all jobs.");
    const status = str(req.query.status);
    if (["Open", "Closed"].includes(status)) and.push({ status });
  } else {
    and.push({ status: "Open" });
    and.push({ $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: startOfToday() } }] });
    const hidden = await hiddenRecruiterIds();
    if (hidden.length) and.push({ recruiter: { $nin: hidden } });
  }

  const q = str(req.query.q);
  if (q) {
    // Match title, skills, location and company name. The long description is deliberately excluded:
    // it made "developer" match unrelated jobs (e.g. a writer who "writes developer documentation").
    const rx = new RegExp(escapeRegex(q), "i");
    const companyIds = await User.find({ role: "recruiter", companyName: rx }).distinct("_id");
    and.push({ $or: [{ title: rx }, { skills: rx }, { location: rx }, ...(companyIds.length ? [{ recruiter: { $in: companyIds } }] : [])] });
  }
  const location = str(req.query.location);
  // Typing "Remote" as the location finds Remote jobs, however their location text is written.
  if (/^remote$/i.test(location)) and.push({ $or: [{ jobType: "Remote" }, { location: /remote/i }] });
  else if (location) and.push({ location: new RegExp(escapeRegex(location), "i") });
  const jobType = str(req.query.jobType);
  if (jobType) {
    if (!JOB_TYPES.includes(jobType)) throw new HttpError(400, "Invalid job type.");
    and.push({ jobType });
  }
  const salaryMin = num(req.query.salaryMin, "Minimum salary");
  if (salaryMin) and.push({ $or: [{ salaryMax: { $gte: salaryMin } }, { salaryMax: null, salaryMin: { $gte: salaryMin } }] });

  const filter = and.length ? { $and: and } : {};
  const sort = str(req.query.sort) || "newest";
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const sortMap = { newest: { createdAt: -1 }, salary: { salaryMax: -1, createdAt: -1 }, deadline: { deadline: 1 } };
  const withCounts = scope === "mine" || scope === "all";

  const total = await Job.countDocuments(filter);
  let jobs;
  if (sort === "fit" && user?.role === "applicant") {
    // FitLens ranking needs the score of every match, so rank in memory then page.
    const all = await Job.find(filter).populate("recruiter", RECRUITER_FIELDS).limit(500);
    const decorated = await decorate(all, user);
    decorated.sort((a, b) => b.fit.score - a.fit.score || new Date(b.createdAt) - new Date(a.createdAt));
    jobs = decorated.slice((page - 1) * limit, page * limit);
  } else {
    const found = await Job.find(filter)
      .populate("recruiter", RECRUITER_FIELDS)
      .sort(sortMap[sort] || sortMap.newest)
      .skip((page - 1) * limit)
      .limit(limit);
    jobs = await decorate(found, user, { withCounts });
  }
  res.json({ success: true, total, page, pages: Math.max(1, Math.ceil(total / limit)), jobs });
});

// GET /api/jobs/insights  (applicant) - best matches + the skills the market asks for that you lack
exports.insights = asyncHandler(async (req, res) => {
  const hidden = await hiddenRecruiterIds();
  const open = await Job.find({
    status: "Open",
    $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: startOfToday() } }],
    ...(hidden.length ? { recruiter: { $nin: hidden } } : {}),
  })
    .populate("recruiter", RECRUITER_FIELDS)
    .limit(500);

  const scored = open.map((j) => ({ job: j, fit: computeFit(req.user, j) }));
  scored.sort((a, b) => b.fit.score - a.fit.score);
  const applied = new Set((await Application.find({ applicant: req.user._id }).select("job")).map((a) => String(a.job)));

  const topMatches = scored
    .filter((s) => !applied.has(String(s.job._id)))
    .slice(0, 4)
    .map((s) => ({ ...s.job.toObject(), isOpen: true, fit: s.fit }));

  const demand = new Map();
  scored.forEach(({ fit }) => {
    fit.missing.forEach((m) => {
      const key = m.toLowerCase();
      const row = demand.get(key) || { skill: m, jobs: 0, gain: 0 };
      row.jobs += 1;
      row.gain += fit.totalSkills ? MAX.skills / fit.totalSkills : 0;
      demand.set(key, row);
    });
  });
  const skillGaps = [...demand.values()]
    .map((r) => ({ skill: r.skill, jobs: r.jobs, avgGain: Math.round(r.gain / r.jobs) }))
    .sort((a, b) => b.jobs - a.jobs)
    .slice(0, 8);

  res.json({ success: true, openJobs: open.length, topMatches, skillGaps });
});

// GET /api/jobs/:id
exports.get = asyncHandler(async (req, res) => {
  const job = await Job.findById(toId(req.params.id, "job id")).populate("recruiter", `${RECRUITER_FIELDS} isVerified isActive`);
  if (!job) throw new HttpError(404, "Job not found.");

  const u = req.user;
  const privileged = u && (u.role === "admin" || (u.role === "recruiter" && job.recruiter._id.equals(u._id)));
  if (!privileged && (!job.recruiter.isVerified || !job.recruiter.isActive)) throw new HttpError(404, "Job not found.");

  const [out] = await decorate([job], u, { withCounts: !!privileged });
  res.json({ success: true, job: out });
});

const readJobBody = (b, { partial = false } = {}) => {
  const out = {};
  const need = (cond, msg) => {
    if (!cond) throw new HttpError(400, msg);
  };
  if (!partial || b.title !== undefined) {
    out.title = str(b.title);
    need(out.title, "Job title is required.");
  }
  if (!partial || b.description !== undefined) {
    out.description = str(b.description);
    need(out.description.length >= 20, "Please describe the role (at least 20 characters).");
  }
  if (!partial || b.jobType !== undefined) {
    out.jobType = str(b.jobType);
    need(JOB_TYPES.includes(out.jobType), "Job type must be Full-Time, Part-Time, Remote or Internship.");
  }
  if (!partial || b.location !== undefined || out.jobType === "Remote") {
    out.location = str(b.location);
    // A Remote job needs no separate location: choosing the type is enough.
    if (out.jobType === "Remote" && !out.location) out.location = "Remote";
    need(out.location, "Location is required.");
  }
  if (!partial || b.skills !== undefined) {
    out.skills = toList(b.skills, 20);
    need(out.skills.length >= 1, "Add at least one skill - it powers the FitLens match score.");
  }
  if (b.requirements !== undefined) out.requirements = toList(b.requirements, 20, 200);
  if (b.salaryMin !== undefined || b.salaryMax !== undefined || b.salaryRange !== undefined) {
    out.salaryMin = num(b.salaryMin, "Minimum salary");
    out.salaryMax = num(b.salaryMax, "Maximum salary");
    need(!(out.salaryMin && out.salaryMax && out.salaryMin > out.salaryMax), "Minimum salary cannot be above maximum salary.");
    out.salaryRange = buildSalary(out.salaryMin, out.salaryMax, str(b.salaryRange));
  }
  if (b.deadline !== undefined) out.deadline = parseDeadline(b.deadline);
  return out;
};

// POST /api/jobs  (verified recruiter)
exports.create = asyncHandler(async (req, res) => {
  if (!req.user.isVerified) throw new HttpError(403, "Your recruiter account is awaiting admin verification. You can post jobs once it is verified.");
  const data = readJobBody(req.body);
  if (data.deadline && data.deadline < startOfToday()) throw new HttpError(400, "Deadline cannot be in the past.");
  const job = await Job.create({ ...data, status: "Open", recruiter: req.user._id });
  res.status(201).json({ success: true, message: "Job posted and live on the job board.", job });
});

const ownJob = async (req) => {
  const job = await Job.findById(toId(req.params.id, "job id"));
  if (!job) throw new HttpError(404, "Job not found.");
  if (req.user.role !== "admin" && !job.recruiter.equals(req.user._id)) {
    throw new HttpError(403, "You can only manage your own job postings.");
  }
  return job;
};

// PUT /api/jobs/:id  (owner recruiter or admin) - edit, close or reopen
exports.update = asyncHandler(async (req, res) => {
  const job = await ownJob(req);
  const data = readJobBody(req.body, { partial: true });
  if (req.body.status !== undefined) {
    if (!["Open", "Closed"].includes(req.body.status)) throw new HttpError(400, "Status must be Open or Closed.");
    data.status = req.body.status;
  }
  Object.assign(job, data);
  if (job.status === "Open" && job.deadline && job.deadline < startOfToday()) {
    throw new HttpError(400, "This job's deadline has passed. Extend the deadline to keep it open.");
  }
  await job.save();
  res.json({ success: true, message: job.status === "Closed" ? "Job closed." : "Job updated.", job });
});

// DELETE /api/jobs/:id
exports.remove = asyncHandler(async (req, res) => {
  const job = await ownJob(req);
  const apps = await Application.find({ job: job._id }).select("resumeFileId");
  await Interview.deleteMany({ job: job._id });
  await Application.deleteMany({ job: job._id });
  await User.updateMany({ savedJobs: job._id }, { $pull: { savedJobs: job._id } });
  await job.deleteOne();
  await Promise.all([...new Set(apps.map((a) => a.resumeFileId))].map((id) => deleteIfUnreferenced(id)));
  res.json({ success: true, message: "Job and its applications were deleted." });
});
