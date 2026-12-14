/* routes/me.js - the logged-in user's own profile and saved careers
   GET    /api/me                 profile
   PUT    /api/me/email           change email
   PUT    /api/me/password        change password
   DELETE /api/me                 delete own account (needs password)
   GET    /api/saved              list saved career ids
   POST   /api/saved/:careerId    save a career
   DELETE /api/saved/:careerId    un-save a career */

const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");
const { checkEmail, checkPassword } = require("../validators");

const me = express.Router();
const saved = express.Router();
me.use(requireAuth);
saved.use(requireAuth);

me.get("/", (req, res) => {
  const savedCount = db.prepare("SELECT COUNT(*) AS n FROM saved_careers WHERE user_id = ?").get(req.user.id).n;
  res.json({ ...req.user, saved_count: savedCount });
});

me.put("/email", (req, res) => {
  const { email } = req.body || {};
  const err = checkEmail(email);
  if (err) return res.status(400).json({ error: err, field: "email" });

  const clash = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?").get(email.trim(), req.user.id);
  if (clash) return res.status(409).json({ error: "Another account already uses this email.", field: "email" });

  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(email.trim(), req.user.id);
  res.json({ message: "Email updated.", email: email.trim() });
});

me.put("/password", (req, res) => {
  const { current, password } = req.body || {};
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);

  if (typeof current !== "string" || !bcrypt.compareSync(current, row.password_hash)) {
    return res.status(403).json({ error: "Current password is incorrect.", field: "current" });
  }
  const err = checkPassword(password);
  if (err) return res.status(400).json({ error: err, field: "password" });

  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(bcrypt.hashSync(password, 10), req.user.id);
  res.json({ message: "Password updated." });
});

me.delete("/", (req, res) => {
  const { password } = req.body || {};
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
  if (typeof password !== "string" || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(403).json({ error: "Password is incorrect.", field: "password" });
  }
  if (req.user.role === "admin") {
    const admins = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n;
    if (admins <= 1) return res.status(400).json({ error: "You are the only admin. Make another admin first." });
  }
  db.prepare("DELETE FROM users WHERE id = ?").run(req.user.id); // saved careers are removed automatically
  res.json({ message: "Account deleted." });
});

/* ---------------- saved careers ---------------- */
saved.get("/", (req, res) => {
  const rows = db.prepare("SELECT career_id FROM saved_careers WHERE user_id = ? ORDER BY saved_at").all(req.user.id);
  res.json(rows.map(r => r.career_id));
});

saved.post("/:careerId", (req, res) => {
  const career = db.prepare("SELECT id FROM careers WHERE id = ?").get(req.params.careerId);
  if (!career) return res.status(404).json({ error: "Career not found." });
  db.prepare("INSERT OR IGNORE INTO saved_careers (user_id, career_id) VALUES (?, ?)").run(req.user.id, career.id);
  res.status(201).json({ message: "Saved." });
});

saved.delete("/:careerId", (req, res) => {
  db.prepare("DELETE FROM saved_careers WHERE user_id = ? AND career_id = ?").run(req.user.id, req.params.careerId);
  res.json({ message: "Removed." });
});

module.exports = { me, saved };
