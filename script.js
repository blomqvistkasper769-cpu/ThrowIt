
// =====================================
// THROWIT - MAIN JAVASCRIPT
// =====================================

console.log("THROWIT JAVASCRIPT LOADED");

// =====================================
// SAVED THROW CLIPS
// =====================================

let throwClips = {};

try {
  throwClips = JSON.parse(localStorage.getItem("throwClips")) || {};
} catch (error) {
  throwClips = {};
}

let throwStart = null;
let throwEnd = null;
let currentClipUrl = null;

// =====================================
// AI PERFORMANCE
// =====================================

let throwItRenderFPS = 0;
let throwItAIFPS = 0;
let throwItAverageAI = 0;

// =====================================
// PAGE NAVIGATION
// =====================================

window.showPage = function(page) {
  const pages = [
    "home",
    "record",
    "professional",
    "saves",
    "exercises",
    "match",
    "match-friend",
    "match-online",
    "match-dartbot",
    "match-game",
    "match-statistics"
  ];

  pages.forEach(id => {
    const section = document.getElementById(id);
    if (section) section.hidden = id !== page;
  });

  console.log("ThrowIt page opened:", page);
};

// =====================================
// THROWIT CUSTOM POPUP
// =====================================

function createThrowItModal() {
  if (document.getElementById("throwItModal")) return;

  const style = document.createElement("style");

  style.textContent = `
    #throwItModal {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(0, 0, 0, 0.82);
    }

    #throwItModal.visible {
      display: flex;
    }

    .throwit-modal-box {
      width: 100%;
      max-width: 380px;
      padding: 25px;
      border: 2px solid #20d968;
      border-radius: 18px;
      background: #101b14;
      color: #f4fff8;
      box-shadow: 0 0 35px rgba(32, 217, 104, 0.15);
      text-align: center;
      animation: throwItModalIn 0.18s ease-out;
    }

    @keyframes throwItModalIn {
      from {
        opacity: 0;
        transform: scale(0.94);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }

    .throwit-modal-box h2 {
      margin: 0 0 12px;
      color: #8cff65;
      font-size: 25px;
    }

    .throwit-modal-box p {
      color: #b7c8bb;
      line-height: 1.5;
      margin-bottom: 20px;
    }

    .throwit-modal-buttons {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 9px;
      margin-top: 15px;
    }

    .throwit-modal-buttons.two {
      grid-template-columns: 1fr 1fr;
    }

    .throwit-modal-button {
      padding: 14px 8px;
      border: 1px solid #20d968;
      border-radius: 10px;
      background: #07100b;
      color: white;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
    }

    .throwit-modal-button.primary {
      background: #20d968;
      color: #07100b;
    }

    .throwit-modal-button.danger {
      border-color: #a34a4a;
      background: #251010;
      color: #ffbaba;
    }

    .throwit-modal-button:active {
      transform: scale(0.97);
    }

    .throwit-modal-select {
      width: 100%;
      padding: 14px;
      margin: 5px 0 18px;
      border: 1px solid #20d968;
      border-radius: 10px;
      background: #07100b;
      color: white;
      font-size: 17px;
    }

    .throwit-modal-label {
      display: block;
      margin-bottom: 8px;
      color: white;
      text-align: left;
      font-weight: bold;
    }

    .throwit-modal-question {
      margin: 12px 0;
      color: white;
      text-align: left;
      font-weight: bold;
    }

    .throwit-modal-choice {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
      margin-bottom: 15px;
    }

    .throwit-modal-choice button {
      padding: 13px;
      border: 1px solid #20d968;
      border-radius: 10px;
      background: #07100b;
      color: white;
      font-weight: bold;
      cursor: pointer;
    }

    .throwit-modal-choice button.selected {
      background: #20d968;
      color: #07100b;
    }

    .throwit-modal-error {
      min-height: 20px;
      color: #ff8585;
      font-size: 13px;
      margin-bottom: 10px;
    }

    /* LIVE MATCH AVERAGES */

    #throwItLiveAverages {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin: 15px 0;
    }

    .throwit-live-average {
      padding: 15px 10px;
      border: 1px solid #263a2d;
      border-radius: 12px;
      background: #111b15;
      text-align: center;
    }

    .throwit-live-average.active {
      border-color: #20d968;
      box-shadow: 0 0 12px rgba(32, 217, 104, 0.12);
    }

    .throwit-live-average-name {
      display: block;
      margin-bottom: 7px;
      color: #a7b5aa;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    .throwit-live-average-value {
      display: block;
      color: #8cff65;
      font-size: 25px;
      font-weight: bold;
    }

    .throwit-live-average-label {
      display: block;
      margin-top: 4px;
      color: #9aa99e;
      font-size: 11px;
      letter-spacing: 1px;
    }

    @media(max-width: 380px) {
      #throwItLiveAverages {
        gap: 7px;
      }

      .throwit-live-average {
        padding: 12px 5px;
      }

      .throwit-live-average-value {
        font-size: 21px;
      }
    }
  `;

  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "throwItModal";

  modal.innerHTML = `
    <div class="throwit-modal-box">
      <div id="throwItModalContent"></div>
    </div>
  `;

  document.body.appendChild(modal);
}

function closeThrowItModal() {
  const modal = document.getElementById("throwItModal");

  if (modal) {
    modal.classList.remove("visible");
  }
}

function showThrowItModal(content) {
  createThrowItModal();

  const modal = document.getElementById("throwItModal");
  const area = document.getElementById("throwItModalContent");

  if (!modal || !area) return;

  area.innerHTML = content;
  modal.classList.add("visible");
}

function showCheckoutModal(onComplete) {
  let dartsUsed = 3;
  let doubleConfirmed = true;

  showThrowItModal(`
    <h2>Checkout!</h2>
    <p>You have reached zero. Confirm your checkout details.</p>

    <label class="throwit-modal-label" for="checkoutDarts">
      How many darts did you use?
    </label>

    <select id="checkoutDarts" class="throwit-modal-select">
      <option value="1">1 dart</option>
      <option value="2">2 darts</option>
      <option value="3" selected>3 darts</option>
    </select>

    <div class="throwit-modal-question">
      Was your final dart a double?
    </div>

    <div class="throwit-modal-choice">
      <button type="button" id="checkoutYes" class="selected">YES</button>
      <button type="button" id="checkoutNo">NO</button>
    </div>

    <div id="checkoutError" class="throwit-modal-error"></div>

    <div class="throwit-modal-buttons two">
      <button type="button" id="checkoutCancel" class="throwit-modal-button">
        Cancel
      </button>
      <button type="button" id="checkoutConfirm" class="throwit-modal-button primary">
        Confirm
      </button>
    </div>
  `);

  const select = document.getElementById("checkoutDarts");
  const yesButton = document.getElementById("checkoutYes");
  const noButton = document.getElementById("checkoutNo");
  const confirmButton = document.getElementById("checkoutConfirm");
  const cancelButton = document.getElementById("checkoutCancel");

  yesButton.onclick = function() {
    doubleConfirmed = true;
    yesButton.classList.add("selected");
    noButton.classList.remove("selected");
  };

  noButton.onclick = function() {
    doubleConfirmed = false;
    noButton.classList.add("selected");
    yesButton.classList.remove("selected");
  };

  cancelButton.onclick = closeThrowItModal;

  confirmButton.onclick = function() {
    dartsUsed = Number(select.value);

    if (![1, 2, 3].includes(dartsUsed)) {
      document.getElementById("checkoutError").textContent =
        "Choose between 1 and 3 darts.";
      return;
    }

    closeThrowItModal();
    onComplete(dartsUsed, doubleConfirmed);
  };
}

