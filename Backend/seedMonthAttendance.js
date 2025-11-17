require("dotenv").config();
const mongoose = require("mongoose");

const AttendanceRecord = require("./models/AttendanceRecord");
const StudentProfile = require("./models/StudentProfile");

const MONGO_URI = process.env.MONGO_URI;
const DAYS_BACK = 30;

const SUBJECTS = [
  { code: "CSE101", name: "Python", dept: "CSE" },
  { code: "CSE102", name: "Java", dept: "CSE" },
  { code: "ECE201", name: "Signals", dept: "ECE" },
  { code: "EEE301", name: "Power Systems", dept: "EEE" },
  { code: "IT202", name: "Operating Systems", dept: "IT" },
];

function skipSunday(date) {
  return date.getDay() === 0;
}

function rand() {
  return Math.random() < 0.9 ? "present" : "absent";
}

async function main() {
  try {
    console.log("Connecting...");
    await mongoose.connect(MONGO_URI);
    console.log("Connected.");

    const students = await StudentProfile.find().lean();

    if (!students.length) {
      console.log("No students found.");
      process.exit(0);
    }

    console.log("Students:", students.length);

    for (const subject of SUBJECTS) {
      const enrolled = students.filter(
        (s) => s.dept === subject.dept
      );

      if (!enrolled.length) continue;

      console.log(`Seeding subject ${subject.code} for ${enrolled.length} students`);

      for (let i = 0; i < DAYS_BACK; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);

        if (skipSunday(d)) continue;

        const entries = enrolled.map((s) => ({
          studentId: s._id,
          status: rand(),
        }));

        await AttendanceRecord.create({
          subject,
          facultyId: students[0]._id,     // simple placeholder
          totalStudents: entries.length,
          presentCount: entries.filter(e => e.status === "present").length,
          absentCount: entries.filter(e => e.status === "absent").length,
          entries,
          date: d,
        });

        console.log(`   Added: ${subject.code} ${d.toISOString().slice(0,10)}`);
      }
    }

    console.log("DONE ✔");
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

main();
