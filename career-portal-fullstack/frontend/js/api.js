/* ==========================================================
   api.js - talks to the backend. Load it BEFORE main.js.

   - API_BASE: where the backend lives.
       * Online (your real website address)  -> same server (empty base)
       * Opened from http://localhost:3000   -> same server (empty base)
       * Opened from Live Server (port 5500) -> backend at http://localhost:3000
   - The login token is kept in localStorage and sent with every request.
   ========================================================== */

// Only when the pages are opened with Live Server on your own computer (localhost + a port other
// than 3000) do we call the backend on port 3000. Everywhere else - including the live website -
// the pages and the API come from the same address.
const IS_LIVE_SERVER = (location.hostname === "localhost" || location.hostname === "127.0.0.1")
  && location.port !== "" && location.port !== "3000";
const API_BASE = IS_LIVE_SERVER ? "http://localhost:3000" : "";
const SESSION_KEY = "cc_session";     // { token, username, role }
const SAVED_KEY = "cc_saved_cache";   // copy of the user's saved career ids

/* ---------- session ---------- */
function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    return s && s.token ? s : null;
  } catch (e) { return null; }
}
function setSession(s) { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); }
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SAVED_KEY);
}

/* ---------- one function for every request ----------
   api("/api/careers")
   api("/api/login", { method: "POST", body: {...}, auth: false })
   Throws an Error with .message (shown to the user), .field and .status. */
async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const session = getSession();
  if (auth && session) headers.Authorization = "Bearer " + session.token;

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (e) {
    const err = new Error("Cannot reach the server. Start the backend first (run  npm start  inside the backend folder).");
    err.network = true;
    throw err;
  }

  let data = null;
  try { data = await res.json(); } catch (e) { /* no JSON body */ }

  if (!res.ok) {
    // Token expired or account removed: log out and go to login
    if (res.status === 401 && auth && session) {
      clearSession();
      location.href = "login.html?expired=1";
    }
    const err = new Error((data && data.error) || "Something went wrong (" + res.status + ").");
    err.status = res.status;
    err.field = data && data.field;
    throw err;
  }
  return data;
}

/* ---------- careers (from the database) ---------- */
let CAREERS = [];
async function loadCareers() {
  CAREERS = await api("/api/careers", { auth: false });
}

/* ---------- saved careers ---------- */
async function loadSaved() {
  if (!getSession()) return;
  try {
    const ids = await api("/api/saved");
    localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
    const badge = document.getElementById("savedCount");
    if (badge) badge.textContent = ids.length;
  } catch (e) { /* keep the cached list */ }
}

/* Load everything a page needs before it draws itself */
async function initApp() {
  await Promise.all([loadCareers(), loadSaved()]);
}

/* Friendly error card for pages that could not load data */
function showLoadError(el, err) {
  el.innerHTML = `
    <div class="card" style="grid-column:1/-1">
      <h3>Could not load data</h3>
      <p>${esc(err.message)}</p>
    </div>`;
}