function showExitModal(onConfirm) {
  showThrowItModal(`
    <h2>Exit Match?</h2>
    <p>Are you sure you want to leave this match?</p>

    <div class="throwit-modal-buttons two">
      <button type="button" id="exitCancel" class="throwit-modal-button">
        Cancel
      </button>
      <button type="button" id="exitConfirm" class="throwit-modal-button danger">
        Exit Match
      </button>
    </div>
  `);

  document.getElementById("exitCancel").onclick = closeThrowItModal;

  document.getElementById("exitConfirm").onclick = function() {
    closeThrowItModal();
    onConfirm();
  };
}

// =====================================
// 501 MATCH SYSTEM
// =====================================

let matchState = null;
let selectedMultiplier = 1;
let currentDarts = [];
let matchEntryMode = "total";

// =====================================
// STATISTICS HELPERS
// =====================================

function createPlayerStatistics() {
  return {
    totalScore: 0,
    dartsThrown: 0,
    totalVisits: 0,
    visits60: 0,
    visits100: 0,
    visits140: 0,
    visits180: 0
  };
}

function copyStatistics(stats) {
  return { ...stats };
}

function recordVisit(player, score, dartsUsed) {
  if (!player.statistics) {
    player.statistics = createPlayerStatistics();
  }

  const darts = Math.max(1, Math.min(3, Number(dartsUsed) || 3));

  player.statistics.totalScore += score;
  player.statistics.dartsThrown += darts;
  player.statistics.totalVisits++;

  // Each visit belongs to ONE scoring category.
  // 180 is separate from 140+.

  if (score === 180) {
    player.statistics.visits180++;
  } else if (score >= 140) {
    player.statistics.visits140++;
  } else if (score >= 100) {
    player.statistics.visits100++;
  } else if (score >= 60) {
    player.statistics.visits60++;
  }
}

function getPlayerAverage(player) {
  const stats = player.statistics;

  if (!stats || stats.dartsThrown === 0) return "0.00";

  return ((stats.totalScore / stats.dartsThrown) * 3).toFixed(2);
}

function getPlayer60PlusPercentage(player) {
  const stats = player.statistics;

  if (!stats || stats.totalVisits === 0) return "0.0";

  const visits60Plus =
    stats.visits60 +
    stats.visits100 +
    stats.visits140 +
    stats.visits180;

  return ((visits60Plus / stats.totalVisits) * 100).toFixed(1);
}

// =====================================
// LIVE MATCH AVERAGES
// =====================================

function createLiveAverageDisplay() {
  if (document.getElementById("throwItLiveAverages")) return;

  const scoreboard = document.querySelector(".match-scoreboard");

  if (!scoreboard) {
    console.warn("Match scoreboard not found for live averages.");
    return;
  }

  const container = document.createElement("div");
  container.id = "throwItLiveAverages";

  container.innerHTML = `
    <div class="throwit-live-average" id="throwItLiveAverageCard0">
      <span class="throwit-live-average-name" id="throwItLiveAverageName0">
        Player 1
      </span>
      <strong class="throwit-live-average-value" id="throwItLiveAverageValue0">
        0.00
      </strong>
      <span class="throwit-live-average-label">AVERAGE</span>
    </div>

    <div class="throwit-live-average" id="throwItLiveAverageCard1">
      <span class="throwit-live-average-name" id="throwItLiveAverageName1">
        Player 2
      </span>
      <strong class="throwit-live-average-value" id="throwItLiveAverageValue1">
        0.00
      </strong>
      <span class="throwit-live-average-label">AVERAGE</span>
    </div>
  `;

  scoreboard.insertAdjacentElement("afterend", container);
}

function updateLiveMatchAverages() {
  if (!matchState) return;

  createLiveAverageDisplay();

  matchState.players.forEach((player, index) => {
    const name = document.getElementById(
      "throwItLiveAverageName" + index
    );

    const value = document.getElementById(
      "throwItLiveAverageValue" + index
    );

    const card = document.getElementById(
      "throwItLiveAverageCard" + index
    );

    if (name) name.textContent = player.name;
    if (value) value.textContent = getPlayerAverage(player);

    if (card) {
      card.classList.toggle(
        "active",
        index === matchState.currentPlayer
      );
    }
  });
}

// =====================================
// START MATCH
// =====================================

window.start501Match = function() {
  const player1Input = document.getElementById("player1Name");
  const player2Input = document.getElementById("player2Name");
  const legsInput = document.getElementById("bestOfLegs");
  const setsInput = document.getElementById("bestOfSets");
  const gameInInput = document.getElementById("gameIn");
  const gameOutInput = document.getElementById("gameOut");

  if (!player1Input || !player2Input || !legsInput ||
      !setsInput || !gameInInput || !gameOutInput) {
    setMatchMessage("Some match settings are missing.");
    return;
  }

  const player1Name = player1Input.value.trim() || "Player 1";
  const player2Name = player2Input.value.trim() || "Player 2";

  const bestOfLegs = Number(legsInput.value);
  const bestOfSets = Number(setsInput.value);

  if (![1, 3, 5, 7, 9].includes(bestOfLegs) ||
      ![1, 3, 5, 7, 9].includes(bestOfSets)) {
    return;
  }

  matchState = {
    players: [
      {
        name: player1Name,
        remaining: 501,
        legs: 0,
        totalLegsWon: 0,
        sets: 0,
        hasStarted: gameInInput.value === "single",
        statistics: createPlayerStatistics()
      },
      {
        name: player2Name,
        remaining: 501,
        legs: 0,
        totalLegsWon: 0,
        sets: 0,
        hasStarted: gameInInput.value === "single",
        statistics: createPlayerStatistics()
      }
    ],

    currentPlayer: 0,
    firstPlayer: 0,
    legNumber: 1,
    setNumber: 1,
    bestOfLegs,
    bestOfSets,
    gameIn: gameInInput.value,
    gameOut: gameOutInput.value,
    startingScore: 501,
    turnStartScore: 501,
    history: [],
    finished: false
  };

  currentDarts = [];
  selectedMultiplier = 1;

  setMatchEntryMode("total");
  updateMatchDisplay();
  updateMatchDartSlots();

  const finishBox = document.getElementById("matchFinishBox");
  const entryArea = document.getElementById("matchEntryArea");
  const totalInput = document.getElementById("totalScoreInput");

  if (finishBox) finishBox.hidden = true;
  if (entryArea) entryArea.hidden = false;
  if (totalInput) totalInput.value = "";

  setMatchMessage("Match started. " + player1Name + " throws first.");

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";

  window.showPage("match-game");
};

