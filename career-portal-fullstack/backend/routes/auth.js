/* routes/auth.js - POST /api/register, POST /api/login */

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { checkUsername, checkEmail, checkPassword } = require("../validators");

const router = express.Router();

/* Slow down password guessing */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_MAX || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." }
});

// Used so a wrong username takes as long as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-1", 10);

router.post("/register", authLimiter, (req, res) => {
  const { username, email, password } = req.body || {};

  let err = checkUsername(username);
  if (err) return res.status(400).json({ error: err, field: "username" });
  err = checkEmail(email);
  if (err) return res.status(400).json({ error: err, field: "email" });
  err = checkPassword(password);
  if (err) return res.status(400).json({ error: err, field: "password" });

  if (db.prepare("SELECT 1 FROM users WHERE username = ?").get(username)) {
    return res.status(409).json({ error: "That username is already taken. Try another.", field: "username" });
  }
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email.trim())) {
    return res.status(409).json({ error: "An account with this email already exists.", field: "email" });
  }

  db.prepare("INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)")
    .run(username, email.trim(), bcrypt.hashSync(password, 10));

  res.status(201).json({ message: "Account created." });
});

router.post("/login", authLimiter, (req, res) => {
  const { username, password } = req.body || {};

  const err = checkUsername(username);
  if (err) return res.status(400).json({ error: err, field: "username" });
  if (typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Enter your password.", field: "password" });
  }

  const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
  const ok = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) return res.status(401).json({ error: "Incorrect username or password." });

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: { username: user.username, role: user.role } });
});

module.exports = router;
