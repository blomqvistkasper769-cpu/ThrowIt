
/* =========================================
   THROWIT - CHECKOUT CHALLENGE
   10 RANDOM CHECKOUTS
   TOTAL SCORE + INDIVIDUAL DARTS
   ========================================= */

console.log("THROWIT CHECKOUT LOADED");

(function () {
  "use strict";

  const checkoutStore = {
    get(key, fallback) {
      try {
        return JSON.parse(
          localStorage.getItem("throwIt_checkout_" + key)
        ) ?? fallback;
      } catch (error) {
        return fallback;
      }
    },

    set(key, value) {
      localStorage.setItem(
        "throwIt_checkout_" + key,
        JSON.stringify(value)
      );
    }
  };

  const checkoutSegments = [
    { label: "MISS", score: 0, double: false }
  ];

  for (let n = 1; n <= 20; n++) {
    checkoutSegments.push(
      { label: "S" + n, score: n, double: false },
      { label: "D" + n, score: n * 2, double: true },
      { label: "T" + n, score: n * 3, double: false }
    );
  }

  checkoutSegments.push(
    { label: "25", score: 25, double: false },
    { label: "BULL", score: 50, double: true }
  );

  let checkoutGame = null;

  function checkoutPossibleNumbers() {
    const possible = new Set();
    const doubles = [];

    for (let n = 1; n <= 20; n++) {
      doubles.push(n * 2);
    }

    doubles.push(50);

    const scores = checkoutSegments
      .filter(s => s.score > 0)
      .map(s => s.score);

    doubles.forEach(d => possible.add(d));

    scores.forEach(a => {
      doubles.forEach(d => {
        if (a + d <= 170) possible.add(a + d);
      });
    });

    scores.forEach(a => {
      scores.forEach(b => {
        doubles.forEach(d => {
          const total = a + b + d;

          if (total <= 170) possible.add(total);
        });
      });
    });

    return [...possible]
      .filter(n => n >= 2 && n <= 170)
      .sort((a, b) => a - b);
  }

  function checkoutRandomNumbers() {
    const available = checkoutPossibleNumbers();
    const result = [];

    while (result.length < 10 && available.length) {
      const index = Math.floor(
        Math.random() * available.length
      );

      result.push(available.splice(index, 1)[0]);
    }

    return result;
  }

  function checkoutCreateStyles() {
    if (document.getElementById("throwItCheckoutStyles")) return;

    const style = document.createElement("style");
    style.id = "throwItCheckoutStyles";

    style.textContent = `
      .ti-checkout {
        color: #fff;
        background: #080d0b;
        min-height: 100%;
        padding: 22px;
        font-family: inherit;
        box-sizing: border-box;
      }

      .ti-checkout * {
        box-sizing: border-box;
      }

      .ti-checkout-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 22px;
      }

      .ti-checkout-title {
        font-size: 27px;
        font-weight: 900;
        color: #39ff78;
      }

      .ti-checkout-subtitle {
        color: #a4b5aa;
        font-size: 13px;
        margin-top: 5px;
      }

      .ti-checkout-panel {
        background: linear-gradient(145deg,#102c1c,#07170e);
        border: 2px solid #24d765;
        border-radius: 22px;
        padding: 25px 18px;
        text-align: center;
        margin-bottom: 20px;
        box-shadow: 0 0 28px rgba(35,255,110,.12);
      }

      .ti-checkout-question {
        color: #b6d5c0;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 2px;
        text-transform: uppercase;
      }

      .ti-checkout-number {
        font-size: clamp(65px,16vw,100px);
        font-weight: 1000;
        line-height: 1.1;
        color: #45ff82;
        margin: 12px 0;
        text-shadow: 0 0 25px rgba(69,255,130,.25);
      }

      .ti-checkout-info {
        color: #d3e6d9;
        font-size: 14px;
      }

      .ti-checkout-stats {
        display: grid;
        grid-template-columns: repeat(3,1fr);
        gap: 9px;
        margin-bottom: 20px;
      }

      .ti-checkout-stat {
        background: #111c15;
        border: 1px solid #254b32;
        border-radius: 13px;
        padding: 13px 5px;
        text-align: center;
      }

      .ti-checkout-stat strong {
        display: block;
        font-size: 24px;
        color: #45ff82;
      }

      .ti-checkout-stat span {
        color: #a7b6ab;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: .5px;
      }

      .ti-checkout-section {
        background: #101713;
        border: 1px solid #243b2b;
        border-radius: 16px;
        padding: 17px;
        margin-bottom: 15px;
      }

      .ti-checkout-section h3 {
        margin: 0 0 13px;
        color: #e8fff0;
        font-size: 16px;
      }

      .ti-checkout-button {
        width: 100%;
        border: 0;
        border-radius: 12px;
        padding: 15px;
        font-size: 15px;
        font-weight: 900;
        cursor: pointer;
        margin-top: 8px;
      }

      .ti-checkout-primary {
        background: #36ed75;
        color: #06120a;
      }

      .ti-checkout-secondary {
        background: #1b2b20;
        border: 1px solid #3a714b;
        color: white;
      }

      .ti-checkout-button:disabled {
        opacity: .4;
        cursor: not-allowed;
      }

      .ti-checkout-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 15px;
      }

      .ti-checkout-tab {
        padding: 13px 8px;
        border-radius: 10px;
        border: 1px solid #31563c;
        background: #17231b;
        color: #c4d5c8;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
      }

      .ti-checkout-tab.active {
        background: #36ed75;
        color: #06120a;
        border-color: #36ed75;
      }

      .ti-checkout-input {
        width: 100%;
        padding: 16px;
        border-radius: 11px;
        border: 1px solid #3b6548;
        background: #19251d;
        color: white;
        font-size: 22px;
        font-weight: 800;
        text-align: center;
        margin: 5px 0 10px;
      }

      .ti-checkout-select {
        width: 100%;
        padding: 15px;
        background: #19251d;
        color: white;
        border: 1px solid #3b6548;
        border-radius: 11px;
        font-size: 16px;
        margin-bottom: 12px;
      }

      .ti-checkout-darts {
        display: flex;
        gap: 8px;
        margin: 14px 0;
      }

      .ti-checkout-dart {
        flex: 1;
        background: #17231b;
        border: 1px solid #31563c;
        border-radius: 10px;
        padding: 12px 3px;
        text-align: center;
        min-width: 0;
      }

      .ti-checkout-dart strong {
        display: block;
        color: #42f47d;
        font-size: 19px;
      }

      .ti-checkout-dart span {
        color: #9bad9f;
        font-size: 10px;
      }

      .ti-checkout-message {
        padding: 13px;
        border-radius: 11px;
        background: #17271c;
        border: 1px solid #315b3c;
        color: #d8ffe3;
        margin-top: 13px;
        font-size: 14px;
        text-align: center;
      }

      .ti-checkout-result {
        text-align: center;
        padding: 25px 16px;
        border-radius: 19px;
        background: linear-gradient(145deg,#123b22,#07170d);
        border: 2px solid #40f77d;
        margin-bottom: 17px;
      }

      .ti-checkout-result h2 {
        color: #49ff83;
        font-size: 27px;
        margin: 0 0 8px;
      }

      .ti-checkout-result-number {
        font-size: 54px;
        font-weight: 1000;
        color: white;
        margin: 12px 0;
      }

      .ti-checkout-progress {
        height: 7px;
        background: #1c2a20;
        border-radius: 20px;
        overflow: hidden;
        margin: 12px 0 20px;
      }

      .ti-checkout-progress div {
        height: 100%;
        background: #3cff7a;
        border-radius: 20px;
        transition: width .2s;
      }

      .ti-checkout-history {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 10px;
        padding: 12px;
        background: #111b14;
        border: 1px solid #243d2b;
        border-radius: 10px;
        margin-bottom: 8px;
      }

      .ti-checkout-history strong {
        color: #45ff82;
      }

      .ti-checkout-muted {
        color: #a3b2a7;
        font-size: 12px;
      }

      .ti-checkout-top {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        color: #b9c9bd;
        font-size: 13px;
      }

      @media (max-width: 420px) {
        .ti-checkout { padding: 13px; }
        .ti-checkout-panel { padding: 20px 10px; }
      }
    `;

    document.head.appendChild(style);
  }

  function checkoutGetRoot() {
    let root = document.getElementById("throwItCheckoutRoot");

    if (!root) {
      root = document.createElement("div");
      root.id = "throwItCheckoutRoot";

      const page = document.getElementById("random-checkouts");

      if (page) {
        page.appendChild(root);
      } else {
        document.body.appendChild(root);
      }
    }

    return root;
  }

  function checkoutShow(html) {
    const root = checkoutGetRoot();

    root.innerHTML = html;
    root.style.display = "block";

    root.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function checkoutBack() {
    const root = checkoutGetRoot();
    root.innerHTML = "";
    root.style.display = "none";

    if (typeof window.showPage === "function") {
      window.showPage("exercises");
    }
  }

  function checkoutStart() {
    if (typeof window.showPage === "function") {
      window.showPage("random-checkouts");
    }

    checkoutGame = {
      numbers: checkoutRandomNumbers(),
      index: 0,
      completed: [],
      failed: [],
      totalDarts: 0,
      totalDoubles: 0,
      current: null
    };

    checkoutStartQuestion();
  }

  function checkoutStartQuestion() {
    const target = checkoutGame.numbers[checkoutGame.index];

    checkoutGame.current = {
      target,
      remaining: target,
      darts: 0,
      visitStart: target,
      visitDarts: 0,
      visitScores: [],
      doubles: 0,
      finished: false,
      inputMode: "individual",
      message: ""
    };

    checkoutRender();
  }

  function checkoutDartOptions() {
    return checkoutSegments.map((segment, index) => `
      <option value="${index}">
        ${segment.label} — ${segment.score}
      </option>
    `).join("");
  }

  function checkoutSetMode(mode) {
    const current = checkoutGame?.current;
    if (!current || current.finished) return;

    if (mode === "total" && current.visitDarts > 0) {
      current.message = "Total Score can only be used before registering individual darts in this visit.";
      checkoutRender();
      return;
    }

    current.inputMode = mode;
    current.message = "";
    checkoutRender();
  }

  function checkoutRender() {
    if (!checkoutGame || !checkoutGame.current) return;

    const game = checkoutGame;
    const current = game.current;
    const root = checkoutGetRoot();

    root.innerHTML = `
      <div class="ti-checkout">

        <div class="ti-checkout-header">
          <div>
            <div class="ti-checkout-title">CHECKOUT CHALLENGE</div>
            <div class="ti-checkout-subtitle">
              Finish 10 checkout challenges
            </div>
          </div>

          <button class="ti-checkout-button ti-checkout-secondary"
            style="width:auto;margin:0;padding:10px 13px"
            onclick="window.throwItCheckoutBack()">
            EXIT
          </button>
        </div>

        <div class="ti-checkout-top">
          <span>CHECKOUT ${game.index + 1} / 10</span>
          <span>9 DARTS MAX</span>
        </div>

        <div class="ti-checkout-progress">
          <div style="width:${game.index * 10}%"></div>
        </div>

        <div class="ti-checkout-panel">
          <div class="ti-checkout-question">YOUR CHECKOUT</div>
          <div class="ti-checkout-number">${current.target}</div>
          <div class="ti-checkout-info">
            Finish on a double or Bull
          </div>
        </div>

        <div class="ti-checkout-stats">
          <div class="ti-checkout-stat">
            <strong>${current.remaining}</strong>
            <span>Remaining</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${9 - current.darts}</strong>
            <span>Darts left</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${current.doubles}</strong>
            <span>Doubles hit</span>
          </div>
        </div>

        <div class="ti-checkout-section">
          <h3>Enter your score</h3>

          <div class="ti-checkout-tabs">
            <button
              class="ti-checkout-tab ${current.inputMode === "total" ? "active" : ""}"
              onclick="window.throwItCheckoutSetMode('total')">
              TOTAL SCORE
            </button>

            <button
              class="ti-checkout-tab ${current.inputMode === "individual" ? "active" : ""}"
              onclick="window.throwItCheckoutSetMode('individual')">
              INDIVIDUAL DARTS
            </button>
          </div>

          ${current.inputMode === "total" ? `
            <div>
              <p class="ti-checkout-muted">
                Enter the total score for your three darts.
              </p>

              <input
                id="tiCheckoutTotalInput"
                class="ti-checkout-input"
                type="number"
                min="0"
                max="180"
                step="1"
                placeholder="Enter score"
                inputmode="numeric"
              >

              <button
                class="ti-checkout-button ti-checkout-primary"
                onclick="window.throwItCheckoutRegisterTotal()">
                REGISTER TOTAL SCORE
              </button>

              <div class="ti-checkout-muted" style="margin-top:12px">
                A checkout must be entered using Individual Darts
                so the final double can be verified.
              </div>
            </div>
          ` : `
            <div class="ti-checkout-darts">
              ${[0, 1, 2].map(i => `
                <div class="ti-checkout-dart">
                  <span>DART ${i + 1}</span>
                  <strong>
                    ${current.visitScores[i] === undefined
                      ? "—"
                      : current.visitScores[i].label}
                  </strong>
                </div>
              `).join("")}
            </div>

            <select
              class="ti-checkout-select"
              id="tiCheckoutDartSelect">
              ${checkoutDartOptions()}
            </select>

            <button
              class="ti-checkout-button ti-checkout-primary"
              onclick="window.throwItCheckoutRegister()"
              ${current.visitDarts >= 3 || current.darts >= 9 ? "disabled" : ""}>
              REGISTER DART
            </button>

            <div class="ti-checkout-muted" style="margin-top:12px">
              Choose the exact segment hit by each dart.
              Doubles and Bull count as finishing doubles.
            </div>
          `}

          ${current.message ? `
            <div class="ti-checkout-message">
              ${current.message}
            </div>
          ` : ""}
        </div>

        <div class="ti-checkout-section">
          <h3>Current visit</h3>

          <div class="ti-checkout-top">
            <span>Visit darts</span>
            <strong>${current.visitDarts} / 3</strong>
          </div>

          <div class="ti-checkout-muted" style="margin-top:8px">
            Score at start of visit: ${current.visitStart}
          </div>

          <div class="ti-checkout-muted" style="margin-top:5px">
            Score remaining: ${current.remaining}
          </div>
        </div>

        <div class="ti-checkout-muted" style="text-align:center">
          Completed: ${game.completed.length} / 10
        </div>

      </div>
    `;
  }

  function checkoutRegister() {
    const current = checkoutGame?.current;
    if (!current || current.finished) return;
    if (current.visitDarts >= 3 || current.darts >= 9) return;

    const select = document.getElementById("tiCheckoutDartSelect");
    if (!select) return;

    const segment = checkoutSegments[Number(select.value)];
    if (!segment) return;

    current.darts++;
    current.visitDarts++;
    checkoutGame.totalDarts++;

    current.visitScores.push({
      label: segment.label,
      score: segment.score
    });

    if (segment.double) {
      current.doubles++;
      checkoutGame.totalDoubles++;
    }

    const next = current.remaining - segment.score;

    if (
      next < 0 ||
      next === 1 ||
      (next === 0 && !segment.double)
    ) {
      current.remaining = current.visitStart;

      checkoutFinishVisit(
        "BUST! Your score returns to the start of the visit."
      );
      return;
    }

    current.remaining = next;

    if (next === 0 && segment.double) {
      checkoutComplete();
      return;
    }

    if (current.visitDarts >= 3) {
      checkoutEndVisit();
      return;
    }

    checkoutRender();
  }

  function checkoutRegisterTotal() {
    const current = checkoutGame?.current;
    if (!current || current.finished) return;

    if (current.visitDarts > 0) {
      current.message =
        "You have already entered individual darts this visit.";
      checkoutRender();
      return;
    }

    const input = document.getElementById("tiCheckoutTotalInput");
    if (!input) return;

    const score = Number(input.value);

    if (
      input.value.trim() === "" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 180
    ) {
      current.message = "Enter a valid score between 0 and 180.";
      checkoutRender();
      return;
    }

    // Total score cannot prove a double-out.
    if (score === current.remaining) {
      current.message =
        "You are on a checkout! Switch to Individual Darts to register the final double.";
      checkoutRender();
      return;
    }

    current.darts += 3;
    current.visitDarts = 3;
    checkoutGame.totalDarts += 3;

    const next = current.remaining - score;

    if (next < 0 || next === 1) {
      current.remaining = current.visitStart;
      checkoutFinishVisit(
        "BUST! Your score returns to the start of the visit."
      );
      return;
    }

    current.remaining = next;
    checkoutEndVisit();
  }

  function checkoutEndVisit() {
    const current = checkoutGame.current;

    if (current.darts >= 9) {
      checkoutFail();
      return;
    }

    current.visitStart = current.remaining;
    current.visitDarts = 0;
    current.visitScores = [];
    current.inputMode = "individual";
    current.message = "";

    checkoutRender();
  }

  function checkoutFinishVisit(message) {
    const current = checkoutGame.current;

    if (current.darts >= 9) {
      checkoutFail(message);
      return;
    }

    current.visitStart = current.remaining;
    current.visitDarts = 0;
    current.visitScores = [];
    current.inputMode = "individual";
    current.message = message;

    checkoutRender();
  }

  function checkoutComplete() {
    const current = checkoutGame.current;
    current.finished = true;

    checkoutGame.completed.push({
      number: current.target,
      success: true,
      darts: current.darts,
      doubles: current.doubles
    });

    checkoutShow(`
      <div class="ti-checkout">

        <div class="ti-checkout-result">
          <div style="font-size:42px">🎯</div>
          <h2>CHECKOUT!</h2>
          <div class="ti-checkout-result-number">
            ${current.target}
          </div>
          <div class="ti-checkout-info">
            Brilliant finish!
          </div>
        </div>

        <div class="ti-checkout-stats">
          <div class="ti-checkout-stat">
            <strong>${current.darts}</strong>
            <span>Darts used</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${current.doubles}</strong>
            <span>Double hits</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${checkoutGame.completed.length}</strong>
            <span>Completed</span>
          </div>
        </div>

        <button class="ti-checkout-button ti-checkout-primary"
          onclick="window.throwItCheckoutNext()">
          ${checkoutGame.index === 9
            ? "SEE FINAL RESULTS"
            : "NEXT CHECKOUT"}
        </button>

      </div>
    `);
  }

  function checkoutFail() {
    const current = checkoutGame.current;

    checkoutGame.failed.push({
      number: current.target,
      darts: current.darts,
      doubles: current.doubles
    });

    checkoutShow(`
      <div class="ti-checkout">

        <div class="ti-checkout-result"
          style="border-color:#b77a38;background:linear-gradient(145deg,#392612,#171008)">
          <div style="font-size:42px">🎯</div>
          <h2 style="color:#ffbd68">TIME IS UP</h2>

          <div class="ti-checkout-result-number">
            ${current.target}
          </div>

          <div class="ti-checkout-info">
            You used all 9 darts.
          </div>
        </div>

        <div class="ti-checkout-stats">
          <div class="ti-checkout-stat">
            <strong>${current.darts}</strong>
            <span>Darts used</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${current.doubles}</strong>
            <span>Double hits</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${checkoutGame.completed.length}</strong>
            <span>Completed</span>
          </div>
        </div>

        <button class="ti-checkout-button ti-checkout-primary"
          onclick="window.throwItCheckoutNext()">
          ${checkoutGame.index === 9
            ? "SEE FINAL RESULTS"
            : "NEXT CHECKOUT"}
        </button>

      </div>
    `);
  }

  function checkoutNext() {
    if (checkoutGame.index >= 9) {
      checkoutFinishGame();
      return;
    }

    checkoutGame.index++;
    checkoutStartQuestion();
  }

  function checkoutFinishGame() {
    const game = checkoutGame;
    const success = game.completed.length;
    const percentage = Math.round(success / 10 * 100);

    const history = checkoutStore.get("history", []);

    history.push({
      date: new Date().toISOString(),
      completed: success,
      percentage,
      darts: game.totalDarts,
      doubles: game.totalDoubles
    });

    checkoutStore.set("history", history.slice(-50));

    checkoutShow(`
      <div class="ti-checkout">

        <div class="ti-checkout-result">
          <div style="font-size:42px">🏆</div>
          <h2>CHALLENGE COMPLETE</h2>

          <div class="ti-checkout-result-number">
            ${success}/10
          </div>

          <div class="ti-checkout-info">
            ${percentage}% checkout success rate
          </div>
        </div>

        <div class="ti-checkout-stats">
          <div class="ti-checkout-stat">
            <strong>${game.totalDarts}</strong>
            <span>Darts used</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${game.totalDoubles}</strong>
            <span>Double hits</span>
          </div>

          <div class="ti-checkout-stat">
            <strong>${percentage}%</strong>
            <span>Success rate</span>
          </div>
        </div>

        <div class="ti-checkout-section">
          <h3>Your results</h3>

          ${game.completed.map(result => `
            <div class="ti-checkout-history">
              <div>
                <strong>${result.number}</strong>
                <div class="ti-checkout-muted">Checkout completed</div>
              </div>

              <div style="text-align:right">
                <strong>${result.darts} darts</strong>
                <div class="ti-checkout-muted">
                  ${result.doubles} double hits
                </div>
              </div>
            </div>
          `).join("")}

          ${game.failed.map(result => `
            <div class="ti-checkout-history">
              <div>
                <strong>${result.number}</strong>
                <div class="ti-checkout-muted">Not completed</div>
              </div>

              <div style="text-align:right">
                <strong>${result.darts} darts</strong>
                <div class="ti-checkout-muted">
                  ${result.doubles} double hits
                </div>
              </div>
            </div>
          `).join("")}
        </div>

        <button class="ti-checkout-button ti-checkout-primary"
          onclick="window.throwItCheckoutStart()">
          PLAY AGAIN
        </button>

        <button class="ti-checkout-button ti-checkout-secondary"
          onclick="window.throwItCheckoutBack()">
          BACK
        </button>

      </div>
    `);
  }

  window.throwItCheckoutStart = function () {
    checkoutCreateStyles();
    checkoutStart();
  };

  window.throwItCheckoutRegister = checkoutRegister;
  window.throwItCheckoutRegisterTotal = checkoutRegisterTotal;
  window.throwItCheckoutSetMode = checkoutSetMode;
  window.throwItCheckoutNext = checkoutNext;
  window.throwItCheckoutBack = checkoutBack;

  checkoutCreateStyles();

  console.log("ThrowIt Checkout Challenge ready.");

})();