// =====================================
// UPDATE SCOREBOARD
// =====================================

function updateMatchDisplay() {
  if (!matchState) return;

  matchState.players.forEach((player, index) => {
    const card = document.getElementById("matchPlayerCard" + index);
    const name = document.getElementById("matchPlayerName" + index);
    const turn = document.getElementById("matchTurn" + index);
    const remaining = document.getElementById("matchRemaining" + index);
    const details = document.getElementById("matchPlayerDetails" + index);

    if (name) name.textContent = player.name;
    if (remaining) remaining.textContent = player.remaining;

    if (details) {
      details.textContent =
        "Legs: " + player.legs +
        " · Sets: " + player.sets +
        (player.hasStarted ? "" : " · Needs double in");
    }

    if (card) {
      card.classList.toggle("active", index === matchState.currentPlayer);
    }

    if (turn) {
      turn.textContent =
        index === matchState.currentPlayer ? "● YOUR TURN" : "WAITING";
    }
  });

  const info = document.getElementById("matchInfo");

  if (info) {
    info.textContent =
      "Leg " + matchState.legNumber +
      " · Set " + matchState.setNumber +
      " · " +
      (matchState.gameIn === "double" ? "Double In" : "Single In") +
      " · " +
      (matchState.gameOut === "double" ? "Double Out" : "Single Out");
  }

  updateLiveMatchAverages();
}

// =====================================
// MATCH MESSAGE
// =====================================

function setMatchMessage(message) {
  const element = document.getElementById("matchMessage");
  if (element) element.textContent = message;
}

// =====================================
// CHANGE INPUT MODE
// =====================================

window.setMatchEntryMode = function(mode) {
  if (mode !== "total" && mode !== "darts") return;

  matchEntryMode = mode;

  const totalPanel = document.getElementById("totalScorePanel");
  const dartsPanel = document.getElementById("individualDartsPanel");
  const totalTab = document.getElementById("totalScoreTab");
  const dartsTab = document.getElementById("individualDartsTab");

  if (totalPanel) totalPanel.hidden = mode !== "total";
  if (dartsPanel) dartsPanel.hidden = mode !== "darts";
  if (totalTab) totalTab.classList.toggle("active", mode === "total");
  if (dartsTab) dartsTab.classList.toggle("active", mode === "darts");

  setMatchMessage("");
};

// =====================================
// TOTAL SCORE ENTRY
// =====================================

window.submitTotalScore = function() {
  if (!matchState || matchState.finished) return;

  const input = document.getElementById("totalScoreInput");
  if (!input) return;

  const score = Number(input.value);

  if (input.value.trim() === "" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > 180) {
    setMatchMessage("Enter a score between 0 and 180.");
    return;
  }

  const player = matchState.players[matchState.currentPlayer];

  if (!player.hasStarted && matchState.gameIn === "double") {
    setMatchMessage("Use Individual Darts to hit your first double.");
    return;
  }

  const newScore = player.remaining - score;

  if (newScore < 0 || newScore === 1) {
    finishTurn(0, true, "BUST! Score returned to the start of the turn.", 3);
    input.value = "";
    return;
  }

  if (newScore === 0) {
    if (matchState.gameOut === "double") {
      showCheckoutModal(function(dartsUsed, doubleConfirmed) {
        if (!matchState || matchState.finished) return;

        if (!doubleConfirmed) {
          finishTurn(
            0,
            true,
            "BUST! A Double Out must finish on a double.",
            dartsUsed
          );
          input.value = "";
          return;
        }

        const playerIndex = matchState.currentPlayer;
        const statsBefore = copyStatistics(player.statistics);

        recordVisit(player, score, dartsUsed);

        matchState.history.push({
          type: "checkout",
          playerIndex,
          statsBefore
        });

        input.value = "";
        finishLeg(playerIndex);
      });

      return;
    }

    const playerIndex = matchState.currentPlayer;
    recordVisit(player, score, 3);
    input.value = "";
    finishLeg(playerIndex);
    return;
  }

  finishTurn(score, false, "Scored " + score + ".", 3);
  input.value = "";
};

// =====================================
// MULTIPLIER SELECTION
// =====================================

window.setMatchMultiplier = function(multiplier) {
  if (![1, 2, 3].includes(multiplier)) return;

  selectedMultiplier = multiplier;
  updateMultiplierButtons();
};

function updateMultiplierButtons() {
  document.getElementById("multiplierSingle")
    ?.classList.toggle("active", selectedMultiplier === 1);

  document.getElementById("multiplierDouble")
    ?.classList.toggle("active", selectedMultiplier === 2);

  document.getElementById("multiplierTriple")
    ?.classList.toggle("active", selectedMultiplier === 3);
}

// =====================================
// ADD INDIVIDUAL DART
// =====================================

window.addMatchDart = function(number) {
  if (!matchState || matchState.finished || currentDarts.length >= 3) return;

  if (!Number.isInteger(number) || number < 0 || number > 25) return;

  if (number === 25 && selectedMultiplier === 3) {
    setMatchMessage("Triple 25 is not available.");
    return;
  }

  const dart = {
    number,
    multiplier: number === 0 ? 1 : selectedMultiplier,
    score: number === 0 ? 0 : number * selectedMultiplier,
    isDouble: number !== 0 && selectedMultiplier === 2
  };

  currentDarts.push(dart);
  selectedMultiplier = 1;

  updateMultiplierButtons();
  updateMatchDartSlots();
  updateDartStatus();

  if (currentDarts.length === 3) {
    submitIndividualTurn();
  } else {
    checkCurrentDartBust();
  }
};

// =====================================
// UPDATE DART STATUS
// =====================================

function updateDartStatus() {
  const total = currentDarts.reduce((sum, dart) => sum + dart.score, 0);
  const status = document.getElementById("matchDartStatus");

  if (status) {
    status.textContent =
      "Turn score: " + total +
      " · Darts: " + currentDarts.length + "/3";
  }
}

// =====================================
// CHECK CURRENT DARTS FOR BUST
// =====================================

