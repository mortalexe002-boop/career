/* resources.js - fills the lists on resources.html from data.js */

function linkCards(items) {
  return items.map(r => `
    <a class="card" href="${r.url}" target="_blank" rel="noopener noreferrer">
      <h3>${esc(r.name)}</h3>
      <p>${esc(r.desc)}</p>
    </a>`).join("");
}

document.getElementById("learningList").innerHTML = linkCards(RESOURCES.learning);
document.getElementById("explorationList").innerHTML = linkCards(RESOURCES.exploration);
document.getElementById("tipsList").innerHTML = RESOURCES.tips.map(t => `
  <div class="card">
    <h3>${esc(t.title)}</h3>
    <p>${esc(t.text)}</p>
  </div>`).join("");
