
/* =========================================
   THROWIT - SCORING & DOUBLES
   ========================================= */

console.log("THROWIT SCORING LOADED");

const scoringStore = {
  get(key, fallback = []) {
    try {
      return JSON.parse(localStorage.getItem("throwIt_" + key)) || fallback;
    } catch (error) {
      return fallback;
    }
  },

  set(key, value) {
    localStorage.setItem("throwIt_" + key, JSON.stringify(value));
  }
};

let scoringGame = null;

function scoringCreatePage() {
  if (document.getElementById("throwItScoringPage")) return;

  const page = document.createElement("section");
  page.id = "throwItScoringPage";
  page.hidden = true;

  page.innerHTML = `
    <button class="back" onclick="throwItScoringBack()">← Back</button>
    <div id="throwItScoringContent"></div>
  `;

  document.body.appendChild(page);

  const style = document.createElement("style");
  style.textContent = `
    #throwItScoringPage {
      color: white;
      padding-bottom: 35px;
    }

    .ti-score-title {
      font-size: 27px;
      margin: 20px 0 8px;
    }

    .ti-score-subtitle {
      color: #aaa;
      margin-bottom: 22px;
    }

    .ti-score-card {
      background: #101c14;
      border: 1px solid #245c38;
      border-radius: 15px;
      padding: 18px;
      margin: 12px 0;
    }

    .ti-score-button {
      width: 100%;
      padding: 16px;
      margin: 7px 0;
      border: 1px solid #20d968;
      border-radius: 12px;
      background: #102719;
      color: white;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
    }

    .ti-score-button.primary {
      background: #20d968;
      color: #06140a;
    }

    .ti-score-button:disabled {
      opacity: .4;
      cursor: not-allowed;
    }

    .ti-score-input {
      width: 100%;
      box-sizing: border-box;
      padding: 15px;
      border-radius: 10px;
      border: 1px solid #398a55;
      background: #07130b;
      color: white;
      font-size: 20px;
      margin: 8px 0;
    }

    .ti-score-tabs {
      display: flex;
      gap: 8px;
      margin: 15px 0;
    }

    .ti-score-tabs button {
      flex: 1;
      padding: 12px 5px;
      background: #14251a;
      color: white;
      border: 1px solid #326b43;
      border-radius: 9px;
    }

    .ti-score-tabs button.active {
      background: #20d968;
      color: #06140a;
    }

    .ti-score-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin: 18px 0;
    }

    .ti-score-stat {
      background: #101c14;
      border: 1px solid #245c38;
      border-radius: 11px;
      padding: 12px 5px;
      text-align: center;
    }

    .ti-score-stat strong {
      display: block;
      color: #20d968;
      font-size: 22px;
      margin-top: 5px;
    }

    .ti-score-stat span {
      font-size: 11px;
      color: #aaa;
    }

    .ti-leader-row {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 13px 4px;
      border-bottom: 1px solid #294331;
    }

    .ti-leader-row strong {
      color: #20d968;
    }

    .ti-target-board {
      width: min(100%, 340px);
      display: block;
      margin: 20px auto;
      background: #080d09;
      border-radius: 50%;
      border: 5px solid #333;
    }

    .ti-hit-buttons {
      display: flex;
      gap: 12px;
      margin-top: 20px;
    }

    .ti-hit-buttons button {
      flex: 1;
      min-height: 65px;
      font-size: 20px;
    }

    .ti-score-message {
      min-height: 24px;
      color: #20d968;
      text-align: center;
      margin: 12px 0;
    }

    .ti-dart-number-buttons {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 7px;
      margin-top: 12px;
    }

    .ti-dart-number-buttons button {
      padding: 13px 2px;
      background: #14251a;
      color: white;
      border: 1px solid #326b43;
      border-radius: 8px;
      font-weight: bold;
    }

    .ti-dart-number-buttons button:active {
      background: #20d968;
      color: black;
    }

    .ti-score-name {
      color: #20d968;
      font-weight: bold;
      margin: 10px 0;
    }
  `;

  document.head.appendChild(style);
}

function scoringShow(content) {
  document.querySelectorAll("body > section").forEach(section => {
    section.hidden = true;
  });

  const page = document.getElementById("throwItScoringPage");
  page.hidden = false;

  document.getElementById("throwItScoringContent").innerHTML = content;
}

window.throwItScoringBack = function() {
  scoringGame = null;

  const page = document.getElementById("throwItScoringPage");
  if (page) page.hidden = true;

  if (typeof window.showPage === "function") {
    window.showPage("exercises");
  }
};

