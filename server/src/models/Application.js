const mongoose = require("mongoose");

const STATUSES = ["Applied", "Shortlisted", "Interview Scheduled", "Rejected", "Hired", "Withdrawn"];

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    resumeUrl: { type: String, required: true },
    resumeFileId: { type: String, required: true },
    resumeName: String,
    coverNote: { type: String, trim: true, maxlength: 1500 },
    status: { type: String, enum: STATUSES, default: "Applied" },
    // Powers the application journey timeline shown to the applicant.
    history: [
      {
        status: { type: String, enum: STATUSES },
        at: { type: Date, default: Date.now },
        note: { type: String, maxlength: 300 },
        _id: false,
      },
    ],
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One application per applicant per job - enforced by the database, not just by code.
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ applicant: 1, appliedAt: -1 });

applicationSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Application", applicationSchema);
