
/* =========================================
   THROWIT - RANDOM CHECKOUTS + BULL PRACTICE
   ========================================= */

console.log("THROWIT CHECKOUT + BULL LOADED");

(function () {
  "use strict";

  // =====================================
  // STORAGE
  // =====================================

  const storage = {
    get(key, fallback) {
      try {
        return JSON.parse(localStorage.getItem("throwIt_" + key)) ?? fallback;
      } catch (error) {
        return fallback;
      }
    },

    set(key, value) {
      localStorage.setItem("throwIt_" + key, JSON.stringify(value));
    }
  };

  // =====================================
  // STYLES
  // =====================================

  function addStyles() {
    if (document.getElementById("throwItExtraStyles")) return;

    const style = document.createElement("style");
    style.id = "throwItExtraStyles";

    style.textContent = `
      .ti-panel {
        background: linear-gradient(145deg, #10251a, #07110c);
        border: 1px solid #20d968;
        border-radius: 20px;
        padding: 22px;
        margin: 18px 0;
        color: white;
        box-shadow: 0 8px 30px rgba(0,0,0,.25);
      }

      .ti-title {
        color: #39ff14;
        text-align: center;
        font-size: 27px;
        margin: 5px 0 15px;
      }

      .ti-score {
        font-size: 48px;
        font-weight: 900;
        text-align: center;
        color: #39ff14;
        margin: 15px 0;
      }

      .ti-button {
        background: #20d968;
        color: #061008;
        border: none;
        border-radius: 11px;
        padding: 12px 17px;
        font-weight: 800;
        cursor: pointer;
        margin: 5px;
      }

      .ti-button.secondary {
        background: #193b28;
        color: white;
        border: 1px solid #20d968;
      }

      .ti-button:disabled {
        opacity: .4;
        cursor: not-allowed;
      }

      .ti-mode-row, .ti-multiplier-row {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        margin: 15px 0;
      }

      .ti-number-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 8px;
        margin: 15px 0;
      }

      .ti-number-grid button {
        min-height: 48px;
        font-size: 17px;
      }

      .ti-number-grid button.active,
      .ti-button.active {
        background: white;
        color: #07110c;
        outline: 2px solid #39ff14;
      }

      .ti-stat-row {
        display: flex;
        justify-content: space-around;
        gap: 10px;
        flex-wrap: wrap;
        text-align: center;
        margin: 15px 0;
      }

      .ti-stat {
        background: rgba(32,217,104,.10);
        border: 1px solid rgba(32,217,104,.35);
        border-radius: 12px;
        padding: 12px;
        flex: 1;
        min-width: 90px;
      }

      .ti-stat strong {
        display: block;
        color: #39ff14;
        font-size: 25px;
        margin-top: 5px;
      }

      .ti-message {
        text-align: center;
        color: #39ff14;
        min-height: 25px;
        font-weight: 700;
        margin: 12px 0;
      }

      .ti-input {
        width: 100%;
        box-sizing: border-box;
        padding: 13px;
        margin: 7px 0;
        border-radius: 9px;
        border: 1px solid #20d968;
        background: #07110c;
        color: white;
        font-size: 17px;
      }

      .ti-dart-entry {
        border: 1px solid rgba(32,217,104,.5);
        border-radius: 14px;
        padding: 14px;
        margin: 15px 0;
        background: rgba(32,217,104,.07);
      }

      .ti-dart-list {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        margin: 12px 0;
        min-height: 35px;
      }

      .ti-dart-chip {
        background: #193b28;
        border: 1px solid #20d968;
        color: white;
        border-radius: 9px;
        padding: 9px 13px;
        font-weight: 800;
      }

      .ti-leaderboard {
        width: 100%;
        border-collapse: collapse;
        margin-top: 15px;
      }

      .ti-leaderboard td,
      .ti-leaderboard th {
        padding: 12px 8px;
        border-bottom: 1px solid #245237;
        text-align: left;
      }

      .ti-leaderboard th {
        color: #39ff14;
      }

      .ti-bull-board {
        width: min(85vw, 390px);
        height: min(85vw, 390px);
        margin: 15px auto;
        overflow: hidden;
        border-radius: 50%;
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
        background: #101010;
        border: 3px solid #20d968;
      }

      .ti-bull-board > div {
        width: 100%;
        height: 100%;
        transform: scale(1.25);
        transform-origin: center;
      }

      .ti-bull-board canvas,
      .ti-bull-board svg {
        width: 100% !important;
        height: 100% !important;
      }

      .ti-bull-actions {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 9px;
        margin-top: 18px;
      }

      .ti-bull-actions button {
        min-height: 65px;
        font-size: 17px;
      }

      .ti-bull-actions .miss {
        background: #333;
        color: white;
      }

      .ti-bull-actions .outer {
        background: #d6d6d6;
        color: #111;
      }

      .ti-bull-actions .bull {
        background: #20d968;
        color: #061008;
      }

      .ti-result {
        text-align: center;
        padding: 25px 12px;
      }

      .ti-result h2 {
        color: #39ff14;
        font-size: 30px;
      }

      @media (max-width: 480px) {
        .ti-panel { padding: 15px; }
        .ti-number-grid { grid-template-columns: repeat(4, 1fr); }
      }
    `;

    document.head.appendChild(style);
  }

  // =====================================
  // RANDOM CHECKOUTS
  // =====================================

  let checkoutGame = null;

  const possibleDartScores = [0];

  for (let n = 1; n <= 20; n++) {
    possibleDartScores.push(n, n * 2, n * 3);
  }

  possibleDartScores.push(25, 50);

  function isCheckoutPossible(target) {
    for (const lastDart of [
      ...Array.from({ length: 20 }, (_, i) => (i + 1) * 2),
      50
    ]) {
      for (const first of possibleDartScores) {
        for (const second of possibleDartScores) {
          if (first + second + lastDart === target) {
            return true;
          }
        }
      }
    }

    return false;
  }

  function getRandomCheckouts() {
    const possible = [];

    for (let score = 2; score <= 170; score++) {
      if (isCheckoutPossible(score)) {
        possible.push(score);
      }
    }

    const result = [];

    while (result.length < 10 && possible.length > 0) {
      const index = Math.floor(Math.random() * possible.length);
      result.push(possible.splice(index, 1)[0]);
    }

    return result;
  }

  function getCheckoutRoot() {
    let root = document.getElementById("throwItCheckoutRoot");

    if (!root) {
      const page = document.getElementById("random-checkouts");

      if (!page) return null;

      root = document.createElement("div");
      root.id = "throwItCheckoutRoot";
      page.appendChild(root);
    }

    return root;
  }

  function showCheckout(html) {
    const root = getCheckoutRoot();
    if (root) root.innerHTML = html;
  }

  function checkoutStart() {
    if (typeof window.showPage === "function") {
      window.showPage("random-checkouts");
    }

    checkoutGame = {
      targets: getRandomCheckouts(),
      question: 0,
      remaining: 0,
      turnStart: 0,
      dartsUsed: 0,
      doublesHit: 0,
      totalDarts: 0,
      totalDoubles: 0,
      visitDarts: [],
      mode: "darts",
      multiplier: 1,
      finished: false
    };

    checkoutLoadQuestion();
  }

  function checkoutLoadQuestion() {
    const game = checkoutGame;
    if (!game) return;

    game.remaining = game.targets[game.question];
    game.turnStart = game.remaining;
    game.dartsUsed = 0;
    game.doublesHit = 0;
    game.visitDarts = [];
    game.mode = "darts";
    game.multiplier = 1;

    checkoutRender();
  }

  function checkoutRender() {
    const game = checkoutGame;
    if (!game) return;

    showCheckout(`
      <div class="ti-panel">
        <h2 class="ti-title">RANDOM CHECKOUTS</h2>

        <div class="ti-stat-row">
          <div class="ti-stat">
            Question
            <strong>${game.question + 1}/10</strong>
          </div>
          <div class="ti-stat">
            Darts used
            <strong>${game.totalDarts}</strong>
          </div>
          <div class="ti-stat">
            Doubles hit
            <strong>${game.totalDoubles}</strong>
          </div>
        </div>

        <p style="text-align:center">Checkout this score:</p>

        <div class="ti-score">${game.remaining}</div>

        <p style="text-align:center">
          You have ${9 - game.totalDarts} darts left.
        </p>

        <div class="ti-mode-row">
          <button class="ti-button ${game.mode === "total" ? "active" : "secondary"}"
            onclick="window.throwItCheckoutSetMode('total')">
            Total Score
          </button>

          <button class="ti-button ${game.mode === "darts" ? "active" : "secondary"}"
            onclick="window.throwItCheckoutSetMode('darts')">
            Individual Darts
          </button>
        </div>

        <div id="tiCheckoutInput">
          ${game.mode === "total" ? checkoutTotalHTML() : checkoutDartsHTML()}
        </div>

        <div class="ti-message" id="tiCheckoutMessage"></div>
      </div>
    `);
  }

  function checkoutTotalHTML() {
    return `
      <h3 style="text-align:center">Enter your visit score</h3>

      <input class="ti-input" id="tiCheckoutTotal"
        type="number" min="0" max="180"
        placeholder="Enter score (0–180)">

      <button class="ti-button" style="width:100%"
        onclick="window.throwItCheckoutRegisterTotal()">
        Submit Score
      </button>
    `;
  }

  // =====================================
  // INDIVIDUAL DART INPUT
  // =====================================

  function checkoutDartsHTML() {
    const game = checkoutGame;

    let numbers = "";

    for (let n = 1; n <= 20; n++) {
      numbers += `
        <button class="ti-button secondary"
          onclick="window.throwItCheckoutRegister(${n})">
          ${n}
        </button>
      `;
    }

    const enteredDarts = game.visitDarts.length
      ? game.visitDarts.map((dart, index) => `
          <span class="ti-dart-chip">
            Dart ${index + 1}: ${dart.label}
          </span>
        `).join("")
      : `<span style="color:#aaa">No darts entered yet</span>`;

    return `
      <div class="ti-dart-entry">
        <h3 style="text-align:center;color:#39ff14">
          ENTER EACH DART
        </h3>

        <p style="text-align:center">
          Write one dart at a time, then press Add Dart.
        </p>

        <input
          class="ti-input"
          id="tiCheckoutDartInput"
          type="text"
          placeholder="Example: T20, S20, D10"
          autocomplete="off"
          maxlength="8"
          onkeydown="if(event.key === 'Enter'){event.preventDefault();window.throwItCheckoutRegisterTypedDart();}"
        >

        <button class="ti-button"
          style="width:100%"
          onclick="window.throwItCheckoutRegisterTypedDart()">
          ADD DART
        </button>

        <p style="text-align:center;font-weight:700">
          Current visit: ${game.visitDarts.length}/3 darts
        </p>

        <div class="ti-dart-list">
          ${enteredDarts}
        </div>

        <p style="text-align:center;color:#aaa;font-size:13px">
          Examples: S20 = 20, D20 = 40, T20 = 60,
          25 = outer bull, BULL = 50, MISS = 0.
        </p>
      </div>

      <details style="margin-top:15px">
        <summary style="cursor:pointer;color:#39ff14;text-align:center">
          Or use the buttons instead
        </summary>

        <h3 style="text-align:center">Choose multiplier</h3>

        <div class="ti-multiplier-row">
          <button class="ti-button ${game.multiplier === 1 ? "active" : "secondary"}"
            onclick="window.throwItCheckoutMultiplier(1)">Single</button>

          <button class="ti-button ${game.multiplier === 2 ? "active" : "secondary"}"
            onclick="window.throwItCheckoutMultiplier(2)">Double</button>

          <button class="ti-button ${game.multiplier === 3 ? "active" : "secondary"}"
            onclick="window.throwItCheckoutMultiplier(3)">Triple</button>
        </div>

        <div class="ti-number-grid">
          ${numbers}
        </div>

        <div class="ti-mode-row">
          <button class="ti-button secondary"
            onclick="window.throwItCheckoutSpecial(25)">25</button>

          <button class="ti-button secondary"
            onclick="window.throwItCheckoutSpecial(50)">Bullseye</button>

          <button class="ti-button secondary"
            onclick="window.throwItCheckoutSpecial(0)">Miss</button>
        </div>
      </details>
    `;
  }

  function checkoutMessage(message) {
    const element = document.getElementById("tiCheckoutMessage");
    if (element) element.textContent = message;
  }

  function checkoutMultiplier(multiplier) {
    if (![1, 2, 3].includes(multiplier)) return;

    checkoutGame.multiplier = multiplier;
    checkoutRender();
  }

  function checkoutRegister(number) {
    const game = checkoutGame;
    if (!game || game.finished || game.totalDarts >= 9) return;

    const multiplier = game.multiplier;
    const score = number * multiplier;

    checkoutProcessDart({
      score,
      isDouble: multiplier === 2,
      label: (multiplier === 1 ? "S" : multiplier === 2 ? "D" : "T") + number
    });
  }

  function checkoutSpecial(value) {
    const game = checkoutGame;
    if (!game || game.finished || game.totalDarts >= 9) return;

    if (value === 25) {
      checkoutProcessDart({
        score: 25,
        isDouble: false,
        label: "25"
      });
      return;
    }

    if (value === 50) {
      checkoutProcessDart({
        score: 50,
        isDouble: true,
        label: "BULL"
      });
      return;
    }

    checkoutProcessDart({
      score: 0,
      isDouble: false,
      label: "MISS"
    });
  }

  // Parse a single dart entry such as T20, D16, S5, 25, BULL or MISS.
  function checkoutRegisterTypedDart() {
    const game = checkoutGame;
    const input = document.getElementById("tiCheckoutDartInput");

    if (!game || !input || game.finished) return;

    if (game.totalDarts >= 9) {
      checkoutMessage("You have used all 9 darts.");
      return;
    }

    const value = input.value.trim().toUpperCase().replace(/\s+/g, "");

    if (!value) {
      checkoutMessage("Enter a dart first.");
      input.focus();
      return;
    }

    let dart = null;

    if (["MISS", "M", "0"].includes(value)) {
      dart = {
        score: 0,
        isDouble: false,
        label: "MISS"
      };
    } else if (["BULL", "DB", "50"].includes(value)) {
      dart = {
        score: 50,
        isDouble: true,
        label: "BULL"
      };
    } else if (value === "25") {
      dart = {
        score: 25,
        isDouble: false,
        label: "25"
      };
    } else {
      const match = value.match(/^([SDT]?)(\d{1,2})$/);

      if (match) {
        const multiplierLetter = match[1] || "S";
        const number = Number(match[2]);

        if (number >= 1 && number <= 20) {
          const multiplier = {
            S: 1,
            D: 2,
            T: 3
          }[multiplierLetter];

          dart = {
            score: number * multiplier,
            isDouble: multiplier === 2,
            label: multiplierLetter + number
          };
        }
      }
    }

    if (!dart) {
      checkoutMessage("Invalid dart. Try S20, D10, T19, 25, BULL or MISS.");
      input.focus();
      return;
    }

    checkoutProcessDart(dart);
  }

  function checkoutProcessDart(dart) {
    const game = checkoutGame;
    if (!game || game.finished) return;

    if (game.dartsUsed >= 3 || game.totalDarts >= 9) return;

    game.dartsUsed++;
    game.visitDarts.push(dart);

    const newRemaining = game.remaining - dart.score;

    if (dart.isDouble) {
      game.doublesHit++;
    }

    if (newRemaining === 0 && dart.isDouble) {
      game.remaining = 0;
      game.totalDarts++;
      game.totalDoubles += game.doublesHit;
      checkoutSuccess();
      return;
    }

    if (newRemaining <= 1) {
      checkoutBust("BUST! Your score returns to the start of the visit.");
      return;
    }

    game.remaining = newRemaining;
    game.totalDarts++;

    if (game.dartsUsed >= 3) {
      game.turnStart = game.remaining;
      game.dartsUsed = 0;
      game.doublesHit = 0;
      game.visitDarts = [];

      if (game.totalDarts >= 9) {
        checkoutFinishFailed();
        return;
      }
    }

    checkoutRender();
  }

  function checkoutBust(message) {
    const game = checkoutGame;

    // A bust uses the rest of the visit.
    const dartsRemainingInVisit = 3 - game.dartsUsed;
    game.totalDarts += dartsRemainingInVisit;

    game.remaining = game.turnStart;
    game.dartsUsed = 0;
    game.doublesHit = 0;
    game.visitDarts = [];

    if (game.totalDarts >= 9) {
      checkoutFinishFailed();
      return;
    }

    checkoutRender();
    checkoutMessage(message);
  }

  // =====================================
  // TOTAL SCORE MODE
  // =====================================

  function checkoutRegisterTotal() {
    const game = checkoutGame;
    const input = document.getElementById("tiCheckoutTotal");

    if (!game || !input) return;

    const score = Number(input.value);

    if (
      input.value.trim() === "" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 180
    ) {
      checkoutMessage("Enter a score between 0 and 180.");
      return;
    }

    const newRemaining = game.remaining - score;

    if (newRemaining === 0) {
      checkoutShowTotalCheckoutForm();
      return;
    }

    if (newRemaining <= 1) {
      checkoutBust("BUST! Your score returns to the start of the visit.");
      return;
    }

    game.remaining = newRemaining;
    game.totalDarts += 3;
    game.dartsUsed = 0;
    game.doublesHit = 0;
    game.visitDarts = [];

    if (game.totalDarts >= 9) {
      checkoutFinishFailed();
      return;
    }

    checkoutRender();
  }

  function checkoutShowTotalCheckoutForm() {
    showCheckout(`
      <div class="ti-panel">
        <h2 class="ti-title">CHECKOUT!</h2>
        <p style="text-align:center">
          You have reached zero. Enter your checkout details.
        </p>

        <label>How many darts did you use?</label>
        <input class="ti-input" id="tiCheckoutDartsUsed"
          type="number" min="1" max="3" value="3">

        <label>How many darts hit a double?</label>
        <input class="ti-input" id="tiCheckoutDoubles"
          type="number" min="1" max="3" value="1">

        <button class="ti-button" style="width:100%"
          onclick="window.throwItCheckoutConfirmTotal()">
          Confirm Checkout
        </button>

        <button class="ti-button secondary" style="width:100%"
          onclick="window.throwItCheckoutCancelTotal()">
          Go Back
        </button>

        <div class="ti-message" id="tiCheckoutMessage"></div>
      </div>
    `);
  }

  function checkoutConfirmTotal() {
    const game = checkoutGame;

    const darts = Number(
      document.getElementById("tiCheckoutDartsUsed")?.value
    );

    const doubles = Number(
      document.getElementById("tiCheckoutDoubles")?.value
    );

    if (
      !Number.isInteger(darts) ||
      darts < 1 ||
      darts > 3
    ) {
      checkoutMessage("Enter between 1 and 3 darts.");
      return;
    }

    if (
      !Number.isInteger(doubles) ||
      doubles < 1 ||
      doubles > darts
    ) {
      checkoutMessage("The number of double darts must be between 1 and the darts used.");
      return;
    }

    if (game.totalDarts + darts > 9) {
      checkoutMessage("You do not have enough darts left.");
      return;
    }

    game.totalDarts += darts;
    game.totalDoubles += doubles;

    checkoutSuccess();
  }

  function checkoutCancelTotal() {
    checkoutRender();
  }

  function checkoutSuccess() {
    const game = checkoutGame;
    game.finished = true;

    showCheckout(`
      <div class="ti-panel ti-result">
        <h2>CHECKOUT COMPLETE!</h2>

        <div class="ti-score">${game.targets[game.question]}</div>

        <div class="ti-stat-row">
          <div class="ti-stat">
            Darts used
            <strong>${game.totalDarts}</strong>
          </div>

          <div class="ti-stat">
            Doubles hit
            <strong>${game.totalDoubles}</strong>
          </div>
        </div>

        <p style="color:#39ff14;font-weight:800">
          Great checkout!
        </p>

        <button class="ti-button" onclick="window.throwItCheckoutNext()">
          ${game.question === 9 ? "View Results" : "Next Checkout"}
        </button>
      </div>
    `);
  }

  function checkoutFinishFailed() {
    const game = checkoutGame;
    game.finished = true;

    showCheckout(`
      <div class="ti-panel ti-result">
        <h2>TIME'S UP</h2>
        <div class="ti-score">${game.targets[game.question]}</div>
        <p>You used all 9 darts.</p>

        <button class="ti-button" onclick="window.throwItCheckoutNext()">
          ${game.question === 9 ? "View Results" : "Next Checkout"}
        </button>
      </div>
    `);
  }

  function checkoutNext() {
    const game = checkoutGame;
    if (!game) return;

    game.question++;

    if (game.question >= 10) {
      checkoutSummary();
      return;
    }

    game.totalDarts = 0;
    game.totalDoubles = 0;

    checkoutLoadQuestion();
  }

  function checkoutSummary() {
    const game = checkoutGame;

    showCheckout(`
      <div class="ti-panel ti-result">
        <h2>CHALLENGE COMPLETE!</h2>
        <p>You have finished all 10 checkout challenges.</p>

        <div class="ti-stat-row">
          <div class="ti-stat">
            Checkouts
            <strong>${game.targets.length}</strong>
          </div>
          <div class="ti-stat">
            Darts used
            <strong>${game.totalDarts}</strong>
          </div>
          <div class="ti-stat">
            Doubles hit
            <strong>${game.totalDoubles}</strong>
          </div>
        </div>

        <button class="ti-button" onclick="window.throwItCheckoutStart()">
          Play Again
        </button>

        <button class="ti-button secondary" onclick="window.throwItCheckoutBack()">
          Back to Practice
        </button>
      </div>
    `);
  }

  function checkoutBack() {
    if (typeof window.showPage === "function") {
      window.showPage("exercises");
    }
  }

  // =====================================
  // BULL PRACTICE
  // =====================================

  let bullGame = null;
  let bullPanel = null;
  let bullMenuButton = null;
  let bullOriginalChildren = [];

  function createBullCategory() {
    const exercises = document.getElementById("exercises");
    if (!exercises) {
      console.error("Practice section not found.");
      return;
    }

    if (document.getElementById("throwItBullButton")) return;

    bullMenuButton = document.createElement("button");
    bullMenuButton.id = "throwItBullButton";
    bullMenuButton.type = "button";
    bullMenuButton.className = "practice-row";
    bullMenuButton.textContent = "Bull";
    bullMenuButton.style.cursor = "pointer";
    bullMenuButton.addEventListener("click", openBullPractice);

    bullMenuButton.style.marginTop = "12px";
    bullMenuButton.style.marginBottom = "12px";
    exercises.appendChild(bullMenuButton);

    bullPanel = document.createElement("div");
    bullPanel.id = "throwItBullPanel";
    bullPanel.hidden = true;

    bullPanel.innerHTML = `
      <div class="ti-panel">
        <button class="ti-button secondary"
          onclick="window.throwItBullBack()">
          ← Back
        </button>

        <h2 class="ti-title">BULL PRACTICE</h2>

        <h3 style="text-align:center;color:#39ff14">
          TOP 5 LEADERBOARD
        </h3>

        <div id="throwItBullLeaderboard"></div>

        <button class="ti-button" style="width:100%;margin-top:20px"
          onclick="window.throwItBullStart()">
          GAME ON
        </button>
      </div>

      <div id="throwItBullGame"></div>
    `;

    exercises.appendChild(bullPanel);
  }

  function openBullPractice() {
    const exercises = document.getElementById("exercises");
    if (!exercises || !bullPanel) return;

    bullOriginalChildren = Array.from(exercises.children)
      .filter(child => child !== bullPanel);

    bullOriginalChildren.forEach(child => {
      child.hidden = true;
    });

    bullPanel.hidden = false;

    const gameArea = document.getElementById("throwItBullGame");
    if (gameArea) gameArea.innerHTML = "";

    renderBullLeaderboard();
  }

  function bullBack() {
    if (bullPanel) bullPanel.hidden = true;

    bullOriginalChildren.forEach(child => {
      child.hidden = false;
    });

    if (typeof window.showPage === "function") {
      window.showPage("exercises");
    }
  }

  function renderBullLeaderboard() {
    const element = document.getElementById("throwItBullLeaderboard");
    if (!element) return;

    const scores = storage.get("bullLeaderboard", []);

    if (!scores.length) {
      element.innerHTML = `
        <p style="text-align:center;color:#aaa">
          No scores yet. Be the first on the leaderboard!
        </p>
      `;
      return;
    }

    element.innerHTML = `
      <table class="ti-leaderboard">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Player</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          ${scores.slice(0, 5).map((entry, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${escapeHTML(entry.name)}</td>
              <td><strong style="color:#39ff14">${entry.score}</strong></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function bullStart() {
    bullGame = {
      dartsLeft: 30,
      score: 0,
      dartsThrown: 0,
      finished: false
    };

    renderBullGame();
  }

  function renderBullGame() {
    const area = document.getElementById("throwItBullGame");
    if (!area || !bullGame) return;

    if (bullGame.finished) {
      renderBullFinished();
      return;
    }

    area.innerHTML = `
      <div class="ti-panel">
        <h2 class="ti-title">BULL PRACTICE</h2>

        <div class="ti-stat-row">
          <div class="ti-stat">
            Darts left
            <strong>${bullGame.dartsLeft}</strong>
          </div>

          <div class="ti-stat">
            Score
            <strong>${bullGame.score}</strong>
          </div>

          <div class="ti-stat">
            Darts thrown
            <strong>${bullGame.dartsThrown}/30</strong>
          </div>
        </div>

        <div class="ti-bull-board">
          <div id="throwItBullDartboard"></div>
        </div>

        <p style="text-align:center">
          Select where your dart landed:
        </p>

        <div class="ti-bull-actions">
          <button class="ti-button outer"
            onclick="window.throwItBullThrow(25)">
            25
          </button>

          <button class="ti-button bull"
            onclick="window.throwItBullThrow(50)">
            BULLSEYE<br>50
          </button>

          <button class="ti-button miss"
            onclick="window.throwItBullThrow(0)">
            MISS
          </button>
        </div>
      </div>
    `;

    if (typeof window.createThrowItDartboard === "function") {
      try {
        window.createThrowItDartboard("throwItBullDartboard");
      } catch (error) {
        console.error("Bull dartboard could not be rendered:", error);
      }
    }
  }

  function bullThrow(value) {
    if (!bullGame || bullGame.finished) return;
    if (![0, 25, 50].includes(value)) return;

    bullGame.score += value;
    bullGame.dartsLeft--;
    bullGame.dartsThrown++;

    if (bullGame.dartsLeft <= 0) {
      bullGame.finished = true;
    }

    renderBullGame();
  }

  function renderBullFinished() {
    const area = document.getElementById("throwItBullGame");
    if (!area || !bullGame) return;

    area.innerHTML = `
      <div class="ti-panel ti-result">
        <h2>GAME COMPLETE!</h2>

        <div class="ti-score">${bullGame.score}</div>

        <p>You threw all 30 darts.</p>

        <button class="ti-button" onclick="window.throwItBullSaveScore()">
          Save Score
        </button>

        <button class="ti-button secondary"
          onclick="window.throwItBullStart()">
          Play Again
        </button>
      </div>
    `;
  }

  function bullSaveScore() {
    if (!bullGame || !bullGame.finished) return;

    const name = prompt("Enter your player name:", "Player");

    if (name === null) return;

    const cleanName = name.trim() || "Player";

    const scores = storage.get("bullLeaderboard", []);

    scores.push({
      name: cleanName,
      score: bullGame.score,
      date: new Date().toISOString()
    });

    scores.sort((a, b) => b.score - a.score);

    storage.set("bullLeaderboard", scores.slice(0, 5));

    const area = document.getElementById("throwItBullGame");

    if (area) {
      area.innerHTML = `
        <div class="ti-panel ti-result">
          <h2>SCORE SAVED!</h2>
          <div class="ti-score">${bullGame.score}</div>
          <p>Your score has been added to the leaderboard if it is in the top 5.</p>

          <button class="ti-button" onclick="window.throwItBullBack()">
            Back to Bull
          </button>

          <button class="ti-button secondary"
            onclick="window.throwItBullStart()">
            Play Again
          </button>
        </div>
      `;
    }

    renderBullLeaderboard();
  }

  // =====================================
  // PUBLIC FUNCTIONS
  // =====================================

  window.throwItCheckoutStart = checkoutStart;
  window.throwItCheckoutRegister = checkoutRegister;
  window.throwItCheckoutRegisterTypedDart = checkoutRegisterTypedDart;
  window.throwItCheckoutRegisterTotal = checkoutRegisterTotal;

  window.throwItCheckoutSetMode = function(mode) {
    if (!checkoutGame) return;
    if (mode !== "total" && mode !== "darts") return;

    checkoutGame.mode = mode;
    checkoutRender();
  };

  window.throwItCheckoutMultiplier = checkoutMultiplier;
  window.throwItCheckoutSpecial = checkoutSpecial;
  window.throwItCheckoutConfirmTotal = checkoutConfirmTotal;
  window.throwItCheckoutCancelTotal = checkoutCancelTotal;
  window.throwItCheckoutNext = checkoutNext;
  window.throwItCheckoutBack = checkoutBack;

  window.throwItBullBack = bullBack;
  window.throwItBullStart = bullStart;
  window.throwItBullThrow = bullThrow;
  window.throwItBullSaveScore = bullSaveScore;

  // =====================================
  // INITIALIZE
  // =====================================

  addStyles();
  createBullCategory();

  console.log("ThrowIt Random Checkouts and Bull Practice ready.");
})();
