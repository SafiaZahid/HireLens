const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required."], trim: true, minlength: [2, "Name is too short."], maxlength: 80 },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address."],
    },
    password: { type: String, required: [true, "Password is required."], minlength: [8, "Password must be at least 8 characters."], select: false },
    phone: { type: String, trim: true, maxlength: 30 },
    role: { type: String, enum: ["admin", "recruiter", "applicant"], default: "applicant" },

    // Recruiter / company
    companyName: { type: String, trim: true, maxlength: 100 },
    companyAbout: { type: String, trim: true, maxlength: 1200 },
    companyWebsite: { type: String, trim: true, maxlength: 200 },
    companyLocation: { type: String, trim: true, maxlength: 100 },
    companyLogoUrl: String,
    companyLogoFileId: String,

    // Applicant
    headline: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 100 },
    profileImageUrl: String,
    profileImageFileId: String,
    resumeUrl: String,
    resumeFileId: String,
    resumeName: String,
    skills: { type: [String], default: [] },
    // Resume builder draft (sanitised on save in userController).
    resumeDraft: { type: mongoose.Schema.Types.Mixed },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],

    isActive: { type: Boolean, default: true },
    // Recruiters must be verified by an admin before they can publish jobs.
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre("save", async function hash(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
