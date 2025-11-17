const express = require("express");
const router = express.Router();
const FacultyProfile = require("../models/FacultyProfile");
const auth = require("../middleware/auth");

router.post("/profile", auth, async (req, res) => {
  try {
    const profile = await FacultyProfile.findOneAndUpdate(
      { userId: req.user.userId },
      { ...req.body },
      { upsert: true, new: true }
    );
    res.json(profile);
  } catch (e) {
    res.status(500).json({ error: "Failed to save faculty profile" });
  }
});

module.exports = router;