function checkCurrentDartBust() {
  if (!matchState || currentDarts.length === 0) return;

  const player = matchState.players[matchState.currentPlayer];

  let score = 0;
  let hasStarted = player.hasStarted;

  for (const dart of currentDarts) {
    if (!hasStarted) {
      if (dart.isDouble) {
        hasStarted = true;
        score += dart.score;
      }
    } else {
      score += dart.score;
    }
  }

  const remaining = player.remaining - score;
  const lastDart = currentDarts[currentDarts.length - 1];

  if (remaining < 0 || remaining === 1 ||
      (remaining === 0 && matchState.gameOut === "double" && !lastDart.isDouble)) {
    setMatchMessage("BUST! Finish the turn to return to your starting score.");
  } else if (remaining === 0) {
    setMatchMessage("Checkout! Finish the turn to confirm the leg.");
  } else {
    setMatchMessage("");
  }
}

// =====================================
// UPDATE DART SLOTS
// =====================================

function updateMatchDartSlots() {
  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById("matchDartSlot" + i);
    if (!slot) continue;

    const dart = currentDarts[i];

    if (dart) {
      let label = "MISS";

      if (dart.number > 0) {
        const multiplierName =
          dart.multiplier === 1 ? "S" :
          dart.multiplier === 2 ? "D" : "T";

        label = multiplierName + dart.number;
      }

      slot.innerHTML =
        "Dart " + (i + 1) +
        "<strong>" + label + " (" + dart.score + ")</strong>";

      slot.classList.remove("current");
    } else {
      slot.innerHTML = "Dart " + (i + 1) + "<strong>—</strong>";
      slot.classList.toggle("current", i === currentDarts.length);
    }
  }
}

// =====================================
// UNDO CURRENT DART
// =====================================

window.undoMatchDart = function() {
  if (currentDarts.length === 0) return;

  currentDarts.pop();
  selectedMultiplier = 1;

  updateMultiplierButtons();
  updateMatchDartSlots();
  updateDartStatus();

  setMatchMessage("Last dart removed.");
};

// =====================================
// CLEAR CURRENT DARTS
// =====================================

window.clearMatchDarts = function() {
  currentDarts = [];
  selectedMultiplier = 1;

  updateMultiplierButtons();
  updateMatchDartSlots();

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";

  setMatchMessage("Darts cleared.");
};

// =====================================
// FINISH CURRENT TURN EARLY
// =====================================

window.finishMatchTurn = function() {
  if (!matchState || matchState.finished) return;

  if (currentDarts.length === 0) {
    setMatchMessage("Enter at least one dart first.");
    return;
  }

  submitIndividualTurn();
};

// =====================================
// SUBMIT INDIVIDUAL TURN
// =====================================

function submitIndividualTurn() {
  if (!matchState || currentDarts.length === 0) return;

  const player = matchState.players[matchState.currentPlayer];

  let score = 0;
  let hasStarted = player.hasStarted;

  for (const dart of currentDarts) {
    if (!hasStarted) {
      if (dart.isDouble) {
        hasStarted = true;
        score += dart.score;
      }
    } else {
      score += dart.score;
    }
  }

  const newScore = player.remaining - score;
  const lastDart = currentDarts[currentDarts.length - 1];
  const dartsUsed = currentDarts.length;

  const bust =
    newScore < 0 ||
    newScore === 1 ||
    (newScore === 0 &&
      matchState.gameOut === "double" &&
      !lastDart.isDouble);

  if (bust) {
    currentDarts = [];
    selectedMultiplier = 1;
    updateMatchDartSlots();

    finishTurn(
      0,
      true,
      "BUST! Your score returns to the start of the turn.",
      dartsUsed
    );
    return;
  }

  player.hasStarted = hasStarted;

  if (newScore === 0) {
    const playerIndex = matchState.currentPlayer;
    const statsBefore = copyStatistics(player.statistics);

    recordVisit(player, score, dartsUsed);

    matchState.history.push({
      type: "checkout",
      playerIndex,
      statsBefore
    });

    currentDarts = [];
    selectedMultiplier = 1;
    updateMatchDartSlots();

    finishLeg(playerIndex);
    return;
  }

  currentDarts = [];
  selectedMultiplier = 1;

  updateMatchDartSlots();
  updateMultiplierButtons();

  finishTurn(score, false, "Scored " + score + ".", dartsUsed);
}

// =====================================
// FINISH TURN
// =====================================

function finishTurn(score, isBust, message, dartsUsed = 3) {
  if (!matchState || matchState.finished) return;

  const playerIndex = matchState.currentPlayer;
  const player = matchState.players[playerIndex];

  const oldRemaining = player.remaining;
  const oldHasStarted = player.hasStarted;
  const statsBefore = copyStatistics(player.statistics);

  matchState.history.push({
    type: "turn",
    playerIndex,
    oldRemaining,
    oldHasStarted,
    statsBefore
  });

  if (isBust) {
    player.remaining = matchState.turnStartScore;
    recordVisit(player, 0, dartsUsed);
  } else {
    player.remaining -= score;
    recordVisit(player, score, dartsUsed);
  }

  currentDarts = [];
  selectedMultiplier = 1;

  matchState.currentPlayer = 1 - playerIndex;
  matchState.turnStartScore =
    matchState.players[matchState.currentPlayer].remaining;

  updateMatchDisplay();
  updateMatchDartSlots();
  updateMultiplierButtons();

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";

  setMatchMessage(message);

  const totalInput = document.getElementById("totalScoreInput");
  if (totalInput) totalInput.value = "";
}

// =====================================
// FINISH LEG
// =====================================

function finishLeg(winnerIndex) {
  if (!matchState || matchState.finished) return;

  const winner = matchState.players[winnerIndex];

  matchState.history.push({
    type: "leg",
    winnerIndex,
    previousPlayer: matchState.currentPlayer,
    previousFirstPlayer: matchState.firstPlayer,
    previousLegNumber: matchState.legNumber,
    previousSetNumber: matchState.setNumber
  });

  winner.legs++;
  winner.totalLegsWon++;

  const legsNeeded = Math.floor(matchState.bestOfLegs / 2) + 1;

  if (winner.legs >= legsNeeded) {
    winner.sets++;

    matchState.players.forEach(player => {
      player.legs = 0;
    });

    const setsNeeded = Math.floor(matchState.bestOfSets / 2) + 1;

    if (winner.sets >= setsNeeded) {
      finishMatch(winnerIndex);
      return;
    }

    matchState.setNumber++;
  }

  matchState.legNumber++;
  matchState.firstPlayer = 1 - matchState.firstPlayer;

  resetLeg();
  updateMatchDisplay();

  setMatchMessage(winner.name + " wins the leg! New leg starting.");
}

// =====================================
// RESET LEG
// =====================================

