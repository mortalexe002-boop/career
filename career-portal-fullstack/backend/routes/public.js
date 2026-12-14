/* routes/public.js - open to everyone (no login)
   GET  /api/careers   all careers
   POST /api/contact   contact form message */

const express = require("express");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { checkEmail, text } = require("../validators");

const router = express.Router();

/* Turn a database row back into the shape the website expects */
function careerFromRow(r) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    icon: r.icon,
    summary: r.summary,
    skills: JSON.parse(r.skills),
    education: r.education,
    salary: r.salary,
    growth: r.growth,
    path: JSON.parse(r.path),
    interests: JSON.parse(r.interests)
  };
}

router.get("/careers", (req, res) => {
  const rows = db.prepare("SELECT * FROM careers ORDER BY created_at, rowid").all();
  res.json(rows.map(careerFromRow));
});

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.CONTACT_RATE_MAX || 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages from this device. Please try again later." }
});

router.post("/contact", contactLimiter, (req, res) => {
  const { name, email, topic, message } = req.body || {};

  const n = text(name, 2, 60);
  if (!n) return res.status(400).json({ error: "Please enter your name (2 to 60 characters).", field: "name" });
  const emailErr = checkEmail(email);
  if (emailErr) return res.status(400).json({ error: emailErr, field: "email" });
  const t = text(topic, 2, 80);
  if (!t) return res.status(400).json({ error: "Please choose a topic.", field: "topic" });
  const m = text(message, 10, 2000);
  if (!m) return res.status(400).json({ error: "Message must be 10 to 2000 characters.", field: "message" });

  db.prepare("INSERT INTO messages (name, email, topic, message) VALUES (?, ?, ?, ?)").run(n, email.trim(), t, m);
  res.status(201).json({ message: "Thanks! Your message has been received." });
});

module.exports = { router, careerFromRow };
