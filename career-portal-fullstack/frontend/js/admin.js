/* ==========================================================
   admin.js - admin panel (users, messages, careers).
   Every request goes to /api/admin/... and the SERVER checks that
   you are an admin. Hiding this page is only for convenience.
   ========================================================== */

const panel = document.getElementById("panel");
const tabBar = document.getElementById("tabs");
const INTEREST_TAGS = ["tech", "logic", "build", "science", "help", "people", "business", "create", "lead", "organize"];

let me = null;
let careersCache = [];
let currentTab = "overview";

const fmtDate = s => s ? new Date(s.replace(" ", "T") + "Z").toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "-";

function toast(text, isError) {
  const t = document.getElementById("toast");
  t.textContent = text;
  t.className = "toast show" + (isError ? " error" : "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = "toast"), 3200);
}

/* ---------------- Overview ---------------- */
async function renderOverview() {
  const s = await api("/api/admin/stats");
  const box = (n, label, tab) => `
    <div class="stat" ${tab ? `data-goto="${tab}" style="cursor:pointer"` : ""}>
      <strong>${n}</strong><span>${label}</span>
    </div>`;
  panel.innerHTML = `
    <div class="admin-stats">
      ${box(s.users, "Users", "users")}
      ${box(s.admins, "Admins", "users")}
      ${box(s.careers, "Careers", "careers")}
      ${box(s.saved, "Saved bookmarks")}
      ${box(s.messages, "Messages", "messages")}
      ${box(s.unread, "Unread messages", "messages")}
    </div>
    <div class="card" style="margin-top:22px">
      <h3>What you can do here</h3>
      <p>Users: promote or demote admins, reset a password, delete an account. Messages: read and clear what visitors send from the contact page.
         Careers: add, edit or delete careers. Changes show on the public website immediately.</p>
    </div>`;
}

/* ---------------- Users ---------------- */
async function renderUsers() {
  const users = await api("/api/admin/users");
  panel.innerHTML = `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Joined</th><th>Saved</th><th>Actions</th></tr></thead>
        <tbody>
          ${users.map(u => {
            const self = u.username === me.username;
            return `<tr>
              <td><strong>${esc(u.username)}</strong>${self ? ' <span class="hint">(you)</span>' : ""}</td>
              <td>${esc(u.email)}</td>
              <td><span class="badge ${u.role}">${u.role}</span></td>
              <td>${fmtDate(u.created_at)}</td>
              <td>${u.saved_count}</td>
              <td class="btn-row">
                ${self ? "" : `
                  <button class="btn small secondary" data-act="role" data-id="${u.id}" data-role="${u.role === "admin" ? "user" : "admin"}">${u.role === "admin" ? "Remove admin" : "Make admin"}</button>
                  <button class="btn small secondary" data-act="reset" data-id="${u.id}" data-name="${esc(u.username)}">Reset password</button>
                  <button class="btn small danger" data-act="del-user" data-id="${u.id}" data-name="${esc(u.username)}">Delete</button>`}
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;
}

/* ---------------- Messages ---------------- */
async function renderMessages() {
  const list = await api("/api/admin/messages");
  panel.innerHTML = list.length ? list.map(m => `
    <div class="card msg-card ${m.is_read ? "" : "unread"}" style="margin-bottom:14px">
      <div class="msg-head">
        <strong>${esc(m.name)}</strong>
        <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>
        <span class="tag" style="margin:0">${esc(m.topic)}</span>
        ${m.is_read ? "" : '<span class="badge unread-badge">New</span>'}
        <span class="hint" style="margin-left:auto">${fmtDate(m.created_at)}</span>
      </div>
      <p style="white-space:pre-wrap;margin:10px 0">${esc(m.message)}</p>
      <div class="btn-row">
        <button class="btn small secondary" data-act="read" data-id="${m.id}" data-read="${m.is_read ? 0 : 1}">${m.is_read ? "Mark unread" : "Mark read"}</button>
        <button class="btn small danger" data-act="del-msg" data-id="${m.id}">Delete</button>
      </div>
    </div>`).join("") : `<p class="empty">No messages yet.</p>`;
}

/* ---------------- Careers ---------------- */
async function renderCareers() {
  careersCache = await api("/api/careers", { auth: false });
  panel.innerHTML = `
    <p style="margin-bottom:14px"><button class="btn" data-act="career-add">+ Add career</button></p>
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th></th><th>Title</th><th>Category</th><th>Salary</th><th>Growth</th><th>Actions</th></tr></thead>
        <tbody>
          ${careersCache.map(c => `<tr>
            <td style="font-size:1.4rem">${esc(c.icon)}</td>
            <td><strong>${esc(c.title)}</strong></td>
            <td>${esc(c.category)}</td>
            <td>${esc(c.salary)}</td>
            <td>${esc(c.growth)}</td>
            <td class="btn-row">
              <button class="btn small secondary" data-act="career-edit" data-id="${esc(c.id)}">Edit</button>
              <button class="btn small danger" data-act="career-del" data-id="${esc(c.id)}" data-name="${esc(c.title)}">Delete</button>
            </td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function openCareerForm(career) {
  const c = career || { title: "", category: "", icon: "🎯", summary: "", education: "", salary: "", growth: "", skills: [], path: [], interests: [] };
  let backdrop = document.getElementById("adminModal");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "adminModal";
    backdrop.className = "modal-backdrop";
    document.body.appendChild(backdrop);
    backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.classList.remove("open"); });
  }
  const categories = [...new Set(careersCache.map(x => x.category))];

  backdrop.innerHTML = `
    <div class="modal">
      <button class="modal-close" type="button" id="cfClose" aria-label="Close">&times;</button>
      <h2>${career ? "Edit career" : "Add career"}</h2>
      <form id="careerForm" class="admin-form">
        <label>Title <input name="title" value="${esc(c.title)}" required maxlength="80"></label>
        <div class="two-col">
          <label>Category <input name="category" list="catList" value="${esc(c.category)}" required maxlength="40"></label>
          <label>Icon (emoji) <input name="icon" value="${esc(c.icon)}" maxlength="8"></label>
        </div>
        <datalist id="catList">${categories.map(x => `<option value="${esc(x)}">`).join("")}</datalist>
        <label>Summary <textarea name="summary" rows="2" required maxlength="300">${esc(c.summary)}</textarea></label>
        <label>Education needed <textarea name="education" rows="2" maxlength="400">${esc(c.education)}</textarea></label>
        <div class="two-col">
          <label>Salary <input name="salary" value="${esc(c.salary)}" maxlength="40" placeholder="e.g. Medium to High"></label>
          <label>Growth <input name="growth" value="${esc(c.growth)}" maxlength="40" placeholder="e.g. High"></label>
        </div>
        <label>Key skills (one per line) <textarea name="skills" rows="4">${esc(c.skills.join("\n"))}</textarea></label>
        <label>Career path steps (one per line, in order) <textarea name="path" rows="5">${esc(c.path.join("\n"))}</textarea></label>
        <fieldset>
          <legend>Interest tags (used by the quiz)</legend>
          ${INTEREST_TAGS.map(t => `<label class="check"><input type="checkbox" name="interest" value="${t}" ${c.interests.includes(t) ? "checked" : ""}> ${t}</label>`).join("")}
        </fieldset>
        <div class="notice error" id="cfErr"></div>
        <button class="btn" type="submit">${career ? "Save changes" : "Create career"}</button>
      </form>
    </div>`;
  backdrop.classList.add("open");

  document.getElementById("cfClose").addEventListener("click", () => backdrop.classList.remove("open"));

  document.getElementById("careerForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const el = f.elements; // safer than f.title (a form already has a built-in "title")
    const lines = v => v.split("\n").map(x => x.trim()).filter(Boolean);
    const body = {
      title: el.namedItem("title").value, category: el.namedItem("category").value, icon: el.namedItem("icon").value || "🎯",
      summary: el.namedItem("summary").value, education: el.namedItem("education").value,
      salary: el.namedItem("salary").value, growth: el.namedItem("growth").value,
      skills: lines(el.namedItem("skills").value), path: lines(el.namedItem("path").value),
      interests: [...f.querySelectorAll('input[name="interest"]:checked')].map(x => x.value)
    };
    try {
      if (career) await api("/api/admin/careers/" + encodeURIComponent(career.id), { method: "PUT", body });
      else await api("/api/admin/careers", { method: "POST", body });
      backdrop.classList.remove("open");
      toast(career ? "Career updated." : "Career created.");
      renderCareers().catch(err => showLoadError(panel, err));
    } catch (err) {
      const box = document.getElementById("cfErr");
      box.textContent = err.message;
      box.style.display = "block";
    }
  });
}

