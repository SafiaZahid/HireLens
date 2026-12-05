const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Interview = require("../models/Interview");
const Notification = require("../models/Notification");
const { asyncHandler, HttpError, escapeRegex, str, toId, toList } = require("../utils/helpers");
const { verifyUpload } = require("../utils/storage");
const { deleteIfUnreferenced } = require("../utils/fileRefs");
const { notify } = require("../utils/notify");

const FILE_FIELDS = [
  { key: "resumeFileId", kind: "resume", id: "resumeFileId", url: "resumeUrl", name: "resumeName", roles: ["applicant"] },
  { key: "profileImageFileId", kind: "image", id: "profileImageFileId", url: "profileImageUrl", roles: ["applicant", "recruiter", "admin"] },
  { key: "companyLogoFileId", kind: "image", id: "companyLogoFileId", url: "companyLogoUrl", roles: ["recruiter"] },
];

const clip = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const many = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
/** Whitelists and size-limits the resume builder draft so arbitrary data can't be stored. */
const cleanDraft = (d = {}) => ({
  name: clip(d.name, 80), headline: clip(d.headline, 120), email: clip(d.email, 120), phone: clip(d.phone, 30),
  location: clip(d.location, 100), links: clip(d.links, 200), summary: clip(d.summary, 900),
  skills: toList(d.skills, 40),
  experience: many(d.experience, 8).map((e) => ({ role: clip(e?.role, 100), company: clip(e?.company, 100), start: clip(e?.start, 30), end: clip(e?.end, 30), bullets: many(e?.bullets, 8).map((b) => clip(b, 300)).filter(Boolean) })),
  education: many(d.education, 5).map((e) => ({ degree: clip(e?.degree, 120), school: clip(e?.school, 120), start: clip(e?.start, 30), end: clip(e?.end, 30), note: clip(e?.note, 200) })),
  projects: many(d.projects, 5).map((p) => ({ name: clip(p?.name, 100), tech: clip(p?.tech, 150), desc: clip(p?.desc, 400) })),
});

// GET /api/users  (admin)  ?role=&status=&search=
exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  const role = str(req.query.role);
  if (role) {
    if (!["admin", "recruiter", "applicant"].includes(role)) throw new HttpError(400, "Invalid role filter.");
    filter.role = role;
  }
  const status = str(req.query.status);
  if (status === "active") filter.isActive = true;
  if (status === "inactive") filter.isActive = false;
  if (status === "unverified") Object.assign(filter, { role: "recruiter", isVerified: false });
  const search = str(req.query.search);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }, { companyName: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json({ success: true, count: users.length, users });
});

// POST /api/users  (admin) - the only way to create another admin
exports.create = asyncHandler(async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const role = str(req.body.role);
  if (!name || !email || !password || !role) throw new HttpError(400, "Name, email, password and role are required.");
  if (!["admin", "recruiter", "applicant"].includes(role)) throw new HttpError(400, "Invalid role.");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
  if (role === "recruiter" && !str(req.body.companyName)) throw new HttpError(400, "Company name is required for recruiters.");
  if (await User.findOne({ email })) throw new HttpError(409, "An account with this email already exists.");

  const user = await User.create({
    name,
    email,
    password,
    role,
    phone: str(req.body.phone) || undefined,
    companyName: role === "recruiter" ? str(req.body.companyName) : undefined,
    isVerified: true, // admin-created accounts are trusted
  });
  res.status(201).json({ success: true, message: `${role} account created.`, user });
});

// PUT /api/users/me  (any signed-in user updates their own profile)
exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const b = req.body || {};
  const set = (field, value) => {
    if (value !== undefined) user[field] = value;
  };

  if (b.name !== undefined) {
    if (!str(b.name) || str(b.name).length < 2) throw new HttpError(400, "Name must be at least 2 characters.");
    user.name = str(b.name);
  }
  set("phone", b.phone !== undefined ? str(b.phone) : undefined);

  if (user.role === "applicant") {
    set("headline", b.headline !== undefined ? str(b.headline) : undefined);
    set("location", b.location !== undefined ? str(b.location) : undefined);
    if (b.skills !== undefined) user.skills = toList(b.skills, 40);
    if (b.resumeDraft !== undefined) user.resumeDraft = b.resumeDraft ? cleanDraft(b.resumeDraft) : undefined;
  }
  if (user.role === "recruiter") {
    if (b.companyName !== undefined) {
      if (!str(b.companyName)) throw new HttpError(400, "Company name cannot be empty.");
      user.companyName = str(b.companyName);
    }
    set("companyAbout", b.companyAbout !== undefined ? str(b.companyAbout) : undefined);
    set("companyLocation", b.companyLocation !== undefined ? str(b.companyLocation) : undefined);
    if (b.companyWebsite !== undefined) {
      const w = str(b.companyWebsite);
      if (w && !/^https?:\/\/\S+\.\S+/i.test(w)) throw new HttpError(400, "Website must start with http:// or https://");
      user.companyWebsite = w;
    }
  }

  // Files: validated against the storage provider; URLs come from the provider, never from the client.
  const toDelete = [];
  for (const f of FILE_FIELDS) {
    if (!f.roles.includes(user.role) || b[f.key] === undefined) continue;
    const incoming = b[f.key];
    const current = user[f.id];
    if (!incoming) {
      if (current) toDelete.push(current);
      user[f.id] = undefined;
      user[f.url] = undefined;
      if (f.name) user[f.name] = undefined;
    } else if (incoming !== current) {
      const file = await verifyUpload({ fileId: incoming, kind: f.kind, userId: user._id.toString() });
      if (current) toDelete.push(current);
      user[f.id] = file.fileId;
      user[f.url] = file.url;
      if (f.name) user[f.name] = file.name;
    }
  }

  await user.save();
  // Replace semantics: old files are removed from storage unless a past application still points to them.
  await Promise.all(toDelete.map((id) => deleteIfUnreferenced(id)));
  res.json({ success: true, message: "Profile updated.", user });
});

