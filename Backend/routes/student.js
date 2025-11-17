const express = require("express");
const router = express.Router();
const StudentProfile = require("../models/StudentProfile");
const auth = require("../middleware/auth");

router.post("/profile", auth, async (req, res) => {
  try {
    const profile = await StudentProfile.findOneAndUpdate(
      { userId: req.user.userId },
      { ...req.body },
      { upsert: true, new: true }
    );
    res.json(profile);
  } catch (e) {
    res.status(500).json({ error: "Failed to save student profile" });
  }
});

module.exports = router;
