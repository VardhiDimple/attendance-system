const mongoose = require("mongoose");

const FacultyProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: String,
    dob: String,
    qualification: String,
    dept: String,
    subjectsHandled: [
      {
        code: String,
        name: String
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("FacultyProfile", FacultyProfileSchema);
