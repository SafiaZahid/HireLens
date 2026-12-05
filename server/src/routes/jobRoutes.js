const router = require("express").Router();
const c = require("../controllers/jobController");
const { protect, optionalAuth, authorize } = require("../middleware/auth");

router.get("/", optionalAuth, c.list);
router.get("/insights", protect, authorize("applicant"), c.insights); // before "/:id"
router.get("/:id", optionalAuth, c.get);
router.post("/", protect, authorize("recruiter"), c.create);
router.put("/:id", protect, authorize("recruiter", "admin"), c.update);
router.delete("/:id", protect, authorize("recruiter", "admin"), c.remove);

module.exports = router;
