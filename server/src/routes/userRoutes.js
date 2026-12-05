const router = require("express").Router();
const c = require("../controllers/userController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);

// "me" routes must be declared before "/:id"
router.put("/me", c.updateMe);
router.get("/me/saved", authorize("applicant"), c.savedJobs);
router.post("/me/saved/:jobId", authorize("applicant"), c.saveJob);
router.delete("/me/saved/:jobId", authorize("applicant"), c.unsaveJob);

router.get("/", authorize("admin"), c.list);
router.post("/", authorize("admin"), c.create);
router.put("/:id", authorize("admin"), c.adminUpdate);
router.delete("/:id", authorize("admin"), c.remove);

module.exports = router;
