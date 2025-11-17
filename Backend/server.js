require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// LOAD ROUTES
app.use("/api/auth", require("./routes/auth"));
app.use("/api/student", require("./routes/student"));
app.use("/api/faculty", require("./routes/faculty"));
app.use("/api/attendance", require("./routes/attendance"));
app.use("/api/reports", require("./routes/reports"));

app.get("/", (req, res) => {
  res.send("Attendance API is running. Try /api/ping");
});

// test API
app.get("/api/ping", (req, res) => {
  res.json({ ok: true, message: "pong" });
});

// CONNECT TO MONGODB AND START SERVER
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(process.env.PORT || 4000, () =>
      console.log("Server running on http://localhost:" + (process.env.PORT || 4000))
    );
  })
  .catch(err => console.error("MongoDB connection error:", err));
