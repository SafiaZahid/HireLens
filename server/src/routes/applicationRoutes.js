const router = require("express").Router();
const c = require("../controllers/applicationController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);
router.post("/", authorize("applicant"), c.apply);
router.get("/", c.list);
router.get("/export", authorize("recruiter", "admin"), c.exportCsv); // before "/:id/..."
router.put("/:id/status", authorize("recruiter"), c.setStatus);
router.put("/:id/withdraw", authorize("applicant"), c.withdraw);

module.exports = router;
