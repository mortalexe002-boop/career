/* server.js - starts the website + API.
   Run with:  npm start
   Then open: http://localhost:3000 */

require("dotenv").config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("\nMissing JWT_SECRET (needs at least 32 characters).");
  console.error("On your own computer run:  npm run setup   (creates backend/.env for you)");
  console.error("On a hosting service, add JWT_SECRET in its Variables / Environment settings.\n");
  process.exit(1);
}

const express = require("express");
const cors = require("cors");
const path = require("path");
require("./db"); // creates tables, starter careers and the first admin

const { router: publicRoutes } = require("./routes/public");
const authRoutes = require("./routes/auth");
const { me, saved } = require("./routes/me");
const adminRoutes = require("./routes/admin");

const app = express();
app.disable("x-powered-by");

/* Online, the host puts its own proxy in front of this server. Trusting it lets the
   rate limiter see each visitor's real IP address instead of the proxy's.
   Set NODE_ENV=production (or TRUST_PROXY=1) in your hosting settings. */
const isProduction = process.env.NODE_ENV === "production";
if (isProduction || process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

/* Basic security headers */
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (isProduction) res.setHeader("Strict-Transport-Security", "max-age=15552000");
  next();
});

/* Simple health check for hosting services */
app.get("/healthz", (req, res) => res.json({ ok: true }));

/* Which websites may call this API from a browser */
const extraOrigins = (process.env.CLIENT_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    const local = origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    cb(null, !origin || local || extraOrigins.includes(origin));
  }
}));

app.use(express.json({ limit: "50kb" }));

app.use("/api", publicRoutes);
app.use("/api", authRoutes);
app.use("/api/me", me);
app.use("/api/saved", saved);
app.use("/api/admin", adminRoutes);
app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

/* The website itself (so you can also use http://localhost:3000) */
app.use(express.static(path.join(__dirname, "..", "frontend")));

/* Bad JSON or any unexpected error */
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
  console.error(err);
  res.status(500).json({ error: "Server error. Please try again." });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nCareerCompass is running on port ${PORT}`);
  if (!isProduction) {
    console.log(`Website:      http://localhost:${PORT}`);
    console.log(`Admin panel:  http://localhost:${PORT}/admin.html\n`);
  }
});
