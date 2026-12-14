/* validators.js - input rules, shared by all routes.
   The browser checks these too, but the server must ALWAYS check them,
   because anyone can skip the browser and call the API directly. */

const USERNAME_RE = /^[A-Za-z]{3,20}$/;           // letters only, 3 to 20
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkUsername(v) {
  if (typeof v !== "string" || !/^[A-Za-z]+$/.test(v)) return "Username must contain letters only (no numbers, spaces or symbols).";
  if (!USERNAME_RE.test(v)) return "Username must be 3 to 20 letters long.";
  return null;
}

function checkEmail(v) {
  if (typeof v !== "string" || v.length > 254 || !EMAIL_RE.test(v.trim())) return "Enter a valid email address.";
  return null;
}

function checkPassword(v) {
  if (typeof v !== "string" || v.length < 8 || !/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) {
    return "Password needs at least 8 characters with a letter and a number.";
  }
  if (v.length > 72) return "Password can be at most 72 characters.";
  return null;
}

/* Plain text field with length limits. Returns a trimmed string or null. */
function text(v, min, max) {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
}

module.exports = { checkUsername, checkEmail, checkPassword, text };
