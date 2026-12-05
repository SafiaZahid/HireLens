const Interview = require("../models/Interview");
const Application = require("../models/Application");
const { asyncHandler, HttpError, str, toId } = require("../utils/helpers");
const { notify } = require("../utils/notify");

const MODES = ["Online", "In-Person", "Phone"];

const readWhere = (mode, value) => {
  const v = str(value);
  if (mode === "Online") {
    if (!/^https?:\/\/\S+\.\S+/i.test(v)) throw new HttpError(400, "Online interviews need a valid meeting link (https://...).");
  } else if (mode === "In-Person") {
    if (v.length < 3) throw new HttpError(400, "In-person interviews need an office address.");
  }
  return v.slice(0, 300) || undefined;
};

const futureDate = (v) => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, "Interview date and time are not valid.");
  if (d.getTime() < Date.now()) throw new HttpError(400, "Interview must be scheduled in the future.");
  return d;
};

const fmt = (d) => new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// POST /api/interviews  (recruiter) - only for Shortlisted applications of the recruiter's own jobs
exports.schedule = asyncHandler(async (req, res) => {
  const app = await Application.findById(toId(req.body.application, "application id")).populate("job", "title recruiter");
  if (!app) throw new HttpError(404, "Application not found.");
  if (!app.job || !app.job.recruiter.equals(req.user._id)) throw new HttpError(403, "You can only schedule interviews for your own job postings.");
  if (app.status !== "Shortlisted") throw new HttpError(400, "Interviews can only be scheduled for shortlisted candidates.");

  const mode = str(req.body.mode);
  if (!MODES.includes(mode)) throw new HttpError(400, "Mode must be Online, In-Person or Phone.");
  const scheduledDate = futureDate(req.body.scheduledDate);
  const where = readWhere(mode, req.body.meetingLinkOrLocation);

  const interview = await Interview.create({
    application: app._id,
    job: app.job._id,
    applicant: app.applicant,
    recruiter: req.user._id,
    scheduledDate,
    mode,
    meetingLinkOrLocation: where,
    notes: str(req.body.notes).slice(0, 1000) || undefined,
  });

  app.status = "Interview Scheduled";
  app.history.push({ status: "Interview Scheduled", note: `${mode} interview on ${fmt(scheduledDate)}` });
  await app.save();

  await notify(app.applicant, {
    type: "interview_scheduled",
    title: "Interview scheduled",
    message: `${app.job.title}: ${mode} interview on ${fmt(scheduledDate)}.`,
    link: "/applicant/interviews",
  });
  res.status(201).json({ success: true, message: "Interview scheduled. The candidate has been notified.", interview });
});

// GET /api/interviews  ?status=&upcoming=true
exports.list = asyncHandler(async (req, res) => {
  const user = req.user;
  const filter = {};
  if (user.role === "applicant") filter.applicant = user._id;
  else if (user.role === "recruiter") filter.recruiter = user._id;

  const status = str(req.query.status);
  if (status) {
    if (!["Scheduled", "Completed", "Cancelled"].includes(status)) throw new HttpError(400, "Invalid status filter.");
    filter.status = status;
  }
  if (str(req.query.upcoming) === "true") {
    filter.status = "Scheduled";
    filter.scheduledDate = { $gte: new Date() };
  }
  const interviews = await Interview.find(filter)
    .populate("job", "title location jobType")
    .populate("applicant", "name email phone profileImageUrl")
    .populate("recruiter", "name companyName companyLogoUrl")
    .populate("application", "status")
    .sort({ scheduledDate: 1 })
    .limit(500);
  res.json({ success: true, count: interviews.length, interviews });
});

// PUT /api/interviews/:id  (owner recruiter or admin) - reschedule, change mode, cancel or complete
exports.update = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(toId(req.params.id, "interview id")).populate("job", "title");
  if (!interview) throw new HttpError(404, "Interview not found.");
  if (req.user.role !== "admin" && !interview.recruiter.equals(req.user._id)) {
    throw new HttpError(403, "You can only manage your own interviews.");
  }
  const b = req.body || {};
  const app = await Application.findById(interview.application);
  const wantsEdit = b.scheduledDate !== undefined || b.mode !== undefined || b.meetingLinkOrLocation !== undefined;

  if (interview.status !== "Scheduled") throw new HttpError(400, `This interview is already ${interview.status.toLowerCase()} and can no longer be changed.`);

  let message = "Interview updated.";
  let notifyText;

  if (wantsEdit) {
    const mode = b.mode !== undefined ? str(b.mode) : interview.mode;
    if (!MODES.includes(mode)) throw new HttpError(400, "Mode must be Online, In-Person or Phone.");
    if (b.scheduledDate !== undefined) interview.scheduledDate = futureDate(b.scheduledDate);
    interview.mode = mode;
    interview.meetingLinkOrLocation = readWhere(mode, b.meetingLinkOrLocation !== undefined ? b.meetingLinkOrLocation : interview.meetingLinkOrLocation);
    notifyText = `${interview.job.title}: interview updated - ${mode}, ${fmt(interview.scheduledDate)}.`;
  }
  if (b.notes !== undefined) interview.notes = str(b.notes).slice(0, 1000);

  if (b.status !== undefined && b.status !== "Scheduled") {
    if (!["Completed", "Cancelled"].includes(b.status)) throw new HttpError(400, "Status must be Completed or Cancelled.");
    interview.status = b.status;
    if (b.status === "Cancelled") {
      if (app && app.status === "Interview Scheduled") {
        app.status = "Shortlisted";
        app.history.push({ status: "Shortlisted", note: "Interview cancelled" });
      }
      message = "Interview cancelled. The candidate is back in Shortlisted.";
      notifyText = `${interview.job.title}: your interview was cancelled. The recruiter may reschedule.`;
    } else {
      message = "Interview marked as completed.";
      const outcome = str(b.outcome);
      if (outcome) {
        if (!["Hired", "Rejected"].includes(outcome)) throw new HttpError(400, "Outcome must be Hired or Rejected.");
        if (app && app.status === "Interview Scheduled") {
          app.status = outcome;
          app.history.push({ status: outcome, note: "Decision after interview" });
          message = `Interview completed. Candidate marked as ${outcome}.`;
          notifyText = outcome === "Hired" ? `Congratulations - you were selected for ${interview.job.title}.` : `Your application for ${interview.job.title} was not taken forward.`;
        }
      }
    }
  }

  await interview.save();
  if (app) await app.save();
  if (notifyText) {
    await notify(interview.applicant, { type: "interview_updated", title: "Interview update", message: notifyText, link: "/applicant/interviews" });
  }
  res.json({ success: true, message, interview });
});