function resetLeg() {
  matchState.players.forEach(player => {
    player.remaining = matchState.startingScore;
    player.hasStarted = matchState.gameIn === "single";
  });

  matchState.currentPlayer = matchState.firstPlayer;
  matchState.turnStartScore =
    matchState.players[matchState.currentPlayer].remaining;

  currentDarts = [];
  selectedMultiplier = 1;

  updateMatchDartSlots();
  updateMultiplierButtons();

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";
}

// =====================================
// FINISH MATCH
// =====================================

function finishMatch(winnerIndex) {
  matchState.finished = true;

  const winner = matchState.players[winnerIndex];

  const winnerText = document.getElementById("matchWinnerText");
  const details = document.getElementById("matchFinishDetails");

  if (winnerText) winnerText.textContent = winner.name + " Wins!";
  if (details) details.textContent = "Final result: " + winner.sets + " sets won.";

  updateMatchDisplay();
  showMatchStatistics(winnerIndex);

  window.showPage("match-statistics");
}

// =====================================
// SHOW MATCH STATISTICS
// =====================================

function showMatchStatistics(winnerIndex) {
  if (!matchState) return;

  const winner = matchState.players[winnerIndex];
  const winnerHeading = document.getElementById("statisticsWinner");

  if (winnerHeading) {
    winnerHeading.textContent = winner.name + " Wins the Match!";
  }

  matchState.players.forEach((player, index) => {
    const nameElement = document.getElementById("statisticsPlayer" + index);
    const grid = document.getElementById("statisticsGrid" + index);

    if (nameElement) nameElement.textContent = player.name;
    if (!grid) return;

    const stats = player.statistics;
    const average = getPlayerAverage(player);
    const percentage60Plus = getPlayer60PlusPercentage(player);

    grid.innerHTML = `
      <div class="stat-card">
        <strong>${average}</strong>
        <span>Average</span>
      </div>

      <div class="stat-card">
        <strong>${player.totalLegsWon}</strong>
        <span>Legs Won</span>
      </div>

      <div class="stat-card">
        <strong>${stats.visits60}</strong>
        <span>60–99</span>
      </div>

      <div class="stat-card">
        <strong>${stats.visits100}</strong>
        <span>100–139</span>
      </div>

      <div class="stat-card">
        <strong>${stats.visits140}</strong>
        <span>140–179</span>
      </div>

      <div class="stat-card">
        <strong>${stats.visits180}</strong>
        <span>180</span>
      </div>

      <div class="stat-card">
        <strong>${percentage60Plus}%</strong>
        <span>60+ Visits</span>
      </div>
    `;
  });
}

// =====================================
// EXIT MATCH
// =====================================

window.exitMatch = function() {
  if (!matchState) {
    window.showPage("match");
    return;
  }

  showExitModal(function() {
    matchState = null;
    currentDarts = [];
    selectedMultiplier = 1;

    window.showPage("match");
  });
};

// =====================================
// UNDO LAST TURN
// =====================================

window.undoMatchTurn = function() {
  if (!matchState || matchState.history.length === 0) {
    setMatchMessage("Nothing to undo.");
    return;
  }

  if (matchState.finished) {
    setMatchMessage("Start a new match to continue.");
    return;
  }

  const last = matchState.history.pop();

  if (last.type === "turn") {
    const player = matchState.players[last.playerIndex];

    player.remaining = last.oldRemaining;
    player.hasStarted = last.oldHasStarted;
    player.statistics = copyStatistics(last.statsBefore);

    matchState.currentPlayer = last.playerIndex;
    matchState.turnStartScore = last.oldRemaining;

    currentDarts = [];
    selectedMultiplier = 1;

    updateMatchDisplay();
    updateMatchDartSlots();
    updateMultiplierButtons();

    setMatchMessage("Last turn undone.");
    return;
  }

  if (last.type === "checkout") {
    const player = matchState.players[last.playerIndex];
    player.statistics = copyStatistics(last.statsBefore);

    const previous = matchState.history[matchState.history.length - 1];

    if (previous && previous.type === "leg") {
      matchState.history.pop();

      const winner = matchState.players[previous.winnerIndex];

      if (winner.legs > 0) winner.legs--;
      if (winner.totalLegsWon > 0) winner.totalLegsWon--;

      matchState.legNumber = previous.previousLegNumber;
      matchState.setNumber = previous.previousSetNumber;
      matchState.firstPlayer = previous.previousFirstPlayer;
      matchState.currentPlayer = previous.previousPlayer;

      matchState.players.forEach(item => {
        item.remaining = matchState.startingScore;
        item.hasStarted = matchState.gameIn === "single";
      });

      matchState.turnStartScore =
        matchState.players[matchState.currentPlayer].remaining;

      updateMatchDisplay();
      updateMatchDartSlots();
      updateMultiplierButtons();

      setMatchMessage("Checkout undone.");
      return;
    }

    setMatchMessage("Checkout undone.");
    return;
  }

  if (last.type === "leg") {
    const winner = matchState.players[last.winnerIndex];

    if (winner.legs > 0) winner.legs--;
    if (winner.totalLegsWon > 0) winner.totalLegsWon--;

    if (winner.sets > 0 && winner.legs === 0) {
      winner.sets--;
    }

    matchState.legNumber = last.previousLegNumber;
    matchState.setNumber = last.previousSetNumber;
    matchState.firstPlayer = last.previousFirstPlayer;
    matchState.currentPlayer = last.previousPlayer;

    matchState.players.forEach(player => {
      player.remaining = matchState.startingScore;
      player.hasStarted = matchState.gameIn === "single";
    });

    matchState.turnStartScore =
      matchState.players[matchState.currentPlayer].remaining;

    currentDarts = [];
    selectedMultiplier = 1;

    updateMatchDisplay();
    updateMatchDartSlots();
    updateMultiplierButtons();

    setMatchMessage("Last leg result undone.");
  }
};

// =====================================
// VIDEO PREVIEW
// =====================================

function previewVideo(inputId, previewId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);

  if (!input || !preview) return;

  input.addEventListener("change", function() {
    if (!input.files || !input.files[0]) return;

    if (preview.src && preview.src.startsWith("blob:")) {
      URL.revokeObjectURL(preview.src);
    }

    preview.src = URL.createObjectURL(input.files[0]);
    preview.hidden = false;
    preview.load();
  });
}

previewVideo("sideVideo", "sidePreview");
previewVideo("frontVideo", "frontPreview");

// =====================================
// START ANALYSIS
// =====================================

