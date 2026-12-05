const express = require("express");
const { protect } = require("../middleware/auth");
const stats = require("../controllers/statsController");
const n = require("../controllers/notificationController");

const statsRouter = express.Router();
statsRouter.get("/", protect, stats.stats);

const notificationRouter = express.Router();
notificationRouter.use(protect);
notificationRouter.get("/", n.list);
notificationRouter.put("/read-all", n.readAll);
notificationRouter.put("/:id/read", n.read);

module.exports = { statsRouter, notificationRouter };
