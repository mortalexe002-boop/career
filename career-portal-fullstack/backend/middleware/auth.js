/* middleware/auth.js
   requireAuth  - the request must carry a valid login token
   requireAdmin - the logged-in user must also be an admin

   The user is re-read from the database on every request, so if an admin
   deletes or demotes someone, they lose access immediately. */

const jwt = require("jsonwebtoken");
const db = require("../db");

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Please log in." });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }

  const user = db.prepare("SELECT id, username, email, role, created_at FROM users WHERE id = ?").get(payload.id);
  if (!user) return res.status(401).json({ error: "Account no longer exists." });

  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  next();
}

module.exports = { requireAuth, requireAdmin };
