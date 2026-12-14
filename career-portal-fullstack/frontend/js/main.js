/* ==========================================================
   main.js - runs on every page.
   Builds the shared header and footer so you only edit the
   menu in ONE place. Also holds the shared helpers for
   login session, saved careers, dark mode and the career pop-up.
   ========================================================== */

/* ---------- Saved careers ----------
   The real list lives in the database (see api.js).
   A copy is kept in localStorage so cards can draw instantly. */
function getSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY)) || []; } catch (e) { return []; }
}
function setSavedLocal(list) { localStorage.setItem(SAVED_KEY, JSON.stringify(list)); }
function isSaved(id) { return getSaved().includes(id); }

function setSaveBtn(btn, saved) {
  btn.classList.toggle("saved", saved);
  if (btn.classList.contains("modal-save")) {
    btn.textContent = saved ? "♥ Saved" : "♡ Save career";
  } else {
    btn.textContent = saved ? "♥" : "♡";
  }
  btn.title = saved ? "Remove from saved" : "Save this career";
  btn.setAttribute("aria-label", btn.title);
}

function paintSaved(id, saved) {
  document.querySelectorAll('.save-btn[data-id="' + id + '"]').forEach(b => setSaveBtn(b, saved));
  const count = document.getElementById("savedCount");
  if (count) count.textContent = getSaved().length;
}

async function toggleSave(id, btn) {
  if (!getSession()) {
    location.href = "login.html?need=1";
    return;
  }
  const was = isSaved(id);
  // Update the screen first, then tell the server (undo if it fails)
  setSavedLocal(was ? getSaved().filter(x => x !== id) : [...getSaved(), id]);
  paintSaved(id, !was);
  try {
    await api("/api/saved/" + encodeURIComponent(id), { method: was ? "DELETE" : "POST" });
  } catch (e) {
    setSavedLocal(was ? [...getSaved(), id] : getSaved().filter(x => x !== id));
    paintSaved(id, was);
    alert(e.message);
    return;
  }
  document.dispatchEvent(new CustomEvent("savedchange"));
}

/* ---------- Header, footer, theme toggle, password toggles ---------- */
(function () {
  const pages = [
    { href: "index.html", label: "Home" },
    { href: "careers.html", label: "Explore Careers" },
    { href: "quiz.html", label: "Career Quiz" },
    { href: "resources.html", label: "Resources" },
    { href: "contact.html", label: "Contact" }
  ];

  const current = location.pathname.split("/").pop() || "index.html";
  const session = getSession();

  const links = pages
    .map(p => `<li><a href="${p.href}" class="${p.href === current ? "active" : ""}">${p.label}</a></li>`)
    .join("");

  const adminLink = session && session.role === "admin"
    ? `<li><a href="admin.html" class="${current === "admin.html" ? "active" : ""}">Admin</a></li>`
    : "";

  const authLinks = session
    ? `${adminLink}<li><a href="saved.html" class="${current === "saved.html" ? "active" : ""}">Saved (<span id="savedCount">${getSaved().length}</span>)</a></li>
       <li><a class="user-pill" href="profile.html" title="Your profile">${session.username.replace(/[^A-Za-z]/g, "")}</a></li>
       <li><button class="btn nav-btn" id="logoutBtn">Logout</button></li>`
    : `<li><a href="login.html" class="${current === "login.html" ? "active" : ""}">Login</a></li>
       <li><a href="register.html" class="btn nav-btn">Register</a></li>`;

  const header = `
    <header class="site-header">
      <div class="container nav">
        <a href="index.html" class="logo">Career<span>Compass</span></a>
        <button class="menu-btn" id="menuBtn" aria-label="Toggle menu">&#9776;</button>
        <ul class="nav-links" id="navLinks">
          ${links}${authLinks}
          <li><button class="theme-btn" id="themeBtn" aria-label="Toggle dark mode"></button></li>
        </ul>
      </div>
    </header>`;

  const footer = `
    <footer class="site-footer">
      <div class="container">
        <p>
          <a href="index.html">Home</a>
          <a href="careers.html">Careers</a>
          <a href="quiz.html">Quiz</a>
          <a href="resources.html">Resources</a>
          <a href="contact.html">Contact</a>
        </p>
        <p style="margin-top:10px">&copy; ${new Date().getFullYear()} CareerCompass. Guidance is general information, not a guarantee of outcomes.</p>
      </div>
    </footer>`;

  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);

  document.getElementById("menuBtn").addEventListener("click", () => {
    document.getElementById("navLinks").classList.toggle("open");
  });

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearSession();
      location.href = "index.html";
    });
  }

  /* Dark mode toggle */
  const themeBtn = document.getElementById("themeBtn");
  function paintThemeBtn() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    themeBtn.textContent = dark ? "☀️" : "🌙";
    themeBtn.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("cc_theme", next); } catch (e) {}
    paintThemeBtn();
  });
  paintThemeBtn();

  /* Show / hide button on every password field */
  document.querySelectorAll('input[type="password"]').forEach(input => {
    const wrap = document.createElement("div");
    wrap.className = "pw-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pw-toggle";
    btn.textContent = "Show";
    btn.setAttribute("aria-label", "Show or hide password");
    btn.addEventListener("click", () => {
      const hidden = input.type === "password";
      input.type = hidden ? "text" : "password";
      btn.textContent = hidden ? "Hide" : "Show";
    });
    wrap.appendChild(btn);
  });
})();

