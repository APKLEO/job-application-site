const express = require("express");
const bodyParser = require("body-parser");
const fs = require("fs-extra");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const USERS_FILE = path.join(__dirname, "users.json");

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "views")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views/index.html"));
});

// Load and save users
async function loadUsers() {
  try {
    return await fs.readJSON(USERS_FILE);
  } catch {
    return {};
  }
}

async function saveUsers(users) {
  await fs.writeJSON(USERS_FILE, users, { spaces: 2 });
}

// Auth route
app.post("/auth", async (req, res) => {
  let { firstName, lastName, email, age, gender, city } = req.body;

  firstName = firstName.trim();
  lastName = lastName.trim();
  email = email.trim().toLowerCase();
  age = age.trim();
  gender = gender.trim();
  city = city.trim();

  if (!firstName || !lastName || !email || !age || !gender || !city) {
    return res.status(400).json({ status: "error", message: "All fields are required." });
  }

  if (!email.includes("@")) {
    return res.status(400).json({ status: "error", message: "Invalid email address." });
  }

  let users = await loadUsers();

  if (!users[email]) {
    users[email] = { firstName, lastName, email, age, gender, city, appliedAt: Date.now() };
    await saveUsers(users);
    return res.json({ status: "new", message: "Application submitted successfully!" });
  } else {
    return res.json({ status: "exists", message: "Welcome back! Your application is in progress." });
  }
});

// Dashboard route (1 hour = 3600000 ms)
app.get("/dashboard/:email", async (req, res) => {
  const email = req.params.email.trim().toLowerCase();
  let users = await loadUsers();

  if (!users[email]) return res.send("<h2>User not found</h2>");

  const user = users[email];
  const elapsed = Date.now() - user.appliedAt;

  if (elapsed >= 3600000) { // 1 hour
    // Congratulations card
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Congratulations</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet">
        <style>
          body { font-family:'Inter',sans-serif; background: linear-gradient(135deg, #6EE7B7, #3B82F6); display:flex; justify-content:center; align-items:center; height:100vh; margin:0; }
          .card { background:#ffffffee; padding:2.5rem; border-radius:16px; box-shadow:0 12px 25px rgba(0,0,0,0.15); text-align:center; width:450px; backdrop-filter: blur(10px);}
          h1 { color:#166534; font-size:28px; margin-bottom:1rem; }
          p { font-size:16px; color:#111827; margin:0.5rem 0; }
          .badge { display:inline-block; margin-top:1.5rem; padding:12px 24px; background:#22c55e; color:white; border-radius:10px; font-weight:600; font-size:16px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>🎉 Congratulations, ${user.firstName} ${user.lastName}!</h1>
          <p>You have successfully been selected as our new <b>Social Media Manager</b>.</p>
          <p>Welcome aboard! We’re excited to have you join the team 🚀</p>
          <div class="badge">You Got the Job</div>
        </div>
      </body>
      </html>
    `);
  } else {
    const remainingHours = Math.ceil((3600000 - elapsed)/3600000*60)/60; // optional if you want to show time left
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Application Status</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet">
        <style>
          body { font-family:'Inter',sans-serif; background: linear-gradient(135deg, #6EE7B7, #3B82F6); display:flex; justify-content:center; align-items:center; height:100vh; margin:0; }
          .card { background:#ffffffee; padding:2.5rem; border-radius:16px; box-shadow:0 12px 25px rgba(0,0,0,0.15); text-align:center; width:400px; backdrop-filter: blur(10px);}
          h2 { color:#92400e; font-size:22px; margin-bottom:1rem; }
          p { font-size:16px; color:#111827; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>⏳ Application Under Review</h2>
          <p>Hello ${user.firstName}, thank you for applying.</p>
          <p>Your application is still being processed. Please check back after 1 hour to see the result.</p>
        </div>
      </body>
      </html>
    `);
  }
});

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
