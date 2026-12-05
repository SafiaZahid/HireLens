const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Job title is required."], trim: true, maxlength: 120 },
    description: { type: String, required: [true, "Job description is required."], trim: true, maxlength: 6000 },
    requirements: { type: [String], default: [] },
    // Skills drive the FitLens score (the signature feature).
    skills: {
      type: [String],
      default: [],
      validate: { validator: (v) => v.length >= 1, message: "Add at least one skill - it powers the FitLens match score." },
    },
    location: { type: String, required: [true, "Location is required."], trim: true, maxlength: 100 },
    jobType: { type: String, enum: ["Full-Time", "Part-Time", "Remote", "Internship"], required: true },
    salaryRange: { type: String, trim: true, maxlength: 80 },
    salaryMin: { type: Number, min: 0 },
    salaryMax: { type: Number, min: 0 },
    deadline: Date,
    status: { type: String, enum: ["Open", "Closed"], default: "Open" },
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ recruiter: 1 });

module.exports = mongoose.model("Job", jobSchema);