window.startAnalysis = function(type) {
  const side = document.getElementById("sideVideo");
  const front = document.getElementById("frontVideo");
  const message = document.getElementById("analysisMessage");

  if (!side || !front || !message) return;

  const hasSide = side.files && side.files.length > 0;
  const hasFront = front.files && front.files.length > 0;

  if (type === "full" && (!hasSide || !hasFront)) {
    message.textContent = "Please upload both videos.";
    return;
  }

  if (type === "single" && !hasSide && !hasFront) {
    message.textContent = "Please upload at least one video.";
    return;
  }

  message.textContent = "Video ready for analysis!";
};

// =====================================
// VIDEO FRAME READER
// =====================================

function waitForVideoMetadata(video) {
  return new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Video could not load."));
    video.load();
  });
}

function seekVideo(video, time) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      reject(new Error("Frame reading timed out."));
    }, 7000);

    function onSeeked() {
      clearTimeout(timeout);
      resolve();
    }

    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = time;
  });
}

// =====================================
// FIND POSSIBLE THROW MOMENTS
// =====================================

window.detectThrows = async function() {
  const message = document.getElementById("detectionMessage");
  const list = document.getElementById("throwList");
  const side = document.getElementById("sideVideo");
  const front = document.getElementById("frontVideo");

  if (!message || !list || !side || !front) return;

  const file = side.files[0] || front.files[0];

  if (!file) {
    message.textContent = "Please upload a video first.";
    return;
  }

  message.textContent = "Preparing video...";
  list.innerHTML = "";

  const video = document.createElement("video");
  const url = URL.createObjectURL(file);

  video.src = url;
  video.muted = true;
  video.preload = "auto";

  try {
    await waitForVideoMetadata(video);

    const duration = video.duration;

    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Invalid video duration.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas unavailable.");

    const count = Math.min(40, Math.max(10, Math.floor(duration * 1.2)));

    const scores = [];
    let previousFrame = null;

    for (let i = 0; i < count; i++) {
      const time = Math.min(
        duration - 0.05,
        (i + 1) * duration / (count + 1)
      );

      await seekVideo(video, time);
      ctx.drawImage(video, 0, 0, 32, 32);

      const pixels = ctx.getImageData(0, 0, 32, 32).data;
      const gray = [];

      for (let p = 0; p < pixels.length; p += 4) {
        gray.push((pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3);
      }

      let movement = 0;

      if (previousFrame) {
        for (let p = 0; p < gray.length; p++) {
          movement += Math.abs(gray[p] - previousFrame[p]);
        }

        movement /= gray.length;
      }

      scores.push({ time, movement });
      previousFrame = gray;

      message.textContent =
        "Analyzing " + Math.round((i + 1) / count * 100) + "%";

      await new Promise(resolve => setTimeout(resolve, 0));
    }

    const smooth = [];

    for (let i = 0; i < scores.length; i++) {
      const previous = scores[Math.max(0, i - 1)];
      const current = scores[i];
      const next = scores[Math.min(scores.length - 1, i + 1)];

      smooth.push({
        time: current.time,
        movement: (previous.movement + current.movement + next.movement) / 3
      });
    }

    const peaks = [];

    for (let i = 1; i < smooth.length - 1; i++) {
      if (
        smooth[i].movement >= smooth[i - 1].movement &&
        smooth[i].movement >= smooth[i + 1].movement
      ) {
        peaks.push(smooth[i]);
      }
    }

    peaks.sort((a, b) => b.movement - a.movement);

    const selected = [];

    for (const candidate of peaks) {
      const farEnough = selected.every(item =>
        Math.abs(item.time - candidate.time) >= 2
      );

      if (farEnough) selected.push(candidate);
      if (selected.length === 3) break;
    }

    if (selected.length < 3) {
      for (const candidate of smooth) {
        const farEnough = selected.every(item =>
          Math.abs(item.time - candidate.time) >= 2
        );

        if (farEnough) selected.push(candidate);
        if (selected.length === 3) break;
      }
    }

    selected.sort((a, b) => a.time - b.time);

    if (selected.length === 0) {
      throw new Error("No possible moments found.");
    }

    throwClips = {};

    selected.forEach((moment, index) => {
      const number = index + 1;

      throwClips[number] = {
        start: Math.max(0, moment.time - 1),
        end: Math.min(duration, moment.time + 1)
      };

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Throw " + number + " – Review";
      button.onclick = () => openThrow(number);

      list.appendChild(button);
    });

    localStorage.setItem("throwClips", JSON.stringify(throwClips));

    message.textContent =
      "Found " + selected.length + " possible moments. Review below.";

  } catch (error) {
    console.error("ThrowIt error:", error);
    message.textContent = "Analysis error: " + (error.message || String(error));
  } finally {
    URL.revokeObjectURL(url);
  }
};

// =====================================
// OPEN THROW CLIP
// =====================================

window.openThrow = function(number) {
  const player = document.getElementById("throwPlayer");
  const title = document.getElementById("throwTitle");
  const clip = document.getElementById("throwClip");
  const side = document.getElementById("sideVideo");
  const front = document.getElementById("frontVideo");

  const file = side.files[0] || front.files[0];

  if (!file || !player || !title || !clip) return;

  const saved = throwClips[number];
  if (!saved) return;

  if (currentClipUrl) URL.revokeObjectURL(currentClipUrl);

  currentClipUrl = URL.createObjectURL(file);

  title.textContent = "Throw " + number;
  player.hidden = false;

  clip.src = currentClipUrl;
  clip.load();

  clip.onloadedmetadata = function() {
    clip.currentTime = saved.start;

    clip.ontimeupdate = function() {
      if (clip.currentTime >= saved.end) {
        clip.pause();
        clip.currentTime = saved.end;
        clip.ontimeupdate = null;
      }
    };
  };

  player.scrollIntoView({ behavior: "smooth" });
};

// =====================================
// CLOSE THROW PLAYER
// =====================================

window.closeThrowPlayer = function() {
  const player = document.getElementById("throwPlayer");
  const clip = document.getElementById("throwClip");

  if (clip) clip.pause();
  if (player) player.hidden = true;
};

// =====================================
// SET THROW START
// =====================================

window.setThrowStart = function() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");

  if (!clip || !message) return;

  throwStart = clip.currentTime;
  message.textContent = "Start set at " + throwStart.toFixed(2) + " seconds.";
};

// =====================================
// SET THROW END
// =====================================

window.setThrowEnd = function() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");

  if (!clip || !message) return;

  throwEnd = clip.currentTime;
  message.textContent = "End set at " + throwEnd.toFixed(2) + " seconds.";
};

// =====================================
// SAVE THROW CLIP
// =====================================

