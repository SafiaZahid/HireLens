const router = require("express").Router();
const express = require("express");
const c = require("../controllers/uploadController");
const { protect } = require("../middleware/auth");

router.get("/auth", protect, c.auth);
router.post("/local", protect, express.raw({ type: () => true, limit: "6mb" }), c.local);

module.exports = router;
