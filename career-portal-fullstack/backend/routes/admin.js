/* routes/admin.js - everything here needs an admin login
   GET    /api/admin/stats
   GET    /api/admin/users
   PATCH  /api/admin/users/:id/role        { role: "user" | "admin" }
   POST   /api/admin/users/:id/password    { password }
   DELETE /api/admin/users/:id
   GET    /api/admin/messages
   PATCH  /api/admin/messages/:id          { is_read: true | false }
   DELETE /api/admin/messages/:id
   POST   /api/admin/careers
   PUT    /api/admin/careers/:id
   DELETE /api/admin/careers/:id */

const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { checkPassword, text } = require("../validators");
const { careerFromRow } = require("./public");

const router = express.Router();
router.use(requireAuth, requireAdmin);

const INTEREST_TAGS = ["tech", "logic", "build", "science", "help", "people", "business", "create", "lead", "organize"];

/* ---------------- stats ---------------- */
router.get("/stats", (req, res) => {
  const n = sql => db.prepare(sql).get().n;
  res.json({
    users: n("SELECT COUNT(*) AS n FROM users"),
    admins: n("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'"),
    careers: n("SELECT COUNT(*) AS n FROM careers"),
    saved: n("SELECT COUNT(*) AS n FROM saved_careers"),
    messages: n("SELECT COUNT(*) AS n FROM messages"),
    unread: n("SELECT COUNT(*) AS n FROM messages WHERE is_read = 0")
  });
});

/* ---------------- users ---------------- */
router.get("/users", (req, res) => {
  const rows = db.prepare(`
    SELECT u.id, u.username, u.email, u.role, u.created_at,
           (SELECT COUNT(*) FROM saved_careers s WHERE s.user_id = u.id) AS saved_count
    FROM users u ORDER BY u.created_at DESC, u.id DESC
  `).all();
  res.json(rows);
});

function findUser(req, res) {
  const id = Number(req.params.id);
  const user = Number.isInteger(id) ? db.prepare("SELECT id, username, role FROM users WHERE id = ?").get(id) : null;
  if (!user) res.status(404).json({ error: "User not found." });
  return user;
}

router.patch("/users/:id/role", (req, res) => {
  const user = findUser(req, res);
  if (!user) return;
  const { role } = req.body || {};
  if (role !== "user" && role !== "admin") return res.status(400).json({ error: "Role must be user or admin." });
  if (user.id === req.user.id) return res.status(400).json({ error: "You cannot change your own role." });

  db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, user.id);
  res.json({ message: `${user.username} is now ${role}.` });
});

router.post("/users/:id/password", (req, res) => {
  const user = findUser(req, res);
  if (!user) return;
  const err = checkPassword((req.body || {}).password);
  if (err) return res.status(400).json({ error: err });

  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(bcrypt.hashSync(req.body.password, 10), user.id);
  res.json({ message: `Password reset for ${user.username}.` });
});

router.delete("/users/:id", (req, res) => {
  const user = findUser(req, res);
  if (!user) return;
  if (user.id === req.user.id) return res.status(400).json({ error: "You cannot delete your own account here. Use your profile page." });

  db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
  res.json({ message: `Deleted ${user.username}.` });
});

/* ---------------- contact messages ---------------- */
router.get("/messages", (req, res) => {
  res.json(db.prepare("SELECT * FROM messages ORDER BY created_at DESC, id DESC").all());
});

router.patch("/messages/:id", (req, res) => {
  const result = db.prepare("UPDATE messages SET is_read = ? WHERE id = ?")
    .run((req.body || {}).is_read ? 1 : 0, Number(req.params.id));
  if (!result.changes) return res.status(404).json({ error: "Message not found." });
  res.json({ message: "Updated." });
});

router.delete("/messages/:id", (req, res) => {
  const result = db.prepare("DELETE FROM messages WHERE id = ?").run(Number(req.params.id));
  if (!result.changes) return res.status(404).json({ error: "Message not found." });
  res.json({ message: "Deleted." });
});

