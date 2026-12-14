/* careers.js - search + filter on careers.html (careers come from the API) */

const grid = document.getElementById("careerGrid");
const searchInput = document.getElementById("searchInput");
const chipBox = document.getElementById("chips");
const sortSelect = document.getElementById("sortSelect");

let activeCategory = "All";

function render() {
  const term = searchInput.value.trim().toLowerCase();

  const list = CAREERS.filter(c => {
    const matchCat = activeCategory === "All" || c.category === activeCategory;
    const text = (c.title + " " + c.summary + " " + c.skills.join(" ")).toLowerCase();
    return matchCat && text.includes(term);
  });

  if (sortSelect.value === "az") {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }

  grid.innerHTML = list.length
    ? list.map(careerCardHTML).join("")
    : `<p class="empty">No careers match your search. Try a different word or category.</p>`;
}

initApp()
  .then(() => {
    // Build category chips from the data
    const categories = ["All", ...new Set(CAREERS.map(c => c.category))];
    chipBox.innerHTML = categories
      .map(cat => `<button class="chip ${cat === "All" ? "active" : ""}" data-cat="${esc(cat)}">${esc(cat)}</button>`)
      .join("");

    chipBox.addEventListener("click", e => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      chipBox.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === btn));
      render();
    });
    searchInput.addEventListener("input", render);
    sortSelect.addEventListener("change", render);

    render();

    // Allow links like careers.html?open=doctor
    const openId = new URLSearchParams(location.search).get("open");
    if (openId) openCareerModal(openId);
  })
  .catch(err => showLoadError(grid, err));