window.saveThrowClip = function() {
  const title = document.getElementById("throwTitle");
  const message = document.getElementById("clipMessage");

  if (!title || !message) return;

  if (throwStart === null || throwEnd === null || throwEnd <= throwStart) {
    message.textContent = "Please set valid start and end times.";
    return;
  }

  const number = Number(title.textContent.replace("Throw ", ""));

  if (!Number.isFinite(number) || number < 1) {
    message.textContent = "Could not identify this throw.";
    return;
  }

  throwClips[number] = {
    start: throwStart,
    end: throwEnd
  };

  localStorage.setItem("throwClips", JSON.stringify(throwClips));

  message.textContent = "Throw " + number + " saved.";

  throwStart = null;
  throwEnd = null;
};

// =====================================
// THROWIT AI - WORKER STATE
// =====================================

let poseWorker = null;
let workerReady = false;
let workerFailed = false;
let workerFramePending = false;

let smoothLandmarks = null;
let previousRawLandmarks = null;
let previousSampleTime = null;

let landmarkTransitionFrom = null;
let landmarkTransitionTo = null;
let landmarkTransitionStart = 0;
let landmarkTransitionDuration = 15;

let fallbackPoseLandmarker = null;
let fallbackReady = false;
let fallbackLoading = false;

let lastDetectionTime = 0;

// =====================================
// WORKER FAILURE HANDLER
// =====================================

function failWorker(reason) {
  console.error("ThrowIt worker failed:", reason);

  workerFailed = true;
  workerReady = false;
  workerFramePending = false;

  if (poseWorker) {
    poseWorker.terminate();
    poseWorker = null;
  }

  initializeFallbackAI();
}

// =====================================
// WORKER INITIALIZATION
// =====================================

function initializeThrowItWorker() {
  try {
    poseWorker = new Worker("./pose-worker.js?v=20261229f");

    poseWorker.onmessage = function(event) {
      const data = event.data;

      if (data.type === "loading") {
        console.log("ThrowIt AI worker is loading...");
      }

      if (data.type === "ready") {
        workerReady = true;
        workerFailed = false;
        console.log("SUCCESS: ThrowIt AI worker ready!");
      }

      if (data.type === "performance") {
        throwItAIFPS = data.analysesPerSecond || 0;
        throwItAverageAI = data.averageAnalysisTime || 0;
      }

      if (data.type === "result") {
        workerFramePending = false;

        if (data.landmarks) {
          updateLandmarks(data.landmarks, data.videoTime, data.analysisTime);
        }
      }

      if (data.type === "error") {
        failWorker(data.message || "Unknown worker error");
      }
    };

    poseWorker.onerror = function(error) {
      failWorker(error.message || "Worker could not run");
    };

    poseWorker.postMessage({ type: "init" });

  } catch (error) {
    failWorker(error);
  }
}

// =====================================
// FALLBACK AI
// =====================================

async function initializeFallbackAI() {
  if (fallbackLoading || fallbackReady) return;

  fallbackLoading = true;

  try {
    console.log("Loading fallback AI on main thread...");

    await window.ThrowItPoseReady;

    if (!window.ThrowItPose) {
      throw new Error("MediaPipe library is not available.");
    }

    const vision = await window.ThrowItPose.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/wasm"
    );

    fallbackPoseLandmarker =
      await window.ThrowItPose.PoseLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "CPU"
          },
          runningMode: "VIDEO",
          numPoses: 1
        }
      );

    fallbackReady = true;
    console.log("SUCCESS: ThrowIt fallback AI ready!");

  } catch (error) {
    console.error("Fallback AI loading error:", error);

  } finally {
    fallbackLoading = false;
  }
}

// =====================================
// GET INTERPOLATED LANDMARKS
// =====================================

function getDisplayedLandmarks(now = performance.now()) {
  if (!landmarkTransitionTo) return smoothLandmarks;
  if (!landmarkTransitionFrom) return landmarkTransitionTo;

  const elapsed = now - landmarkTransitionStart;

  const progress = Math.max(
    0,
    Math.min(1, elapsed / landmarkTransitionDuration)
  );

  const eased = progress * progress * (3 - 2 * progress);

  return landmarkTransitionTo.map((target, index) => {
    const start = landmarkTransitionFrom[index];

    if (!start) return { ...target };

    return {
      ...target,
      x: start.x + (target.x - start.x) * eased,
      y: start.y + (target.y - start.y) * eased,
      z: start.z + (target.z - start.z) * eased
    };
  });
}

// =====================================
// PROCESS LANDMARKS - FAST ADAPTIVE TRACKING
// =====================================

function updateLandmarks(rawLandmarks, sampleTime, analysisTime = 0) {
  if (!rawLandmarks || !Number.isFinite(sampleTime)) return;

  const now = performance.now();

  let interval =
    previousSampleTime === null
      ? 1 / 30
      : sampleTime - previousSampleTime;

  if (!Number.isFinite(interval) || interval <= 0 || interval > 0.5) {
    updateLandmarks.filterState = null;
    interval = 1 / 30;
  }

  if (!updateLandmarks.filterState ||
      updateLandmarks.filterState.length !== rawLandmarks.length) {
    updateLandmarks.filterState = rawLandmarks.map(point => ({
      x: point.x,
      y: point.y,
      z: point.z
    }));
  }

  const currentlyDisplayed = getDisplayedLandmarks(now);

  const filteredLandmarks = rawLandmarks.map((target, index) => {
    const state = updateLandmarks.filterState[index];

    const dx = target.x - state.x;
    const dy = target.y - state.y;
    const dz = target.z - state.z;

    const movement = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const alpha = Math.min(1, 0.95 + movement * 2);

    const x = state.x + dx * alpha;
    const y = state.y + dy * alpha;
    const z = state.z + dz * alpha;

    updateLandmarks.filterState[index] = { x, y, z };

    return { ...target, x, y, z };
  });

  landmarkTransitionFrom = currentlyDisplayed
    ? currentlyDisplayed.map(point => ({ ...point }))
    : filteredLandmarks.map(point => ({ ...point }));

  landmarkTransitionTo = filteredLandmarks.map(point => ({ ...point }));
  landmarkTransitionStart = now;
  landmarkTransitionDuration = 15;

  smoothLandmarks = filteredLandmarks;

  previousRawLandmarks = rawLandmarks.map(point => ({ ...point }));
  previousSampleTime = sampleTime;
}

// =====================================
// TEST AI ON VIDEO
// =====================================

window.testPoseOnVideo = async function() {
  const video = document.getElementById("sidePreview");

  if (!video || !video.src || video.readyState < 2) {
    setMatchMessage("Please upload your side video first.");
    return;
  }

  if (!workerReady && !fallbackReady) {
    setMatchMessage("AI model is still loading. Please wait.");
    return;
  }

  try {
    if (workerReady && poseWorker) {
      const bitmap = await createImageBitmap(video);

      if (!workerReady || !poseWorker) {
        bitmap.close();
        return;
      }

      poseWorker.postMessage({
        type: "frame",
        bitmap,
        timestamp: performance.now(),
        videoTime: video.currentTime
      }, [bitmap]);

      console.log("Test frame sent to ThrowIt worker.");
      return;
    }

    if (fallbackReady) {
      const result = fallbackPoseLandmarker.detectForVideo(
        video,
        performance.now()
      );

      if (result.landmarks && result.landmarks.length > 0) {
        console.table({
          shoulder: result.landmarks[0][12],
          elbow: result.landmarks[0][14],
          wrist: result.landmarks[0][16]
        });

        console.log("Body detected! Check the Console.");
      } else {
        console.log("No body detected.");
      }
    }

  } catch (error) {
    console.error("Pose test failed:", error);
  }
};

