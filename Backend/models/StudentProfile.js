const mongoose = require("mongoose");

const StudentProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: String,
    rollNo: String,
    dept: String,
    year: String,
    subjects: [
      {
        code: String,
        name: String
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentProfile", StudentProfileSchema);
