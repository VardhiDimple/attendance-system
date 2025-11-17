// C:\LT PRO\Backend\seedRichData.js
// Run with: node seedRichData.js  (while backend server is running)

require("dotenv").config();

const BASE = "http://localhost:4000/api";

// how many students & days
const TOTAL_STUDENTS = 200;
const TOTAL_DAYS = 5;

// departments + subjects
const DEPARTMENTS = [
  {
    code: "CSE",
    name: "Computer Science",
    subjects: [
      { code: "CSE101", name: "Python Programming", dept: "CSE" },
      { code: "CSE102", name: "Java Programming", dept: "CSE" },
      { code: "CSE103", name: "Web Technologies", dept: "CSE" }
    ]
  },
  {
    code: "ECE",
    name: "Electronics & Communication",
    subjects: [
      { code: "ECE201", name: "Signals & Systems", dept: "ECE" },
      { code: "ECE202", name: "Digital Electronics", dept: "ECE" }
    ]
  },
  {
    code: "EEE",
    name: "Electrical & Electronics",
    subjects: [
      { code: "EEE301", name: "Power Systems", dept: "EEE" },
      { code: "EEE302", name: "Machines", dept: "EEE" }
    ]
  },
  {
    code: "MECH",
    name: "Mechanical",
    subjects: [
      { code: "ME101", name: "Thermodynamics", dept: "MECH" },
      { code: "ME102", name: "Strength of Materials", dept: "MECH" }
    ]
  },
  {
    code: "CIVIL",
    name: "Civil Engineering",
    subjects: [
      { code: "CE101", name: "Structural Analysis", dept: "CIVIL" },
      { code: "CE102", name: "Concrete Technology", dept: "CIVIL" }
    ]
  },
  {
    code: "IT",
    name: "Information Technology",
    subjects: [
      { code: "IT201", name: "Data Structures", dept: "IT" },
      { code: "IT202", name: "Operating Systems", dept: "IT" }
    ]
  }
];

// names for variety
const FIRST_NAMES = [
  "Aarav","Isha","Rahul","Priya","Karthik","Sneha","Rohan","Ananya",
  "Vikram","Meera","Sanjay","Divya","Arjun","Nisha","Varun","Pooja"
];
const LAST_NAMES = [
  "Sharma","Reddy","Iyer","Patel","Verma","Naidu","Rao","Menon",
  "Gupta","Nair","Chowdhury","Singh","Yadav","Mishra"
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

// random helpers
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randomName() {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}
function randomYear() {
  return (1 + Math.floor(Math.random() * 4)).toString(); // "1".."4"
}

// ---------- FACULTY SETUP (40-ish faculties) ----------
function buildFacultyConfigs() {
  const facultyConfigs = [];
  DEPARTMENTS.forEach((dept) => {
    dept.subjects.forEach((subject, idx) => {
      // create 2 faculties per subject → many faculties total
      for (let i = 1; i <= 2; i++) {
        const email = `${subject.code.toLowerCase()}_fac${i}@example.com`;
        facultyConfigs.push({
          email,
          password: "Test123",
          name: `${subject.name} Faculty ${i}`,
          deptCode: dept.code,
          deptName: dept.name,
          subject
        });
      }
    });
  });
  return facultyConfigs;
}

// ensure faculty exists (signup+login+profile)
async function ensureFaculty(fac) {
  console.log(`Ensuring faculty ${fac.email} exists...`);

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
    console.log(`  Signup skipped for ${fac.email}: ${e.message}`);
  }

  const login = await api("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: fac.email,
      password: fac.password
    }),
  });
  const token = login.token;
  console.log(`  Login ok for ${fac.email}`);

  const profile = await api("/faculty/profile", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: fac.name,
      dob: "1980-01-01",
      qualification: "PhD",
      dept: fac.deptCode,
      subjectsHandled: [fac.subject],
    }),
  });

  console.log(`  Profile saved for ${fac.email}, subject ${fac.subject.code}`);
  return { token, subject: fac.subject, deptCode: fac.deptCode, profile };
}

// ---------- STUDENT CREATION (multi-dept, multi-subject) ----------
async function createStudents() {
  const students = [];
  console.log(`Creating up to ${TOTAL_STUDENTS} students across departments...`);

  for (let i = 1; i <= TOTAL_STUDENTS; i++) {
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    const deptCode = dept.code;

    const email = `stud${i}@example.com`;
    const password = "Test123";
    const name = randomName();
    const rollNo = `${deptCode}${String(i).padStart(3, "0")}`;
    const year = randomYear();

    // pick 1 or 2 random subjects from this dept
    const subs = [...dept.subjects];
    // shuffle small array
    subs.sort(() => Math.random() - 0.5);
    const subjectCount = subs.length > 1 ? 1 + Math.floor(Math.random() * 2) : 1;
    const chosenSubs = subs.slice(0, subjectCount);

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
        dept: deptCode,
        year,
        subjects: chosenSubs,
      }),
    });

    students.push({
      profileId: profile._id,
      name,
      rollNo,
      deptCode,
      subjects: chosenSubs.map((s) => s.code),
    });

    console.log(`  [${i}] profile saved: ${profile._id} (${deptCode}, year ${year})`);
  }

  console.log(`Students created/updated: ${students.length}`);
  return students;
}

// ---------- ATTENDANCE FOR EACH FACULTY+SUBJECT ----------
async function createAttendanceForFaculty(facToken, subject, deptCode, students) {
  console.log(`Creating attendance for subject ${subject.code} (${deptCode}), ${TOTAL_DAYS} days...`);

  // students enrolled in this subject & dept
  const enrolled = students.filter(
    (s) => s.deptCode === deptCode && s.subjects.includes(subject.code)
  );

  if (enrolled.length === 0) {
    console.log(`  No students enrolled for ${subject.code} in ${deptCode}, skipping.`);
    return;
  }

  for (let d = 0; d < TOTAL_DAYS; d++) {
    const date = new Date();
    date.setDate(date.getDate() - d); // today, yesterday, etc.

    const entries = enrolled.map((s) => ({
      studentId: s.profileId,
      status: Math.random() < 0.9 ? "present" : "absent", // 90% present
    }));

    const payload = {
      subject,
      date: date.toISOString(),
      entries,
    };

    try {
      const res = await api("/attendance/mark", {
        method: "POST",
        headers: { Authorization: `Bearer ${facToken}` },
        body: JSON.stringify(payload),
      });
      console.log(
        `  Day ${d + 1} [${subject.code}]: record ${res.recordId}, present=${res.presentCount}, absent=${res.absentCount}`
      );
    } catch (e) {
      console.log(
        `  [WARN] attendance failed for ${subject.code} day ${d + 1}: ${e.message}`
      );
      // continue with next day / faculty
    }
  }
}

async function main() {
  try {
    const facultyConfigs = buildFacultyConfigs();
    console.log(`Total faculty configs: ${facultyConfigs.length}`);

    const students = await createStudents();

    for (const fac of facultyConfigs) {
      const { token, subject, deptCode } = await ensureFaculty(fac);
      await createAttendanceForFaculty(token, subject, deptCode, students);
    }

    console.log("✅ Rich multi-dept, multi-faculty seeding complete.");
    process.exit(0);
  } catch (e) {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  }
}

main();
