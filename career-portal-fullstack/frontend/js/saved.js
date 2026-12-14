/* saved.js - shows the careers the logged-in user bookmarked */

const savedGrid = document.getElementById("savedGrid");

function renderSaved() {
  if (!getSession()) {
    savedGrid.innerHTML = `
      <div class="card" style="grid-column:1/-1;text-align:center">
        <h3>Please log in to see your saved careers</h3>
        <p>Saved careers are kept per account.</p>
        <a class="btn" href="login.html?need=1">Login</a>
      </div>`;
    return;
  }

  const list = getSaved().map(id => CAREERS.find(c => c.id === id)).filter(Boolean);

  savedGrid.innerHTML = list.length
    ? list.map(careerCardHTML).join("")
    : `<div class="card" style="grid-column:1/-1;text-align:center">
         <h3>Nothing saved yet</h3>
         <p>Tap the ♡ on any career to keep it here.</p>
         <a class="btn" href="careers.html">Explore careers</a>
       </div>`;
}

initApp()
  .then(() => {
    renderSaved();
    // When a career is un-saved on this page, refresh the list
    document.addEventListener("savedchange", renderSaved);
  })
  .catch(err => showLoadError(savedGrid, err));
