const router = require("express").Router();
const c = require("../controllers/interviewController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);
router.post("/", authorize("recruiter"), c.schedule);
router.get("/", c.list);
router.put("/:id", authorize("recruiter", "admin"), c.update);

module.exports = router;
