/* quiz.js - simple interest-based career quiz */

const box = document.getElementById("quizBox");
let index = 0;
const scores = {}; // tag -> points

function showQuestion() {
  const q = QUIZ[index];
  const pct = Math.round((index / QUIZ.length) * 100);

  box.innerHTML = `
    <div class="progress"><div style="width:${pct}%"></div></div>
    <p class="quiz-count">Question ${index + 1} of ${QUIZ.length}</p>
    <h2 class="quiz-q">${esc(q.q)}</h2>
    ${q.options.map((o, i) => `<button class="option" data-i="${i}">${esc(o.text)}</button>`).join("")}
  `;

  box.querySelectorAll(".option").forEach(btn => {
    btn.addEventListener("click", () => {
      const chosen = q.options[Number(btn.dataset.i)];
      chosen.tags.forEach(t => (scores[t] = (scores[t] || 0) + 1));
      index++;
      index < QUIZ.length ? showQuestion() : showResults();
    });
  });
}

function showResults() {
  // Score each career: sum of the user's points for that career's interest tags
  const ranked = CAREERS.map(c => {
    const pts = c.interests.reduce((sum, t) => sum + (scores[t] || 0), 0);
    return { career: c, pts };
  }).sort((a, b) => b.pts - a.pts);

  const top = ranked.slice(0, 5);
  const best = Math.max(top[0].pts, 1);

  box.innerHTML = `
    <div class="progress"><div style="width:100%"></div></div>
    <h2>Your top career matches</h2>
    <p class="section-sub">Based on your answers. Treat these as ideas to explore, not final decisions.</p>
    <div class="result-list">
      ${top.map(r => `
        <div class="card result-item">
          <div class="icon">${r.career.icon}</div>
          <div>
            <h3>${esc(r.career.title)}</h3>
            <p>${esc(r.career.summary)}</p>
            <button class="btn" style="margin-top:8px" onclick="openCareerModal('${r.career.id}')">View details</button>
          </div>
          <div class="match">${Math.round((r.pts / best) * 100)}%</div>
        </div>`).join("")}
    </div>
    <button class="btn secondary" id="retake">Retake quiz</button>
    <a class="btn" href="careers.html" style="margin-left:8px">Browse all careers</a>
  `;

  document.getElementById("retake").addEventListener("click", () => {
    index = 0;
    Object.keys(scores).forEach(k => delete scores[k]);
    showQuestion();
  });
}

initApp().then(showQuestion).catch(err => showLoadError(box, err));