// =====================================
// THROWIT AI - RESPONSIVE POSE OVERLAY
// =====================================

(function setupPoseOverlay() {
  const video = document.getElementById("sidePreview");
  const canvas = document.getElementById("poseCanvas");
  const wrapper = document.getElementById("poseWrapper");

  if (!video || !canvas || !wrapper) {
    console.error("Pose overlay elements missing.");
    return;
  }

  const ctx = canvas.getContext("2d");

  const analysisCanvas = document.createElement("canvas");
  const analysisCtx = analysisCanvas.getContext("2d", { alpha: false });

  let animationId = null;
  let fpsFrames = 0;
  let fpsLastTime = performance.now();

  // CANVAS SIZE

  function resizeCanvas() {
    if (!video.videoWidth || !video.videoHeight) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const scale = Math.min(1, 256 / video.videoWidth);

    analysisCanvas.width = Math.round(video.videoWidth * scale);
    analysisCanvas.height = Math.round(video.videoHeight * scale);
  }

  // DRAW ARM

  function drawArm(landmarks, shoulderIndex, elbowIndex, wristIndex) {
    const points = [
      landmarks[shoulderIndex],
      landmarks[elbowIndex],
      landmarks[wristIndex]
    ];

    if (points.some(point => !point || point.visibility < 0.35)) return;

    ctx.beginPath();

    ctx.moveTo(
      points[0].x * canvas.width,
      points[0].y * canvas.height
    );

    ctx.lineTo(
      points[1].x * canvas.width,
      points[1].y * canvas.height
    );

    ctx.lineTo(
      points[2].x * canvas.width,
      points[2].y * canvas.height
    );

    ctx.strokeStyle = "#39ff14";
    ctx.lineWidth = Math.max(4, canvas.width * 0.006);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    points.forEach(point => {
      ctx.beginPath();

      ctx.arc(
        point.x * canvas.width,
        point.y * canvas.height,
        Math.max(6, canvas.width * 0.009),
        0,
        Math.PI * 2
      );

      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.strokeStyle = "#39ff14";
      ctx.lineWidth = 3;
      ctx.stroke();
    });
  }

  // CREATE A SCALED BITMAP

  function createAnalysisBitmap() {
    const width = analysisCanvas.width;
    const height = analysisCanvas.height;

    analysisCtx.drawImage(video, 0, 0, width, height);

    return createImageBitmap(analysisCanvas);
  }

  // SEND FRAME TO WORKER

  async function analyzeFrame() {
    if (video.paused || video.ended || !analysisCanvas.width) return;
    if (workerFramePending) return;

    const now = performance.now();
    const sampleTime = video.currentTime;

    try {
      if (workerReady && poseWorker) {
        workerFramePending = true;

        const bitmap = await createAnalysisBitmap();

        if (video.paused || video.ended || !workerReady || !poseWorker) {
          bitmap.close();
          workerFramePending = false;
          return;
        }

        poseWorker.postMessage({
          type: "frame",
          bitmap,
          timestamp: performance.now(),
          videoTime: sampleTime
        }, [bitmap]);

        return;
      }

      if (workerFailed && fallbackReady) {
        if (now - lastDetectionTime < 1000 / 60) return;

        lastDetectionTime = now;

        analysisCtx.drawImage(
          video,
          0,
          0,
          analysisCanvas.width,
          analysisCanvas.height
        );

        const start = performance.now();

        const result = fallbackPoseLandmarker.detectForVideo(
          analysisCanvas,
          now
        );

        const analysisTime = performance.now() - start;

        if (result.landmarks && result.landmarks.length > 0) {
          updateLandmarks(result.landmarks[0], sampleTime, analysisTime);
        }
      }

    } catch (error) {
      workerFramePending = false;
      console.error("ThrowIt frame error:", error);
    }
  }

  // DRAW POSE

  function drawPose() {
    if (!video.videoWidth || !video.videoHeight) return;

    if (canvas.width !== video.videoWidth ||
        canvas.height !== video.videoHeight) {
      resizeCanvas();
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const displayedLandmarks = getDisplayedLandmarks();
    if (!displayedLandmarks) return;

    drawArm(displayedLandmarks, 11, 13, 15);
    drawArm(displayedLandmarks, 12, 14, 16);
  }

  // ANIMATION + FPS

  function animate() {
    if (video.ended) {
      animationId = null;
      return;
    }

    fpsFrames++;

    const currentTime = performance.now();

    if (currentTime - fpsLastTime >= 1000) {
      throwItRenderFPS = Math.round(
        fpsFrames * 1000 / (currentTime - fpsLastTime)
      );

      const fpsDisplay = document.getElementById("throwItFPS");

      if (fpsDisplay) {
        let displayText =
          "FPS: " + throwItRenderFPS +
          " | AI: " + throwItAIFPS;

        if (throwItAverageAI > 0) {
          displayText += " | AI time: " + throwItAverageAI.toFixed(1) + "ms";
        }

        fpsDisplay.textContent = displayText;
      }

      fpsFrames = 0;
      fpsLastTime = currentTime;
    }

    if (!video.paused) analyzeFrame();

    drawPose();

    animationId = requestAnimationFrame(animate);
  }

  // VIDEO EVENTS

  video.addEventListener("loadedmetadata", resizeCanvas);

  video.addEventListener("play", function() {
    if (animationId !== null) cancelAnimationFrame(animationId);

    fpsFrames = 0;
    fpsLastTime = performance.now();

    animationId = requestAnimationFrame(animate);
  });

  video.addEventListener("pause", function() {
    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    drawPose();
  });

  video.addEventListener("seeked", function() {
    smoothLandmarks = null;
    previousRawLandmarks = null;
    previousSampleTime = null;

    updateLandmarks.filterState = null;

    landmarkTransitionFrom = null;
    landmarkTransitionTo = null;
    landmarkTransitionStart = 0;

    lastDetectionTime = 0;

    drawPose();

    if (!video.paused) analyzeFrame();
  });

  window.addEventListener("resize", resizeCanvas);

  console.log("ThrowIt responsive pose overlay ready!");
})();

// =====================================
// START WORKER
// =====================================

initializeThrowItWorker();