/* ---------------- Tabs + click handling ---------------- */
const renderers = { overview: renderOverview, users: renderUsers, messages: renderMessages, careers: renderCareers };

async function switchTab(name) {
  currentTab = name;
  tabBar.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
  panel.innerHTML = '<p class="empty">Loading...</p>';
  try { await renderers[name](); } catch (err) { showLoadError(panel, err); }
}

tabBar.addEventListener("click", e => {
  const t = e.target.closest(".tab");
  if (t) switchTab(t.dataset.tab);
});

panel.addEventListener("click", async e => {
  const goto = e.target.closest("[data-goto]");
  if (goto) return switchTab(goto.dataset.goto);

  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const { act, id } = btn.dataset;

  try {
    if (act === "role") {
      const r = await api(`/api/admin/users/${id}/role`, { method: "PATCH", body: { role: btn.dataset.role } });
      toast(r.message);
    } else if (act === "reset") {
      const pw = prompt(`New password for ${btn.dataset.name}\n(at least 8 characters, with a letter and a number):`);
      if (!pw) return;
      const r = await api(`/api/admin/users/${id}/password`, { method: "POST", body: { password: pw } });
      return toast(r.message);
    } else if (act === "del-user") {
      if (!confirm(`Delete user "${btn.dataset.name}" and their saved careers? This cannot be undone.`)) return;
      const r = await api(`/api/admin/users/${id}`, { method: "DELETE" });
      toast(r.message);
    } else if (act === "read") {
      await api(`/api/admin/messages/${id}`, { method: "PATCH", body: { is_read: btn.dataset.read === "1" } });
    } else if (act === "del-msg") {
      if (!confirm("Delete this message?")) return;
      await api(`/api/admin/messages/${id}`, { method: "DELETE" });
      toast("Message deleted.");
    } else if (act === "career-add") {
      return openCareerForm(null);
    } else if (act === "career-edit") {
      return openCareerForm(careersCache.find(c => c.id === id));
    } else if (act === "career-del") {
      if (!confirm(`Delete career "${btn.dataset.name}"? It will also disappear from users' saved lists.`)) return;
      await api(`/api/admin/careers/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast("Career deleted.");
    }
    await renderers[currentTab]();
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------------- Start ---------------- */
(async function () {
  if (!getSession()) { location.replace("login.html?need=1"); return; }
  try {
    me = await api("/api/me");
  } catch (err) {
    return showLoadError(panel, err);
  }
  if (me.role !== "admin") {
    tabBar.style.display = "none";
    panel.innerHTML = `<div class="card" style="text-align:center"><h3>Admins only</h3><p>Your account does not have access to this page.</p><a class="btn" href="index.html">Back to home</a></div>`;
    return;
  }
  switchTab("overview");
})();
