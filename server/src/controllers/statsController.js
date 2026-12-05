const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Interview = require("../models/Interview");
const { asyncHandler, startOfToday } = require("../utils/helpers");

const countBy = async (Model, match, field) => {
  const rows = await Model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
};

const lastDays = async (match, days = 14) => {
  const from = new Date(Date.now() - days * 86400000);
  from.setHours(0, 0, 0, 0);
  const rows = await Application.aggregate([
    { $match: { ...match, appliedAt: { $gte: from } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$appliedAt" } }, n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return Array.from({ length: days }).map((_, i) => {
    const d = new Date(from.getTime() + i * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { date: key, count: map[key] || 0 };
  });
};

// GET /api/stats - role-aware dashboard numbers
exports.stats = asyncHandler(async (req, res) => {
  const u = req.user;
  const openFilter = { status: "Open", $or: [{ deadline: null }, { deadline: { $gte: startOfToday() } }] };

  if (u.role === "admin") {
    const [users, recruiters, applicants, pendingRecruiters, activeJobs, totalJobs, applications, scheduledInterviews, byStatus, byType, trend, recentUsers] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "recruiter" }),
      User.countDocuments({ role: "applicant" }),
      User.countDocuments({ role: "recruiter", isVerified: false }),
      Job.countDocuments(openFilter),
      Job.countDocuments(),
      Application.countDocuments(),
      Interview.countDocuments({ status: "Scheduled", scheduledDate: { $gte: new Date() } }),
      countBy(Application, {}, "status"),
      countBy(Job, {}, "jobType"),
      lastDays({}),
      User.find().sort({ createdAt: -1 }).limit(5).select("name email role createdAt isVerified"),
    ]);
    return res.json({ success: true, role: "admin", stats: { users, recruiters, applicants, pendingRecruiters, activeJobs, totalJobs, applications, scheduledInterviews }, byStatus, byType, trend, recentUsers });
  }

  if (u.role === "recruiter") {
    const jobs = await Job.find({ recruiter: u._id }).select("_id status deadline");
    const ids = jobs.map((j) => j._id);
    const [byStatus, upcoming, trend] = await Promise.all([
      countBy(Application, { job: { $in: ids }, status: { $ne: "Withdrawn" } }, "status"),
      Interview.countDocuments({ recruiter: u._id, status: "Scheduled", scheduledDate: { $gte: new Date() } }),
      lastDays({ job: { $in: ids } }),
    ]);
    const openJobs = jobs.filter((j) => j.status === "Open" && (!j.deadline || j.deadline >= startOfToday())).length;
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    return res.json({ success: true, role: "recruiter", stats: { openJobs, totalJobs: jobs.length, applicants: total, newApplicants: byStatus.Applied || 0, shortlisted: byStatus.Shortlisted || 0, upcomingInterviews: upcoming, hired: byStatus.Hired || 0 }, byStatus, trend });
  }

  const [byStatus, upcoming] = await Promise.all([
    countBy(Application, { applicant: u._id }, "status"),
    Interview.countDocuments({ applicant: u._id, status: "Scheduled", scheduledDate: { $gte: new Date() } }),
  ]);
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  res.json({ success: true, role: "applicant", stats: { applications: total, shortlisted: byStatus.Shortlisted || 0, upcomingInterviews: upcoming, saved: (u.savedJobs || []).length, hired: byStatus.Hired || 0 }, byStatus });
});
