// C:\LT PRO\Backend\seedMultiFaculty.js
// Run with: node seedMultiFaculty.js  (while backend server is running)

require("dotenv").config();

const BASE = "http://localhost:4000/api";
const TOTAL_STUDENTS = 100;   // how many students
const TOTAL_DAYS = 5;         // how many days of attendance per faculty

// 3 different faculties, each with their own subject
const FACULTIES = [
  {
    email: "fac_py@example.com",
    password: "Test123",
    name: "Dr Python",
    dept: "CSE",
    subject: { code: "CSE101", name: "Python Programming", dept: "CSE" }
  },
  {
    email: "fac_java@example.com",
    password: "Test123",
    name: "Dr Java",
    dept: "CSE",
    subject: { code: "CSE102", name: "Java Programming", dept: "CSE" }
  },
  {
    email: "fac_db@example.com",
    password: "Test123",
    name: "Dr Database",
    dept: "CSE",
    subject: { code: "CSE103", name: "Database Systems", dept: "CSE" }
  }
];

const fetchFn = global.fetch;

// generic helper
async function api(path, options = {}) {
  const res = await fetchFn(BASE + path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }
  if (!res.ok) {
    console.log("API error", path, res.status, json);
    throw new Error(json.error || `Request failed: ${res.status}`);
  }
  return json;
}

// ensure one faculty user + profile, return { token, subject }
async function ensureFaculty(fac) {
  console.log(`Ensuring faculty ${fac.email} exists...`);

  // signup (ignore "Email exists")
  try {
    await api("/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        email: fac.email,
        password: fac.password,
        role: "faculty"
      }),
    });
    console.log(`  Signed up: ${fac.email}`);
  } catch (e) {
    console.log(`  Signup skipped (${e.message})`);
  }

  // login
  const login = await api("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: fac.email,
      password: fac.password
    }),
  });
  const token = login.token;
  console.log(`  Login ok for ${fac.email}`);

  // profile
  const profile = await api("/faculty/profile", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: fac.name,
      dob: "1980-01-01",
      qualification: "PhD",
      dept: fac.dept,
      subjectsHandled: [fac.subject],
    }),
  });

  console.log(`  Profile saved for ${fac.email}, subject ${fac.subject.code}`);
  return { token, subject: fac.subject, profile };
}

// create / update N students (all enrolled in CSE101 for simplicity)
async function createStudents() {
  const students = [];
  console.log(`Creating up to ${TOTAL_STUDENTS} students...`);

  for (let i = 1; i <= TOTAL_STUDENTS; i++) {
    const email = `stud${i}@example.com`;
    const password = "Test123";
    const name = `Student ${i}`;
    const rollNo = `CSE${String(i).padStart(3, "0")}`;
    const year = (i % 4) + 1;

    try {
      await api("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, role: "student" }),
      });
      console.log(`  [${i}] signup: ${email}`);
    } catch (e) {
      console.log(`  [${i}] signup skipped (${e.message})`);
    }

    const login = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const token = login.token;

    const profile = await api("/student/profile", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name,
        rollNo,
        dept: "CSE",
        year: String(year),
        subjects: [
          { code: "CSE101", name: "Python Programming" },   // enrolled to all 3 for example
          { code: "CSE102", name: "Java Programming" },
          { code: "CSE103", name: "Database Systems" }
        ],
      }),
    });

    students.push({
      profileId: profile._id,
      name,
      rollNo,
    });

    console.log(`  [${i}] profile saved: ${profile._id}`);
  }

  console.log(`Students created/updated: ${students.length}`);
  return students;
}

// create attendance records for each faculty+subject combo
async function createAttendanceForFaculty(facToken, subject, students) {
  console.log(`Creating attendance for subject ${subject.code}, ${TOTAL_DAYS} days...`);

  for (let d = 0; d < TOTAL_DAYS; d++) {
    const date = new Date();
    date.setDate(date.getDate() - d); // today, yesterday, ...

    const entries = students.map((s) => ({
      studentId: s.profileId,
      status: Math.random() < 0.9 ? "present" : "absent",
    }));

    const payload = {
      subject,
      date: date.toISOString(),
      entries,
    };

    const res = await api("/attendance/mark", {
      method: "POST",
      headers: { Authorization: `Bearer ${facToken}` },
      body: JSON.stringify(payload),
    });

    console.log(
      `  Day ${d + 1} [${subject.code}]: record ${res.recordId}, present=${res.presentCount}, absent=${res.absentCount}`
    );
  }
}

async function main() {
  try {
    // 1) students (once)
    const students = await createStudents();

    // 2) each faculty
    for (const fac of FACULTIES) {
      const { token, subject } = await ensureFaculty(fac);
      await createAttendanceForFaculty(token, subject, students);
    }

    console.log("✅ Multi-faculty seeding complete.");
    process.exit(0);
  } catch (e) {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  }
}

main();
