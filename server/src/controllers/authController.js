const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { asyncHandler, HttpError, str } = require("../utils/helpers");

const sign = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

// POST /api/auth/register  (applicant or recruiter only - admins are created by an existing admin)
exports.register = asyncHandler(async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const role = str(req.body.role) || "applicant";

  if (!name || !email || !password) throw new HttpError(400, "Name, email and password are required.");
  if (role === "admin") throw new HttpError(403, "Admin accounts cannot be created through public registration.");
  if (!["applicant", "recruiter"].includes(role)) throw new HttpError(400, "Role must be applicant or recruiter.");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) throw new HttpError(400, "Password must contain letters and numbers.");
  if (role === "recruiter" && !str(req.body.companyName)) throw new HttpError(400, "Company name is required for recruiters.");

  if (await User.findOne({ email })) throw new HttpError(409, "An account with this email already exists.");

  const user = await User.create({
    name,
    email,
    password,
    role, // never taken blindly from the body: validated above
    phone: str(req.body.phone) || undefined,
    companyName: role === "recruiter" ? str(req.body.companyName) : undefined,
    isVerified: role !== "recruiter", // recruiters wait for admin verification
  });
  res.status(201).json({ success: true, token: sign(user), user });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!email || !password) throw new HttpError(400, "Email and password are required.");

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) throw new HttpError(401, "Invalid email or password.");
  if (!user.isActive) throw new HttpError(403, "Your account has been deactivated. Contact the platform admin.");

  res.json({ success: true, token: sign(user), user });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
