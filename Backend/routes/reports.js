const express = require("express");
const router = express.Router();
const AttendanceRecord = require("../models/AttendanceRecord");

// ✅ Existing: per-subject report
router.get("/attendance/subject/:code", async (req, res) => {
  if (req.query.api_key !== process.env.API_KEY_FOR_POWERBI) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { from, to } = req.query;

  try {
    const records = await AttendanceRecord.find({
      "subject.code": req.params.code,
      ...(from || to
        ? {
            date: {
              ...(from ? { $gte: new Date(from) } : {}),
              ...(to ? { $lte: new Date(to) } : {})
            }
          }
        : {})
    }).lean();

    res.json(records);
  } catch (e) {
    console.error("Subject report error:", e);
    res.status(500).json({ error: "Failed to fetch report" });
  }
});

// ✅ NEW: ALL subjects, ALL departments report (for Power BI)
router.get("/attendance/all", async (req, res) => {
  try {
    const { api_key, from, to } = req.query;

    // same API key check
    if (!api_key || api_key !== process.env.API_KEY_FOR_POWERBI) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // optional date filter
    const query = {};
    if (from || to) {
      query.date = {};
      if (from) query.date.$gte = new Date(from);
      if (to) query.date.$lte = new Date(to);
    }

    const allRecords = await AttendanceRecord.find(query)
      .lean()
      .sort({ date: 1 });

    res.json(allRecords);
  } catch (e) {
    console.error("All attendance report error:", e);
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

module.exports = router;
