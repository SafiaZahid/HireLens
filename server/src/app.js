require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const storage = require("./utils/storage");

const app = express();
// Behind Vercel's proxy: needed so rate limiting sees the real client IP.
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

// Local dev-storage files (only populated when ImageKit is not configured and NODE_ENV != production).
app.use("/uploads", express.static(storage.UPLOAD_DIR, { index: false, dotfiles: "deny" }));

app.get("/api/health", (_req, res) =>
  res.json({ success: true, message: "HireLens API is running", storage: storage.mode() })
);

const { statsRouter, notificationRouter } = require("./routes/miscRoutes");
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/jobs", require("./routes/jobRoutes"));
app.use("/api/applications", require("./routes/applicationRoutes"));
app.use("/api/interviews", require("./routes/interviewRoutes"));
app.use("/api/upload", require("./routes/uploadRoutes"));
app.use("/api/stats", statsRouter);
app.use("/api/notifications", notificationRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
