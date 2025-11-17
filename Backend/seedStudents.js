// C:\LT PRO\Backend\seedStudents.js
// Run with: node seedStudents.js  (while server is running on http://localhost:4000)
require("dotenv").config();

const BASE = "http://localhost:4000/api";
const TOTAL_STUDENTS = 100;      // change if you want more/less
const TOTAL_DAYS = 5;            // how many days of attendance to create
const SUBJECT = { code: "CSE101", name: "Python", dept: "CSE" };

// Node 18+ has global fetch. If you ever see "fetch is not defined",
// uncomment the next 2 lines and run: npm i node-fetch
// const nodeFetch = (...args) => import("node-fetch").then(m => m.default(...args));
// const fetchFn = global.fetch || nodeFetch;
const fetchFn = global.fetch;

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

async function ensureFaculty() {
  const email = "facseed@example.com";
  const password = "Test123";

  console.log("Ensuring seed faculty exists...");

  // try signup (ignore "Email exists" errors)
  try {
    await api("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, role: "faculty" }),
    });
    console.log("  Faculty signed up");
  } catch (e) {
    console.log("  Signup failed (probably already exists):", e.message);
  }

  // login to get token
  const login = await api("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const token = login.token;
  console.log("  Faculty login ok, got token");

  // create/update faculty profile with our subject
  await api("/faculty/profile", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: "Seed Faculty",
      dob: "1980-01-01",
      qualification: "PhD",
      dept: "CSE",
      subjectsHandled: [SUBJECT],
    }),
  });
  console.log("  Faculty profile saved with subject", SUBJECT.code);

  return token;
}

async function createStudents() {
  const students = [];
  console.log(`Creating up to ${TOTAL_STUDENTS} students...`);

  for (let i = 1; i <= TOTAL_STUDENTS; i++) {
    const email = `stud${i}@example.com`;
    const password = "Test123";
    const name = `Student ${i}`;
    const rollNo = `CSE${String(i).padStart(3, "0")}`;
    const year = (i % 4) + 1; // 1..4

    // signup (ignore if already exists)
    try {
      await api("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password, role: "student" }),
      });
      console.log(`  [${i}] signed up: ${email}`);
    } catch (e) {
      console.log(`  [${i}] signup skipped (${e.message})`);
    }

    // login
    const login = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const token = login.token;

    // create / update profile
    const profile = await api("/student/profile", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name,
        rollNo,
        dept: "CSE",
        year: String(year),
        subjects: [SUBJECT],
      }),
    });

    students.push({
      profileId: profile._id,
      email,
      rollNo,
      name,
    });

    console.log(`  [${i}] profile saved:`, profile._id);
  }

  console.log(`Finished student creation. Actually created/updated: ${students.length}`);
  return students;
}

async function createAttendance(facToken, students) {
  console.log(`Creating attendance for ${TOTAL_DAYS} days, ${students.length} students...`);

  for (let d = 0; d < TOTAL_DAYS; d++) {
    const date = new Date();
    date.setDate(date.getDate() - d); // today, yesterday, etc.

    const entries = students.map((s) => ({
      studentId: s.profileId,
      status: Math.random() < 0.9 ? "present" : "absent", // 90% present
    }));

    const payload = {
      subject: SUBJECT,
      date: date.toISOString(),
      entries,
    };

    const res = await api("/attendance/mark", {
      method: "POST",
      headers: { Authorization: `Bearer ${facToken}` },
      body: JSON.stringify(payload),
    });

    console.log(
      `  Day ${d + 1}: record ${res.recordId}, present=${res.presentCount}, absent=${res.absentCount}`
    );
  }

  console.log("Attendance seeding done.");
}

async function main() {
  try {
    const facToken = await ensureFaculty();
    const students = await createStudents();
    await createAttendance(facToken, students);
    console.log("✅ Seeding complete.");
    process.exit(0);
  } catch (e) {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  }
}

main();
