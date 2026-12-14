/* db.js - opens the SQLite database, creates tables, adds starter data.
   The database is one file: backend/data/portal.db
   (Delete that file to start again from scratch.) */

const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

/* Where the database file lives (first match wins):
   1. DB_FILE                      full path to the file
   2. DATA_DIR                     folder, file is portal.db inside it
   3. RAILWAY_VOLUME_MOUNT_PATH    set automatically when a Railway volume is attached
   4. backend/data/portal.db       default for your own computer
   When hosting online, point one of these at a PERSISTENT disk or volume,
   otherwise the database is wiped on every restart. */
const dbFile = process.env.DB_FILE
  || (process.env.DATA_DIR && path.join(process.env.DATA_DIR, "portal.db"))
  || (process.env.RAILWAY_VOLUME_MOUNT_PATH && path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, "portal.db"))
  || path.join(__dirname, "data", "portal.db");
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
console.log("Database file:", dbFile);

const db = new Database(dbFile);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS careers (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    category   TEXT NOT NULL,
    icon       TEXT NOT NULL DEFAULT '🎯',
    summary    TEXT NOT NULL,
    skills     TEXT NOT NULL DEFAULT '[]',
    education  TEXT NOT NULL DEFAULT '',
    salary     TEXT NOT NULL DEFAULT '',
    growth     TEXT NOT NULL DEFAULT '',
    path       TEXT NOT NULL DEFAULT '[]',
    interests  TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS saved_careers (
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    career_id TEXT    NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    saved_at  TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, career_id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    topic      TEXT NOT NULL,
    message    TEXT NOT NULL,
    is_read    INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

/* ---- Starter careers (only when the table is empty) ---- */
if (db.prepare("SELECT COUNT(*) AS n FROM careers").get().n === 0) {
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "seed", "careers.json"), "utf8"));
  const insert = db.prepare(`
    INSERT INTO careers (id, title, category, icon, summary, skills, education, salary, growth, path, interests)
    VALUES (@id, @title, @category, @icon, @summary, @skills, @education, @salary, @growth, @path, @interests)
  `);
  db.transaction(list => {
    for (const c of list) {
      insert.run({
        ...c,
        skills: JSON.stringify(c.skills),
        path: JSON.stringify(c.path),
        interests: JSON.stringify(c.interests)
      });
    }
  })(seed);
  console.log(`Seeded ${seed.length} careers.`);
}

/* ---- First admin account (only when there is no admin yet) ---- */
if (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get().n === 0) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  if (username && password && /^[A-Za-z]{3,20}$/.test(username)) {
    try {
      db.prepare("INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
        .run(username, email, bcrypt.hashSync(password, 10));
      console.log(`Created first admin account: "${username}"`);
    } catch (e) {
      console.warn("Could not create the admin account:", e.message);
    }
  } else {
    console.warn("No admin exists. Set ADMIN_USERNAME (letters only) and ADMIN_PASSWORD in backend/.env, then restart.");
  }
}

module.exports = db;