// GET /api/users/me/saved   |  POST/DELETE /api/users/me/saved/:jobId
exports.savedJobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "savedJobs",
    populate: { path: "recruiter", select: "name companyName companyLogoUrl companyLocation" },
  });
  res.json({ success: true, jobs: (user.savedJobs || []).filter(Boolean) });
});

exports.saveJob = asyncHandler(async (req, res) => {
  const id = toId(req.params.jobId, "job id");
  if (!(await Job.exists({ _id: id }))) throw new HttpError(404, "Job not found.");
  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedJobs: id } });
  res.json({ success: true, message: "Job saved." });
});

exports.unsaveJob = asyncHandler(async (req, res) => {
  const id = toId(req.params.jobId, "job id");
  await User.updateOne({ _id: req.user._id }, { $pull: { savedJobs: id } });
  res.json({ success: true, message: "Removed from saved jobs." });
});

// PUT /api/users/:id  (admin): role, status, verification and basic details
exports.adminUpdate = asyncHandler(async (req, res) => {
  const user = await User.findById(toId(req.params.id, "user id"));
  if (!user) throw new HttpError(404, "User not found.");
  const b = req.body || {};
  const isSelf = user._id.equals(req.user._id);

  if (b.isActive !== undefined) {
    if (isSelf && b.isActive === false) throw new HttpError(400, "You cannot deactivate your own account.");
    user.isActive = !!b.isActive;
  }
  if (b.role !== undefined && b.role !== user.role) {
    if (!["admin", "recruiter", "applicant"].includes(b.role)) throw new HttpError(400, "Invalid role.");
    if (isSelf) throw new HttpError(400, "You cannot change your own role.");
    user.role = b.role;
    if (b.role === "recruiter" && b.isVerified === undefined) user.isVerified = true;
  }
  if (b.isVerified !== undefined) {
    if (user.role !== "recruiter") throw new HttpError(400, "Only recruiter accounts can be verified.");
    const was = user.isVerified;
    user.isVerified = !!b.isVerified;
    if (!was && user.isVerified) {
      await notify(user._id, { type: "account", title: "Account verified", message: "Your recruiter account is verified. You can now post jobs.", link: "/recruiter/jobs/new" });
    }
  }
  if (b.name !== undefined && str(b.name).length >= 2) user.name = str(b.name);
  if (b.phone !== undefined) user.phone = str(b.phone);
  if (b.companyName !== undefined && user.role === "recruiter" && str(b.companyName)) user.companyName = str(b.companyName);
  if (b.password) {
    if (typeof b.password !== "string" || b.password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
    user.password = b.password;
  }
  await user.save();
  res.json({ success: true, message: "User updated.", user });
});

// DELETE /api/users/:id  (admin)
exports.remove = asyncHandler(async (req, res) => {
  const user = await User.findById(toId(req.params.id, "user id"));
  if (!user) throw new HttpError(404, "User not found.");
  if (user._id.equals(req.user._id)) throw new HttpError(400, "You cannot delete your own account.");
  if (user.role === "admin" && (await User.countDocuments({ role: "admin" })) <= 1) {
    throw new HttpError(400, "The last admin account cannot be deleted.");
  }

  const fileIds = [user.resumeFileId, user.profileImageFileId, user.companyLogoFileId].filter(Boolean);

  if (user.role === "recruiter") {
    const jobs = await Job.find({ recruiter: user._id }).select("_id");
    const jobIds = jobs.map((j) => j._id);
    const apps = await Application.find({ job: { $in: jobIds } }).select("resumeFileId");
    await Interview.deleteMany({ job: { $in: jobIds } });
    await Application.deleteMany({ job: { $in: jobIds } });
    await Job.deleteMany({ recruiter: user._id });
    await User.updateMany({}, { $pull: { savedJobs: { $in: jobIds } } });
    apps.forEach((a) => fileIds.push(a.resumeFileId));
  } else if (user.role === "applicant") {
    const apps = await Application.find({ applicant: user._id }).select("resumeFileId");
    await Interview.deleteMany({ applicant: user._id });
    await Application.deleteMany({ applicant: user._id });
    apps.forEach((a) => fileIds.push(a.resumeFileId));
  }
  await Notification.deleteMany({ user: user._id });
  await user.deleteOne();
  await Promise.all([...new Set(fileIds)].map((id) => deleteIfUnreferenced(id)));
  res.json({ success: true, message: "User and related data deleted." });
});
