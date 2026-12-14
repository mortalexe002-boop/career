/* contact.js - sends the contact form to the backend.
   Admins can read the messages in the admin panel. */

const contactForm = document.getElementById("contactForm");

contactForm.addEventListener("submit", async e => {
  e.preventDefault();
  const note = document.getElementById("formNote");
  const btn = contactForm.querySelector('button[type="submit"]');
  btn.disabled = true;

  try {
    const data = await api("/api/contact", {
      method: "POST",
      auth: false,
      body: {
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        topic: document.getElementById("topic").value,
        message: document.getElementById("msg").value
      }
    });
    note.className = "notice";
    note.textContent = data.message;
    note.style.display = "block";
    contactForm.reset();
  } catch (err) {
    note.className = "notice error";
    note.textContent = err.message;
    note.style.display = "block";
  }
  btn.disabled = false;
});
