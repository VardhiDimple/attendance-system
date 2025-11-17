const express = require("express");
const router = express.Router();

const StudentProfile = require("../models/StudentProfile");
const AttendanceRecord = require("../models/AttendanceRecord");
const auth = require("../middleware/auth");

// ---------- GET: students for a subject (used by faculty UI) ----------
router.get("/subject/:code/students", auth, async (req, res) => {
  try {
    const subjectCode = req.params.code;

    const students = await StudentProfile.find({
      "subjects.code": subjectCode,
    }).lean();

    res.json(students);
  } catch (e) {
    console.error("Error fetching students for subject:", e);
    res.status(500).json({ error: "Failed to load students" });
  }
});

// ---------- POST: mark / update attendance ----------
router.post("/mark", auth, async (req, res) => {
  try {
    const facultyId = req.user.userId; // from JWT
    const { subject, date, entries } = req.body;

    if (!subject || !subject.code || !date || !Array.isArray(entries)) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    const jsDate = new Date(date);
    if (isNaN(jsDate.getTime())) {
      return res.status(400).json({ error: "Invalid date" });
    }

    const totalStudents = entries.length;
    const presentCount = entries.filter((e) => e.status === "present").length;
    const absentCount = totalStudents - presentCount;

    // we treat each calendar day as one record per subject+faculty
    const startOfDay = new Date(jsDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    // try to find an existing record for this subject + faculty + day
    let record = await AttendanceRecord.findOne({
      "subject.code": subject.code,
      facultyId,
      date: { $gte: startOfDay, $lt: endOfDay },
    });

    if (record) {
      // update existing record
      record.subject = {
        code: subject.code,
        name: subject.name,
        dept: subject.dept,
      };
      record.entries = entries;
      record.totalStudents = totalStudents;
      record.presentCount = presentCount;
      record.absentCount = absentCount;
      record.date = jsDate;
      await record.save();
    } else {
      // create new record
      record = await AttendanceRecord.create({
        subject: {
          code: subject.code,
          name: subject.name,
          dept: subject.dept,
        },
        facultyId,
        totalStudents,
        presentCount,
        absentCount,
        entries,
        date: jsDate,
      });
    }

    res.json({
      success: true,
      recordId: record._id,
      totalStudents,
      presentCount,
      absentCount,
    });
  } catch (e) {
    console.error("Attendance mark error:", e);
    res.status(500).json({ error: "Failed to save attendance" });
  }
});

module.exports = router;