window.throwItOpenScoring = function() {
  scoringCreatePage();
  scoringShow(`
    <h2 class="ti-score-title">Scoring</h2>
    <p class="ti-score-subtitle">Choose your training mode.</p>

    <div class="ti-score-card">
      <h3>99 Darts</h3>
      <p>Score as many points as possible in 99 darts.</p>
      <button class="ti-score-button primary"
        onclick="throwItScoringLeaderboard('99darts')">
        Open 99 Darts
      </button>
    </div>
  `);
};

window.throwItOpenDoubles = function() {
  scoringCreatePage();
  scoringShow(`
    <h2 class="ti-score-title">Doubles</h2>
    <p class="ti-score-subtitle">Improve your accuracy on the main scoring numbers.</p>

    <div class="ti-score-card">
      <h3>20 Training</h3>
      <p>Keep hitting the 20 sector. Any scoring hit counts.</p>
      <button class="ti-score-button primary"
        onclick="throwItScoringLeaderboard('20')">
        Open 20 Training
      </button>
    </div>

    <div class="ti-score-card">
      <h3>19 Training</h3>
      <p>Keep hitting the 19 sector. Any scoring hit counts.</p>
      <button class="ti-score-button primary"
        onclick="throwItScoringLeaderboard('19')">
        Open 19 Training
      </button>
    </div>
  `);
};

function scoringGetTitle(mode) {
  if (mode === "99darts") return "99 Darts";
  return mode + " Training";
}

function scoringGetKey(mode) {
  return mode === "99darts"
    ? "99DartsLeaderboard"
    : mode + "TrainingLeaderboard";
}

window.throwItScoringLeaderboard = function(mode) {
  scoringCreatePage();

  const results = scoringStore.get(scoringGetKey(mode), []);
  const title = scoringGetTitle(mode);

  let rows = "";

  if (!results.length) {
    rows = `<p class="ti-score-subtitle">No results yet. Be the first!</p>`;
  } else {
    rows = results.map((result, index) => `
      <div class="ti-leader-row">
        <span>${index + 1}. ${scoringEscape(result.name)}</span>
        <strong>${result.score}${mode === "99darts" ? " points" : " hits"}</strong>
      </div>
    `).join("");
  }

  scoringShow(`
    <h2 class="ti-score-title">${title}</h2>
    <p class="ti-score-subtitle">Your personal top 5.</p>

    <div class="ti-score-card">
      <h3>Leaderboard</h3>
      ${rows}
    </div>

    <label for="tiScoringPlayerName">Player name</label>
    <input
      class="ti-score-input"
      id="tiScoringPlayerName"
      maxlength="20"
      placeholder="Enter your name"
      value="${scoringEscapeAttribute(localStorage.getItem("throwItPlayerName") || "Player")}"
    >

    <button class="ti-score-button primary"
      onclick="throwItScoringStart('${mode}')">
      Game On
    </button>
  `);
};

