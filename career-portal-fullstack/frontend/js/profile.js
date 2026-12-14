/* ==========================================================
   profile.js - profile page for logged-in users (uses the API).
   Uses showNote / setError from auth.js.
   ========================================================== */

(async function () {
  if (!getSession()) { location.replace("login.html?need=1"); return; }

  let me;
  try {
    me = await api("/api/me");
    await loadSaved();
  } catch (err) {
    document.querySelector(".profile-grid").innerHTML =
      `<div class="card"><h3>Could not load your profile</h3><p>${esc(err.message)}</p></div>`;
    return;
  }

  function fill() {
    document.getElementById("avatar").textContent = me.username.charAt(0).toUpperCase();
    document.getElementById("pName").textContent = me.username + (me.role === "admin" ? " (admin)" : "");
    document.getElementById("pEmail").textContent = me.email;
    document.getElementById("pSince").textContent = me.created_at
      ? new Date(me.created_at.replace(" ", "T") + "Z").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
      : "-";
    document.getElementById("pSaved").textContent = getSaved().length;
  }
  fill();

  /* ----- Change email ----- */
  document.getElementById("emailForm").addEventListener("submit", async e => {
    e.preventDefault();
    const note = document.getElementById("emailNote");
    note.style.display = "none";
    const email = document.getElementById("newEmail").value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("newEmailErr", "Enter a valid email address.");
      return;
    }
    setError("newEmailErr", "");

    try {
      const data = await api("/api/me/email", { method: "PUT", body: { email } });
      me.email = data.email;
      fill();
      e.target.reset();
      showNote(note, "Email updated.", false);
    } catch (err) {
      if (err.field === "email") setError("newEmailErr", err.message);
      else showNote(note, err.message, true);
    }
  });

  /* ----- Change password ----- */
  document.getElementById("passForm").addEventListener("submit", async e => {
    e.preventDefault();
    const note = document.getElementById("passNote");
    note.style.display = "none";

    const cur = document.getElementById("curPass").value;
    const next = document.getElementById("newPass").value;
    const next2 = document.getElementById("newPass2").value;

    let ok = true;
    if (!cur) { setError("curPassErr", "Enter your current password."); ok = false; } else setError("curPassErr", "");

    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
      setError("newPassErr", "Password needs at least 8 characters with a letter and a number."); ok = false;
    } else setError("newPassErr", "");

    if (next !== next2) { setError("newPass2Err", "Passwords do not match."); ok = false; } else setError("newPass2Err", "");
    if (!ok) return;

    try {
      await api("/api/me/password", { method: "PUT", body: { current: cur, password: next } });
      e.target.reset();
      showNote(note, "Password updated.", false);
    } catch (err) {
      if (err.field === "current") setError("curPassErr", err.message);
      else if (err.field === "password") setError("newPassErr", err.message);
      else showNote(note, err.message, true);
    }
  });

  /* ----- Delete account ----- */
  document.getElementById("deleteBtn").addEventListener("click", async () => {
    if (!confirm("Delete your account and saved careers? This cannot be undone.")) return;
    const password = prompt("Enter your password to confirm:");
    if (!password) return;
    try {
      await api("/api/me", { method: "DELETE", body: { password } });
      clearSession();
      location.href = "index.html";
    } catch (err) {
      alert(err.message);
    }
  });
})();