/* Small helper used by several pages: make text safe to put in HTML */
function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/* ---------- Shared career modal (Home, Careers, Saved, Quiz) ---------- */
function openCareerModal(id) {
  const c = CAREERS.find(x => x.id === id);
  if (!c) return;

  let backdrop = document.getElementById("careerModal");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "careerModal";
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><button class="modal-close" aria-label="Close">&times;</button><div id="modalBody"></div></div>`;
    document.body.appendChild(backdrop);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.classList.remove("open"); });
    backdrop.querySelector(".modal-close").addEventListener("click", () => backdrop.classList.remove("open"));
    document.addEventListener("keydown", e => { if (e.key === "Escape") backdrop.classList.remove("open"); });
  }

  document.getElementById("modalBody").innerHTML = `
    <div style="font-size:2.4rem">${c.icon}</div>
    <h2>${esc(c.title)}</h2>
    <p style="color:var(--muted)">${esc(c.summary)}</p>
    <div class="meta-row">
      <span class="tag">${esc(c.category)}</span>
      <span class="tag">Salary: ${esc(c.salary)}</span>
      <span class="tag">Growth: ${esc(c.growth)}</span>
    </div>
    <h4>Education needed</h4>
    <p>${esc(c.education)}</p>
    <h4>Key skills</h4>
    <ul>${c.skills.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
    <h4>Typical career path</h4>
    <ol class="steps">${c.path.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
    <p style="margin-top:18px">
      <button class="btn secondary save-btn modal-save" data-id="${c.id}" onclick="toggleSave('${c.id}', this)"></button>
    </p>
  `;
  setSaveBtn(document.querySelector("#modalBody .modal-save"), isSaved(c.id));
  backdrop.classList.add("open");
}

/* ---------- Build one career card (shared) ---------- */
function careerCardHTML(c) {
  const saved = isSaved(c.id);
  return `
    <article class="card has-save">
      <button class="save-btn ${saved ? "saved" : ""}" data-id="${c.id}"
              title="${saved ? "Remove from saved" : "Save this career"}"
              aria-label="${saved ? "Remove from saved" : "Save this career"}"
              onclick="toggleSave('${c.id}', this)">${saved ? "♥" : "♡"}</button>
      <div class="icon">${c.icon}</div>
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.summary)}</p>
      <span class="tag">${esc(c.category)}</span><br>
      <button class="btn" onclick="openCareerModal('${c.id}')">View details</button>
    </article>`;
}
