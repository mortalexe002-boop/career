/* scripts/setup-env.js - run once on your own computer:  npm run setup
   Creates backend/.env with a random JWT secret and a random admin password.
   It never overwrites an existing .env file. */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const file = path.join(__dirname, "..", ".env");
if (fs.existsSync(file)) {
  console.log("backend/.env already exists. Nothing changed.");
  process.exit(0);
}

const jwt = crypto.randomBytes(48).toString("hex");

// 14 characters: random letters and digits, always includes both
const letters = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const digits = "23456789";
const pick = set => set[crypto.randomInt(set.length)];
let pw = "";
for (let i = 0; i < 12; i++) pw += pick(letters);
pw += pick(digits) + pick(digits);
pw = pw.split("").sort(() => crypto.randomInt(3) - 1).join("");

fs.writeFileSync(file, [
  "PORT=3000",
  "JWT_SECRET=" + jwt,
  "ADMIN_USERNAME=admin",
  "ADMIN_EMAIL=admin@example.com",
  "ADMIN_PASSWORD=" + pw,
  "CLIENT_ORIGINS=",
  ""
].join("\n"));

console.log("\nCreated backend/.env");
console.log("Admin login ->  username: admin   password: " + pw);
console.log("(Change the password after your first login. Never share or upload the .env file.)\n");
