const mongoose = require("mongoose");

const AttendanceRecordSchema = new mongoose.Schema(
  {
    date: { type: Date, default: Date.now },

    subject: {
      code: String,
      name: String,
      dept: String
    },

    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "FacultyProfile" },

    totalStudents: Number,
    presentCount: Number,
    absentCount: Number,

    entries: [
      {
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: "StudentProfile" },
        status: { type: String, enum: ["present", "absent"] }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("AttendanceRecord", AttendanceRecordSchema);