function scoringEscape(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function scoringEscapeAttribute(value) {
  return scoringEscape(value);
}

window.throwItScoringStart = function(mode) {
  const nameInput = document.getElementById("tiScoringPlayerName");
  const name = nameInput?.value.trim() || "Player";

  localStorage.setItem("throwItPlayerName", name);

  if (mode === "99darts") {
    scoringGame = {
      type: "99darts",
      name,
      score: 0,
      darts: 0,
      pending: [],
      entryMode: "total",
      multiplier: 1
    };

    scoringRender99();
    return;
  }

  scoringGame = {
    type: "training",
    mode,
    name,
    hits: 0,
    finished: false
  };

  scoringRenderTraining();
};

function scoringRender99() {
  if (!scoringGame || scoringGame.type !== "99darts") return;

  const game = scoringGame;
  const dartsLeft = 99 - game.darts;
  const average = game.darts
    ? (game.score / game.darts) * 3
    : 0;

  scoringShow(`
    <h2 class="ti-score-title">99 Darts</h2>
    <div class="ti-score-name">${scoringEscape(game.name)}</div>

    <div class="ti-score-stats">
      <div class="ti-score-stat">
        <span>DARTS LEFT</span>
        <strong>${dartsLeft}</strong>
      </div>
      <div class="ti-score-stat">
        <span>CURRENT SCORE</span>
        <strong>${game.score}</strong>
      </div>
      <div class="ti-score-stat">
        <span>3-DART AVG</span>
        <strong>${average.toFixed(1)}</strong>
      </div>
    </div>

    <div class="ti-score-card">
      <p>Darts thrown: ${game.darts} / 99</p>
      <div class="ti-score-tabs">
        <button class="${game.entryMode === "total" ? "active" : ""}"
          onclick="throwItScoringSetMode('total')">Total Score</button>
        <button class="${game.entryMode === "darts" ? "active" : ""}"
          onclick="throwItScoringSetMode('darts')">Individual Darts</button>
      </div>

      ${game.entryMode === "total" ? `
        <label for="tiVisitScore">Enter your visit score (0–180)</label>
        <input class="ti-score-input" id="tiVisitScore"
          type="number" min="0" max="180" placeholder="Visit score">
        <button class="ti-score-button primary"
          onclick="throwItScoringSubmitVisit()">Submit Visit</button>
      ` : `
        <p>Choose the multiplier, then the number for each dart.</p>
        <div class="ti-score-tabs">
          <button class="${game.multiplier === 1 ? "active" : ""}"
            onclick="throwItScoringMultiplier(1)">Single</button>
          <button class="${game.multiplier === 2 ? "active" : ""}"
            onclick="throwItScoringMultiplier(2)">Double</button>
          <button class="${game.multiplier === 3 ? "active" : ""}"
            onclick="throwItScoringMultiplier(3)">Triple</button>
        </div>
        <div class="ti-dart-number-buttons">
          ${Array.from({length:20}, (_,i) => i + 1).map(number => `
            <button onclick="throwItScoringAddDart(${number})">${number}</button>
          `).join("")}
          <button onclick="throwItScoringAddDart(25)">Bull</button>
          <button onclick="throwItScoringAddDart(0)">Miss</button>
        </div>
        <p id="tiPendingDarts">Darts in visit: ${game.pending.length} / 3</p>
        <button class="ti-score-button"
          onclick="throwItScoringUndoDart()">Undo Last Dart</button>
      `}
    </div>

    <p class="ti-score-message" id="tiScoringMessage"></p>
    <button class="ti-score-button" onclick="throwItScoringLeaderboard('99darts')">
      Leave Game
    </button>
  `);
};

window.throwItScoringSetMode = function(mode) {
  if (!scoringGame || scoringGame.type !== "99darts") return;
  if (scoringGame.pending.length) {
    alert("Finish or undo the current visit first.");
    return;
  }

  scoringGame.entryMode = mode;
  scoringRender99();
};

window.throwItScoringMultiplier = function(multiplier) {
  if (!scoringGame || scoringGame.type !== "99darts") return;
  scoringGame.multiplier = multiplier;
  scoringRender99();
};

window.throwItScoringSubmitVisit = function() {
  if (!scoringGame || scoringGame.type !== "99darts") return;

  const input = document.getElementById("tiVisitScore");
  const score = Number(input?.value);

  if (!input || input.value.trim() === "" ||
      !Number.isInteger(score) || score < 0 || score > 180) {
    alert("Enter a score between 0 and 180.");
    return;
  }

  scoringGame.score += score;
  scoringGame.darts += 3;

  scoringCheck99Finished();
};

window.throwItScoringAddDart = function(number) {
  if (!scoringGame || scoringGame.type !== "99darts") return;
  if (scoringGame.pending.length >= 3) return;

  const multiplier = number === 0 || number === 25
    ? (number === 25 ? Math.min(2, scoringGame.multiplier) : 1)
    : scoringGame.multiplier;

  scoringGame.pending.push({
    score: number * multiplier
  });

  if (scoringGame.pending.length === 3) {
    scoringGame.score += scoringGame.pending.reduce(
      (sum, dart) => sum + dart.score, 0
    );

    scoringGame.darts += 3;
    scoringGame.pending = [];

    scoringCheck99Finished();
    return;
  }

  scoringRender99();
};

window.throwItScoringUndoDart = function() {
  if (!scoringGame || scoringGame.type !== "99darts") return;
  scoringGame.pending.pop();
  scoringRender99();
};

function scoringCheck99Finished() {
  if (!scoringGame || scoringGame.type !== "99darts") return;

  if (scoringGame.darts >= 99) {
    const game = scoringGame;

    scoringSaveResult("99darts", game.name, game.score);

    scoringShow(`
      <h2 class="ti-score-title">Game Complete!</h2>
      <div class="ti-score-card">
        <h3>${scoringEscape(game.name)}</h3>
        <div class="ti-score-stats">
          <div class="ti-score-stat">
            <span>TOTAL SCORE</span>
            <strong>${game.score}</strong>
          </div>
          <div class="ti-score-stat">
            <span>DARTS</span>
            <strong>99</strong>
          </div>
          <div class="ti-score-stat">
            <span>3-DART AVG</span>
            <strong>${((game.score / 99) * 3).toFixed(1)}</strong>
          </div>
        </div>
      </div>
      <button class="ti-score-button primary"
        onclick="throwItScoringLeaderboard('99darts')">
        View Leaderboard
      </button>
    `);

    scoringGame = null;
    return;
  }

  scoringRender99();
}

function scoringSaveResult(mode, name, score) {
  const key = scoringGetKey(mode);
  const results = scoringStore.get(key, []);

  results.push({
    name,
    score,
    date: new Date().toISOString()
  });

  results.sort((a, b) => b.score - a.score);
  scoringStore.set(key, results.slice(0, 5));
}

function scoringRenderTraining() {
  if (!scoringGame || scoringGame.type !== "training") return;

  const game = scoringGame;
  const number = Number(game.mode);

  scoringShow(`
    <h2 class="ti-score-title">${number} Training</h2>
    <div class="ti-score-name">${scoringEscape(game.name)}</div>

    <div class="ti-score-stats">
      <div class="ti-score-stat">
        <span>HITS</span>
        <strong>${game.hits}</strong>
      </div>
      <div class="ti-score-stat">
        <span>TARGET</span>
        <strong>${number}</strong>
      </div>
      <div class="ti-score-stat">
        <span>STATUS</span>
        <strong>GO</strong>
      </div>
    </div>

    ${scoringCreateSectorSVG(number)}

    <p class="ti-score-subtitle" style="text-align:center">
      Hit anywhere inside the ${number} sector to continue.
    </p>

    <div class="ti-hit-buttons">
      <button class="ti-score-button primary"
        onclick="throwItScoringHit()">HIT</button>
      <button class="ti-score-button"
        onclick="throwItScoringMiss()">MISS</button>
    </div>
  `);
};

function scoringCreateSectorSVG(number) {
  return `
    <svg class="ti-target-board" viewBox="0 0 320 320"
      role="img" aria-label="Zoomed dartboard sector ${number}">
      <circle cx="160" cy="160" r="151" fill="#171717"/>
      <circle cx="160" cy="160" r="137" fill="#eee"/>
      <path d="M160 160 L117 29 A138 138 0 0 1 203 29 Z"
        fill="#171717" stroke="#aaa" stroke-width="2"/>
      <path d="M160 160 L117 29 A138 138 0 0 1 203 29 Z"
        fill="#20d968" opacity=".8"/>
      <path d="M160 160 L136 89 A75 75 0 0 1 184 89 Z"
        fill="#171717" stroke="#aaa" stroke-width="2"/>
      <path d="M160 160 L136 89 A75 75 0 0 1 184 89 Z"
        fill="#eee"/>
      <path d="M160 160 L117 29 A138 138 0 0 1 203 29"
        fill="none" stroke="#aaa" stroke-width="2"/>
      <path d="M160 160 L136 89 A75 75 0 0 1 184 89"
        fill="none" stroke="#aaa" stroke-width="2"/>
      <path d="M160 160 L117 29" stroke="#aaa" stroke-width="2"/>
      <path d="M160 160 L203 29" stroke="#aaa" stroke-width="2"/>
      <text x="160" y="20" text-anchor="middle"
        fill="white" font-size="18" font-weight="bold">${number}</text>
      <text x="160" y="175" text-anchor="middle"
        fill="#20d968" font-size="23" font-weight="bold">TARGET</text>
      <circle cx="160" cy="160" r="5" fill="#20d968"/>
    </svg>
  `;
}

window.throwItScoringHit = function() {
  if (!scoringGame || scoringGame.type !== "training") return;

  scoringGame.hits++;
  scoringRenderTraining();
};

window.throwItScoringMiss = function() {
  if (!scoringGame || scoringGame.type !== "training") return;

  const game = scoringGame;

  scoringSaveResult(game.mode, game.name, game.hits);
  scoringGame = null;

  throwItScoringLeaderboard(game.mode);
};

document.addEventListener("DOMContentLoaded", () => {
  scoringCreatePage();

  const buttons = document.querySelectorAll("#exercises .practice-row");

  buttons.forEach(button => {
    const label = button.textContent.trim().toLowerCase();

    if (label === "scoring") {
      button.onclick = window.throwItOpenScoring;
    }

    if (label === "doubles") {
      button.onclick = window.throwItOpenDoubles;
    }
  });

  console.log("ThrowIt Scoring & Doubles ready.");
});
