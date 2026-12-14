/* ==========================================================
   auth.js - Login and Register forms (talks to the backend).
   Rules: username = letters A-Z / a-z only (3 to 20 letters).
   The browser checks first for quick feedback, and the server
   checks the same rules again (it never trusts the browser).
   Helpers showNote / setError are also used by profile.js.
   ========================================================== */

const LETTERS_ONLY = /^[A-Za-z]+$/;

function showNote(el, text, isError) {
  el.textContent = text;
  el.className = "notice" + (isError ? " error" : "");
  el.style.display = "block";
}
function setError(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || "";
}

/* Remove anything that is not a letter while the user types or pastes */
document.querySelectorAll("input[data-letters]").forEach(input => {
  input.addEventListener("input", () => {
    const clean = input.value.replace(/[^A-Za-z]/g, "");
    if (clean !== input.value) {
      input.value = clean;
      setError(input.id + "Err", "Only letters (A-Z) are allowed in the username.");
    } else {
      setError(input.id + "Err", "");
    }
  });
});

function checkUsername(value, errId) {
  if (!LETTERS_ONLY.test(value)) {
    setError(errId, "Username must contain letters only (no numbers, spaces or symbols).");
    return false;
  }
  if (value.length < 3 || value.length > 20) {
    setError(errId, "Username must be 3 to 20 letters long.");
    return false;
  }
  setError(errId, "");
  return true;
}

/* Show a server error next to the right field (or in the note box) */
function showServerError(err, note) {
  const map = { username: "usernameErr", email: "emailErr", password: "passwordErr" };
  if (err.field && map[err.field]) setError(map[err.field], err.message);
  else showNote(note, err.message, true);
}

function setBusy(form, busy) {
  const btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = busy;
}

/* ---------------- Register ---------------- */
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  if (getSession()) location.replace("index.html");

  registerForm.addEventListener("submit", async e => {
    e.preventDefault();
    const note = document.getElementById("formNote");
    note.style.display = "none";

    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirm").value;

    let ok = checkUsername(username, "usernameErr");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("emailErr", "Enter a valid email address."); ok = false; }
    else setError("emailErr", "");

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("passwordErr", "Password needs at least 8 characters with a letter and a number."); ok = false;
    } else setError("passwordErr", "");

    if (password !== confirm) { setError("confirmErr", "Passwords do not match."); ok = false; }
    else setError("confirmErr", "");

    if (!ok) return;

    setBusy(registerForm, true);
    try {
      await api("/api/register", { method: "POST", auth: false, body: { username, email, password } });
      showNote(note, "Account created! Redirecting to login...", false);
      registerForm.reset();
      setTimeout(() => (location.href = "login.html?registered=1"), 1200);
    } catch (err) {
      showServerError(err, note);
      setBusy(registerForm, false);
    }
  });
}

/* ---------------- Login ---------------- */
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  if (getSession()) location.replace("index.html");

  const params = new URLSearchParams(location.search);
  const noteBox = document.getElementById("formNote");
  if (params.get("registered")) showNote(noteBox, "Registration successful. Please log in.", false);
  else if (params.get("expired")) showNote(noteBox, "Your session expired. Please log in again.", true);
  else if (params.get("need")) showNote(noteBox, "Please log in to continue.", false);

  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    const note = document.getElementById("formNote");
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    if (!checkUsername(username, "usernameErr")) return;
    if (!password) { setError("passwordErr", "Enter your password."); return; }
    setError("passwordErr", "");

    setBusy(loginForm, true);
    try {
      const data = await api("/api/login", { method: "POST", auth: false, body: { username, password } });
      setSession({ token: data.token, username: data.user.username, role: data.user.role });
      showNote(note, "Login successful! Redirecting...", false);
      const target = data.user.role === "admin" ? "admin.html" : "index.html";
      setTimeout(() => (location.href = target), 600);
    } catch (err) {
      showNote(note, err.message, true);
      setBusy(loginForm, false);
    }
  });
}
