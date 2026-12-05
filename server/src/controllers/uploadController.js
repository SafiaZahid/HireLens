const { asyncHandler, HttpError, str } = require("../utils/helpers");
const storage = require("../utils/storage");

// GET /api/upload/auth?kind=resume|image  -> signed parameters for a direct ImageKit upload
exports.auth = asyncHandler(async (req, res) => {
  const kind = str(req.query.kind) || "resume";
  if (kind === "resume" && req.user.role !== "applicant") throw new HttpError(403, "Only applicants upload resumes.");
  res.json({ success: true, ...(await storage.getUploadAuth(kind)) });
});

// POST /api/upload/local?kind=&name=  (dev fallback only, raw body)
exports.local = asyncHandler(async (req, res) => {
  const kind = str(req.query.kind) || "resume";
  if (kind === "resume" && req.user.role !== "applicant") throw new HttpError(403, "Only applicants upload resumes.");
  const file = await storage.saveLocal({
    kind,
    userId: req.user._id.toString(),
    originalName: str(req.query.name),
    buffer: Buffer.isBuffer(req.body) ? req.body : null,
  });
  res.status(201).json({ success: true, ...file });
});