/* ---------------- careers ---------------- */
function cleanList(v, maxItems, maxLen) {
  if (!Array.isArray(v)) return null;
  const items = v.map(x => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
  if (items.length < 1 || items.length > maxItems || items.some(x => x.length > maxLen)) return null;
  return items;
}

/* Returns { value } with a clean career, or { error, field } */
function cleanCareer(body) {
  const b = body || {};
  const title = text(b.title, 2, 80);
  if (!title) return { error: "Title must be 2 to 80 characters.", field: "title" };
  const category = text(b.category, 2, 40);
  if (!category) return { error: "Category must be 2 to 40 characters.", field: "category" };
  const summary = text(b.summary, 10, 300);
  if (!summary) return { error: "Summary must be 10 to 300 characters.", field: "summary" };
  const icon = text(b.icon || "🎯", 1, 8);
  if (!icon) return { error: "Icon must be a short emoji.", field: "icon" };
  const education = text(b.education || "", 0, 400);
  if (education === null) return { error: "Education is too long (max 400).", field: "education" };
  const salary = text(b.salary || "", 0, 40);
  if (salary === null) return { error: "Salary text is too long (max 40).", field: "salary" };
  const growth = text(b.growth || "", 0, 40);
  if (growth === null) return { error: "Growth text is too long (max 40).", field: "growth" };
  const skills = cleanList(b.skills, 12, 60);
  if (!skills) return { error: "Add 1 to 12 skills (max 60 characters each).", field: "skills" };
  const path = cleanList(b.path, 10, 100);
  if (!path) return { error: "Add 1 to 10 career path steps (max 100 characters each).", field: "path" };
  const interests = Array.isArray(b.interests) ? [...new Set(b.interests)] : null;
  if (!interests || interests.some(t => !INTEREST_TAGS.includes(t))) {
    return { error: "Interests must come from: " + INTEREST_TAGS.join(", "), field: "interests" };
  }
  return { value: { title, category, icon, summary, education, salary, growth, skills, path, interests } };
}

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "career";
}

router.post("/careers", (req, res) => {
  const { value, error, field } = cleanCareer(req.body);
  if (error) return res.status(400).json({ error, field });

  let id = slugify(value.title);
  for (let i = 2; db.prepare("SELECT 1 FROM careers WHERE id = ?").get(id); i++) id = `${slugify(value.title)}-${i}`;

  db.prepare(`INSERT INTO careers (id, title, category, icon, summary, skills, education, salary, growth, path, interests)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, value.title, value.category, value.icon, value.summary, JSON.stringify(value.skills),
         value.education, value.salary, value.growth, JSON.stringify(value.path), JSON.stringify(value.interests));

  res.status(201).json(careerFromRow(db.prepare("SELECT * FROM careers WHERE id = ?").get(id)));
});

router.put("/careers/:id", (req, res) => {
  if (!db.prepare("SELECT 1 FROM careers WHERE id = ?").get(req.params.id)) {
    return res.status(404).json({ error: "Career not found." });
  }
  const { value, error, field } = cleanCareer(req.body);
  if (error) return res.status(400).json({ error, field });

  db.prepare(`UPDATE careers SET title=?, category=?, icon=?, summary=?, skills=?, education=?, salary=?, growth=?, path=?, interests=?
              WHERE id = ?`)
    .run(value.title, value.category, value.icon, value.summary, JSON.stringify(value.skills), value.education,
         value.salary, value.growth, JSON.stringify(value.path), JSON.stringify(value.interests), req.params.id);

  res.json(careerFromRow(db.prepare("SELECT * FROM careers WHERE id = ?").get(req.params.id)));
});

router.delete("/careers/:id", (req, res) => {
  const result = db.prepare("DELETE FROM careers WHERE id = ?").run(req.params.id); // saved bookmarks go too
  if (!result.changes) return res.status(404).json({ error: "Career not found." });
  res.json({ message: "Career deleted." });
});

module.exports = router;
