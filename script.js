```javascript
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
// DARTBOTS
// =====================================

const dartbots = [
  { name: "James", average: 10, face: "🙂" },
  { name: "Oliver", average: 20, face: "😎" },
  { name: "Charlie", average: 30, face: "🤠" },
  { name: "Harry", average: 40, face: "😄" },
  { name: "Jack", average: 50, face: "🥸" },
  { name: "George", average: 60, face: "😏" },
  { name: "Thomas", average: 70, face: "🤓" },
  { name: "William", average: 80, face: "😃" },
  { name: "Henry", average: 90, face: "🧐" },
  { name: "Lucas", average: 100, face: "😎" }
];

let selectedDartbot = null;
let matchType = "friend";
let bullupState = null;
let botTurnRunning = false;
let botTurnToken = 0;

// =====================================
// PAGE NAVIGATION
// =====================================

window.showPage = function(page) {
  const pages = [
    "home", "record", "professional", "saves", "exercises",
    "match", "match-friend", "match-dartbot",
    "match-bullup", "match-game", "match-statistics",
    "practice-scoring", "practice-doubles", "practice-clock-single",
    "practice-clock-double", "practice-clock-triple", "practice-checkouts",
    "practice-bullseye"
  ];

  pages.forEach(id => {
    const section = document.getElementById(id);
    if (section) section.hidden = id !== page;
  });

  if (!String(page).startsWith("practice-")) {
    document.querySelectorAll(".practice-leaderboard").forEach(node => node.remove());
  }

  console.log("ThrowIt page opened:", page);
};

// =====================================
// DARTBOT SELECTION
// =====================================

function createDartbotSelection() {
  const grid = document.getElementById("dartbotGrid");
  if (!grid) return;

  grid.innerHTML = "";

  dartbots.forEach((bot, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dartbot-tile";
    button.innerHTML = `
      <span class="bot-avatar">${bot.face}</span>
      <span>
        <span class="bot-name">${bot.name}</span>
        <span class="bot-average">${bot.average} Average</span>
      </span>
    `;

    button.onclick = () => chooseDartbot(index);
    grid.appendChild(button);
  });
}

function chooseDartbot(index) {
  selectedDartbot = dartbots[index];
  if (!selectedDartbot) return;

  document.getElementById("dartbotChoosePanel").hidden = true;
  document.getElementById("dartbotSettingsPanel").hidden = false;

  document.getElementById("botPlayer2Name").value =
    selectedDartbot.name;

  document.getElementById("dartbotSetupName").textContent =
    selectedDartbot.name + " · " +
    selectedDartbot.average + " Average";

  document.getElementById("selectedBotLabel").textContent =
    selectedDartbot.name + " selected";
}

window.backToDartbotChoice = function() {
  document.getElementById("dartbotChoosePanel").hidden = false;
  document.getElementById("dartbotSettingsPanel").hidden = true;
};

// =====================================
// THROWIT CUSTOM POPUP
// =====================================

function createThrowItModal() {
  if (document.getElementById("throwItModal")) return;

  const style = document.createElement("style");
  style.textContent = `
    #throwItModal {
      position:fixed;inset:0;z-index:99999;display:none;
      align-items:center;justify-content:center;padding:20px;
      background:rgba(0,0,0,.82)
    }
    #throwItModal.visible{display:flex}
    .throwit-modal-box{
      width:100%;max-width:380px;padding:25px;
      border:2px solid #20d968;border-radius:18px;
      background:#101b14;color:#f4fff8;text-align:center;
      animation:throwItModalIn .18s ease-out
    }
    @keyframes throwItModalIn{
      from{opacity:0;transform:scale(.94)}
      to{opacity:1;transform:scale(1)}
    }
    .throwit-modal-box h2{margin:0 0 12px;color:#8cff65;font-size:25px}
    .throwit-modal-box p{color:#b7c8bb;line-height:1.5;margin-bottom:20px}
    .throwit-modal-buttons{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:15px}
    .throwit-modal-buttons.two{grid-template-columns:1fr 1fr}
    .throwit-modal-button{
      padding:14px 8px;border:1px solid #20d968;border-radius:10px;
      background:#07100b;color:white;font-size:16px;font-weight:bold;cursor:pointer
    }
    .throwit-modal-button.primary{background:#20d968;color:#07100b}
    .throwit-modal-button.danger{border-color:#a34a4a;background:#251010;color:#ffbaba}
    .throwit-modal-select{
      width:100%;padding:14px;margin:5px 0 18px;border:1px solid #20d968;
      border-radius:10px;background:#07100b;color:white;font-size:17px
    }
    .throwit-modal-label{display:block;margin-bottom:8px;color:white;text-align:left;font-weight:bold}
    .throwit-modal-question{margin:12px 0;color:white;text-align:left;font-weight:bold}
    .throwit-modal-choice{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:15px}
    .throwit-modal-choice button{
      padding:13px;border:1px solid #20d968;border-radius:10px;
      background:#07100b;color:white;font-weight:bold;cursor:pointer
    }
    .throwit-modal-choice button.selected{background:#20d968;color:#07100b}
    .throwit-modal-error{min-height:20px;color:#ff8585;font-size:13px;margin-bottom:10px}
    #throwItLiveAverages{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:15px 0}
    .throwit-live-average{padding:15px 10px;border:1px solid #263a2d;border-radius:12px;background:#111b15;text-align:center}
    .throwit-live-average.active{border-color:#20d968;box-shadow:0 0 12px #20d96820}
    .throwit-live-average-name{display:block;margin-bottom:7px;color:#a7b5aa;font-size:13px;overflow-wrap:anywhere}
    .throwit-live-average-value{display:block;color:#8cff65;font-size:25px;font-weight:bold}
    .throwit-live-average-label{display:block;margin-top:4px;color:#9aa99e;font-size:11px;letter-spacing:1px}
    @media(max-width:380px){
      #throwItLiveAverages{gap:7px}
      .throwit-live-average{padding:12px 5px}
      .throwit-live-average-value{font-size:21px}
    }
  `;
  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "throwItModal";
  modal.innerHTML = `<div class="throwit-modal-box"><div id="throwItModalContent"></div></div>`;
  document.body.appendChild(modal);
}

function closeThrowItModal() {
  document.getElementById("throwItModal")?.classList.remove("visible");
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
  let doubleConfirmed = true;

  showThrowItModal(`
    <h2>Checkout!</h2>
    <p>You have reached zero. Confirm your checkout details.</p>
    <label class="throwit-modal-label" for="checkoutDarts">How many darts did you use?</label>
    <select id="checkoutDarts" class="throwit-modal-select">
      <option value="1">1 dart</option>
      <option value="2">2 darts</option>
      <option value="3" selected>3 darts</option>
    </select>
    <div class="throwit-modal-question">Was your final dart a double?</div>
    <div class="throwit-modal-choice">
      <button type="button" id="checkoutYes" class="selected">YES</button>
      <button type="button" id="checkoutNo">NO</button>
    </div>
    <div id="checkoutError" class="throwit-modal-error"></div>
    <div class="throwit-modal-buttons two">
      <button type="button" id="checkoutCancel" class="throwit-modal-button">Cancel</button>
      <button type="button" id="checkoutConfirm" class="throwit-modal-button primary">Confirm</button>
    </div>
  `);

  const yes = document.getElementById("checkoutYes");
  const no = document.getElementById("checkoutNo");

  yes.onclick = () => {
    doubleConfirmed = true;
    yes.classList.add("selected");
    no.classList.remove("selected");
  };

  no.onclick = () => {
    doubleConfirmed = false;
    no.classList.add("selected");
    yes.classList.remove("selected");
  };

  document.getElementById("checkoutCancel").onclick = closeThrowItModal;

  document.getElementById("checkoutConfirm").onclick = () => {
    const darts = Number(document.getElementById("checkoutDarts").value);
    if (![1, 2, 3].includes(darts)) {
      document.getElementById("checkoutError").textContent =
        "Choose between 1 and 3 darts.";
      return;
    }
    closeThrowItModal();
    onComplete(darts, doubleConfirmed);
  };
}

function showExitModal(onConfirm) {
  showThrowItModal(`
    <h2>Exit Match?</h2>
    <p>Are you sure you want to leave this match?</p>
    <div class="throwit-modal-buttons two">
      <button type="button" id="exitCancel" class="throwit-modal-button">Cancel</button>
      <button type="button" id="exitConfirm" class="throwit-modal-button danger">Exit Match</button>
    </div>
  `);

  document.getElementById("exitCancel").onclick = closeThrowItModal;
  document.getElementById("exitConfirm").onclick = () => {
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
// STATISTICS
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
  if (!player.statistics) player.statistics = createPlayerStatistics();

  const darts = Math.max(1, Math.min(3, Number(dartsUsed) || 3));

  player.statistics.totalScore += score;
  player.statistics.dartsThrown += darts;
  player.statistics.totalVisits++;

  if (score === 180) player.statistics.visits180++;
  else if (score >= 140) player.statistics.visits140++;
  else if (score >= 100) player.statistics.visits100++;
  else if (score >= 60) player.statistics.visits60++;
}

function getPlayerAverage(player) {
  const stats = player.statistics;
  if (!stats || stats.dartsThrown === 0) return "0.00";
  return ((stats.totalScore / stats.dartsThrown) * 3).toFixed(2);
}

function getPlayer60PlusPercentage(player) {
  const stats = player.statistics;
  if (!stats || stats.totalVisits === 0) return "0.0";

  const visits =
    stats.visits60 + stats.visits100 +
    stats.visits140 + stats.visits180;

  return ((visits / stats.totalVisits) * 100).toFixed(1);
}

// =====================================
// LIVE MATCH AVERAGES
// =====================================

function createLiveAverageDisplay() {
  if (document.getElementById("throwItLiveAverages")) return;

  const scoreboard = document.querySelector(".match-scoreboard");
  if (!scoreboard) return;

  const container = document.createElement("div");
  container.id = "throwItLiveAverages";
  container.innerHTML = `
    <div class="throwit-live-average" id="throwItLiveAverageCard0">
      <span class="throwit-live-average-name" id="throwItLiveAverageName0">Player 1</span>
      <strong class="throwit-live-average-value" id="throwItLiveAverageValue0">0.00</strong>
      <span class="throwit-live-average-label">AVERAGE</span>
    </div>
    <div class="throwit-live-average" id="throwItLiveAverageCard1">
      <span class="throwit-live-average-name" id="throwItLiveAverageName1">Player 2</span>
      <strong class="throwit-live-average-value" id="throwItLiveAverageValue1">0.00</strong>
      <span class="throwit-live-average-label">AVERAGE</span>
    </div>
  `;
  scoreboard.insertAdjacentElement("afterend", container);
}

function updateLiveMatchAverages() {
  if (!matchState) return;
  createLiveAverageDisplay();

  matchState.players.forEach((player, index) => {
    const name = document.getElementById("throwItLiveAverageName" + index);
    const value = document.getElementById("throwItLiveAverageValue" + index);
    const card = document.getElementById("throwItLiveAverageCard" + index);

    if (name) name.textContent = player.name;
    if (value) value.textContent = getPlayerAverage(player);
    if (card) card.classList.toggle("active", index === matchState.currentPlayer);
  });
}

// =====================================
// START MATCH SETTINGS
// =====================================

window.start501Match = function(type = "friend") {
  matchType = type;

  let player1Name, player2Name, legs, sets, gameIn, gameOut;

  if (type === "dartbot") {
    if (!selectedDartbot) {
      alert("Please choose a Dartbot first.");
      return;
    }

    player1Name =
      document.getElementById("botPlayer1Name").value.trim() || "Player 1";
    player2Name = selectedDartbot.name;
    legs = Number(document.getElementById("botBestOfLegs").value);
    sets = Number(document.getElementById("botBestOfSets").value);
    gameIn = document.getElementById("botGameIn").value;
    gameOut = document.getElementById("botGameOut").value;
  } else {
    player1Name =
      document.getElementById("player1Name").value.trim() || "Player 1";
    player2Name =
      document.getElementById("player2Name").value.trim() || "Player 2";
    legs = Number(document.getElementById("bestOfLegs").value);
    sets = Number(document.getElementById("bestOfSets").value);
    gameIn = document.getElementById("gameIn").value;
    gameOut = document.getElementById("gameOut").value;
  }

  if (![1, 3, 5, 7, 9].includes(legs) ||
      ![1, 3, 5, 7, 9].includes(sets)) return;

  matchState = {
    players: [
      {
        name: player1Name,
        remaining: 501,
        legs: 0,
        totalLegsWon: 0,
        sets: 0,
        hasStarted: gameIn === "single",
        statistics: createPlayerStatistics()
      },
      {
        name: player2Name,
        remaining: 501,
        legs: 0,
        totalLegsWon: 0,
        sets: 0,
        hasStarted: gameIn === "single",
        statistics: createPlayerStatistics(),
        isDartbot: type === "dartbot"
      }
    ],
    currentPlayer: 0,
    firstPlayer: 0,
    legNumber: 1,
    setNumber: 1,
    bestOfLegs: legs,
    bestOfSets: sets,
    gameIn,
    gameOut,
    startingScore: 501,
    turnStartScore: 501,
    history: [],
    finished: false
  };Jag delar upp det i **5 block totalt** i stället för 3. Originalfilen är större än jag först räknade med, och då minskar risken att något kapas. Fortfarande bara en enda `script.js`-fil.

```javascript
  currentDarts = [];
  selectedMultiplier = 1;
  botTurnRunning = false;
  botTurnToken++;

  bullupState = {
    currentPlayer: 0,
    roundStarter: 0,
    results: [null, null],
    round: 1
  };

  [0, 1].forEach(index => {
    const name = document.getElementById("bullupName" + index);
    const value = document.getElementById("bullupValue" + index);
    const card = document.getElementById("bullupCard" + index);

    if (name) name.textContent = matchState.players[index].name;
    if (value) value.textContent = "Waiting";
    if (card) card.classList.remove("active");
  });

  updateBullUpDisplay();
  window.showPage("match-bullup");
};

// =====================================
// BULL-UP
// =====================================

function updateBullUpDisplay() {
  if (!bullupState || !matchState) return;

  const current = bullupState.currentPlayer;
  const player = matchState.players[current];

  const message = document.getElementById("bullupMessage");
  if (message) {
    message.textContent =
      player.name + " throws · Round " + bullupState.round;
  }

  [0, 1].forEach(index => {
    const card = document.getElementById("bullupCard" + index);
    if (card) card.classList.toggle("active", index === current);
  });
}

window.submitBullUp = function(score) {
  if (!bullupState || !matchState) return;
  if (![0, 25, 50].includes(score)) return;

  const playerIndex = bullupState.currentPlayer;
  bullupState.results[playerIndex] = score;

  const value = document.getElementById("bullupValue" + playerIndex);
  if (value) {
    value.textContent =
      score === 50 ? "Bullseye · 50" :
      score === 25 ? "Outer Bull · 25" : "Outside · 0";
  }

  if (playerIndex === 0) {
    bullupState.currentPlayer = 1;
    updateBullUpDisplay();

    // Dartbot automatically throws its bull-up dart.
    if (matchState.players[1].isDartbot) {
      setTimeout(() => {
        if (!bullupState || !matchState) return;
        submitBullUp(generateBotBullUp());
      }, 750);
    }
    return;
  }

  const first = bullupState.results[0];
  const second = bullupState.results[1];

  if (first === second) {
    bullupState.round++;
    bullupState.roundStarter = 1 - bullupState.roundStarter;
    bullupState.currentPlayer = bullupState.roundStarter;
    bullupState.results = [null, null];

    [0, 1].forEach(index => {
      const result = document.getElementById("bullupValue" + index);
      if (result) result.textContent = "Waiting";
    });

    updateBullUpDisplay();

    if (matchState.players[bullupState.currentPlayer].isDartbot) {
      setTimeout(() => {
        if (!bullupState || !matchState) return;
        submitBullUp(generateBotBullUp());
      }, 750);
    }
    return;
  }

  const winnerIndex = first > second ? 0 : 1;
  matchState.firstPlayer = winnerIndex;
  matchState.currentPlayer = winnerIndex;
  matchState.turnStartScore = 501;

  const message = document.getElementById("bullupMessage");
  if (message) {
    message.textContent =
      matchState.players[winnerIndex].name + " wins the bull-up and starts!";
  }

  setTimeout(() => {
    if (!matchState) return;
    startMatchAfterBullUp();
  }, 1100);
};

function generateBotBullUp() {
  const roll = Math.random();
  if (roll < 0.12) return 50;
  if (roll < 0.65) return 25;
  return 0;
}

function startMatchAfterBullUp() {
  if (!matchState) return;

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

  setMatchMessage(
    "Match started. " + matchState.players[matchState.currentPlayer].name +
    " throws first."
  );

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";

  window.showPage("match-game");
  maybeStartDartbotTurn();
}

window.exitBullUp = function() {
  matchState = null;
  bullupState = null;
  window.showPage("match");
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

    if (card) card.classList.toggle("active", index === matchState.currentPlayer);

    if (turn) {
      turn.textContent =
        index === matchState.currentPlayer ? "● YOUR TURN" : "WAITING";
      if (player.isDartbot && index === matchState.currentPlayer) {
        turn.textContent = "● DARTBOT TURN";
      }
    }
  });

  const info = document.getElementById("matchInfo");
  if (info) {
    info.textContent =
      "Leg " + matchState.legNumber +
      " · Set " + matchState.setNumber +
      " · " + (matchState.gameIn === "double" ? "Double In" : "Single In") +
      " · " + (matchState.gameOut === "double" ? "Double Out" : "Single Out");
  }

  updateLiveMatchAverages();
}

function setMatchMessage(message) {
  const element = document.getElementById("matchMessage");
  if (element) element.textContent = message;
}

// =====================================
// INPUT MODE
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
      !Number.isInteger(score) || score < 0 || score > 180) {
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
      showCheckoutModal((dartsUsed, doubleConfirmed) => {
        if (!matchState || matchState.finished) return;

        if (!doubleConfirmed) {
          finishTurn(0, true, "BUST! A Double Out must finish on a double.", dartsUsed);
          input.value = "";
          return;
        }

        const playerIndex = matchState.currentPlayer;
        const statsBefore = copyStatistics(player.statistics);
        recordVisit(player, score, dartsUsed);

        matchState.history.push({ type: "checkout", playerIndex, statsBefore });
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
// MULTIPLIERS
// =====================================

window.setMatchMultiplier = function(multiplier) {
  if (![1, 2, 3].includes(multiplier)) return;
  selectedMultiplier = multiplier;
  updateMultiplierButtons();
};

function updateMultiplierButtons() {
  document.getElementById("multiplierSingle")?.classList.toggle("active", selectedMultiplier === 1);
  document.getElementById("multiplierDouble")?.classList.toggle("active", selectedMultiplier === 2);
  document.getElementById("multiplierTriple")?.classList.toggle("active", selectedMultiplier === 3);
};

// =====================================
// INDIVIDUAL DARTS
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

  if (currentDarts.length === 3) submitIndividualTurn();
  else checkCurrentDartBust();
};

function updateDartStatus() {
  const total = currentDarts.reduce((sum, dart) => sum + dart.score, 0);
  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent =
    "Turn score: " + total + " · Darts: " + currentDarts.length + "/3";
}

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

window.undoMatchDart = function() {
  if (currentDarts.length === 0) return;
  currentDarts.pop();
  selectedMultiplier = 1;
  updateMultiplierButtons();
  updateMatchDartSlots();
  updateDartStatus();
  setMatchMessage("Last dart removed.");
};

window.clearMatchDarts = function() {
  currentDarts = [];
  selectedMultiplier = 1;
  updateMultiplierButtons();
  updateMatchDartSlots();

  const status = document.getElementById("matchDartStatus");
  if (status) status.textContent = "Choose your first dart.";
  setMatchMessage("Darts cleared.");
};

window.finishMatchTurn = function() {
  if (!matchState || matchState.finished) return;
  if (currentDarts.length === 0) {
    setMatchMessage("Enter at least one dart first.");
    return;
  }
  submitIndividualTurn();
};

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
    (newScore === 0 && matchState.gameOut === "double" && !lastDart.isDouble);

  if (bust) {
    currentDarts = [];
    selectedMultiplier = 1;
    updateMatchDartSlots();
    finishTurn(0, true, "BUST! Your score returns to the start of the turn.", dartsUsed);
    return;
  }

  player.hasStarted = hasStarted;

  if (newScore === 0) {
    const playerIndex = matchState.currentPlayer;
    const statsBefore = copyStatistics(player.statistics);
    recordVisit(player, score, dartsUsed);
    matchState.history.push({ type: "checkout", playerIndex, statsBefore });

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

  maybeStartDartbotTurn();
}

// =====================================
// DARTBOT THROW SIMULATION
// =====================================

function botGenerateDart(bot) {
  const skill = bot.average;

  // Better bots hit more trebles and doubles.
  const tripleChance = Math.min(0.55, Math.max(0.08, (skill - 30) / 150));
  const doubleChance = 0.10 + skill / 500;
  const missChance = Math.max(0.03, 0.18 - skill / 700);

  const roll = Math.random();

  if (roll < missChance) {
    return { number: 0, multiplier: 1, score: 0, isDouble: false };
  }

  let multiplier = 1;
  if (roll < missChance + tripleChance) multiplier = 3;
  else if (roll < missChance + tripleChance + doubleChance) multiplier = 2;

  const number = Math.floor(Math.random() * 20) + 1;

  return {
    number,
    multiplier,
    score: number * multiplier,
    isDouble: multiplier === 2
  };
}

function generateBotTurn(bot, player) {
  const darts = [];
  let score = 0;
  let hasStarted = player.hasStarted;
  const remaining = player.remaining;

  for (let i = 0; i < 3; i++) {
    let dart = botGenerateDart(bot);

    if (!hasStarted && matchState.gameIn === "double") {
      // The bot must hit a double to enter the game.
      if (dart.isDouble) {        hasStarted = true;
      } else {
        dart = { number: 0, multiplier: 1, score: 0, isDouble: false };
      }
    }

    const newTotal = score + dart.score;
    const left = remaining - newTotal;

    if (left < 0 || left === 1) {
      dart = { number: 0, multiplier: 1, score: 0, isDouble: false };
      darts.push(dart);
      return { darts, score: 0, bust: true, hasStarted: player.hasStarted };
    }

    if (left === 0) {
      if (matchState.gameOut === "double" && !dart.isDouble) {
        dart = { number: 0, multiplier: 1, score: 0, isDouble: false };
        darts.push(dart);
        return { darts, score: 0, bust: true, hasStarted: player.hasStarted };
      }

      darts.push(dart);
      score += dart.score;
      return { darts, score, checkout: true, hasStarted };
    }

    darts.push(dart);
    score += dart.score;
  }

  return { darts, score, bust: false, hasStarted };
}

function maybeStartDartbotTurn() {
  if (!matchState || matchState.finished || botTurnRunning) return;

  const player = matchState.players[matchState.currentPlayer];
  if (!player || !player.isDartbot) return;

  botTurnRunning = true;
  const token = ++botTurnToken;

  const entryArea = document.getElementById("matchEntryArea");
  const throwBox = document.getElementById("dartbotThrowBox");

  if (entryArea) entryArea.hidden = true;
  if (throwBox) throwBox.hidden = false;

  const title = document.getElementById("dartbotThrowTitle");
  if (title) {
    title.innerHTML =
      `<span class="bot-avatar">${selectedDartbot.face}</span> ${player.name} is throwing...`;
  }

  const result = generateBotTurn(selectedDartbot, player);
  animateDartbotThrow(result, token);
}

function animateDartbotThrow(result, token) {
  const message = document.getElementById("botThrowMessage");

  if (message) message.textContent = "Getting ready...";

  [0, 1, 2].forEach(i => {
    const dart = document.getElementById("botDart" + i);
    if (dart) dart.classList.remove("hit");
  });

  let index = 0;

  function throwNextDart() {
    if (!matchState || token !== botTurnToken) return;

    if (index >= result.darts.length) {
      setTimeout(() => finishDartbotTurn(result, token), 500);
      return;
    }

    const dartElement = document.getElementById("botDart" + index);
    const dart = result.darts[index];

    if (dartElement) dartElement.classList.add("hit");

    if (message) {
      message.textContent =
        "Dart " + (index + 1) + ": " +
        (dart.score === 0 ? "MISS" :
          (dart.multiplier === 3 ? "Triple " :
            dart.multiplier === 2 ? "Double " : "Single ") +
          dart.number + " · " + dart.score);
    }

    index++;
    setTimeout(throwNextDart, 800);
  }

  setTimeout(throwNextDart, 500);
}

function finishDartbotTurn(result, token) {
  if (!matchState || token !== botTurnToken) return;

  const player = matchState.players[matchState.currentPlayer];
  player.hasStarted = result.hasStarted;

  const throwBox = document.getElementById("dartbotThrowBox");
  if (throwBox) throwBox.hidden = true;

  const entryArea = document.getElementById("matchEntryArea");
  if (entryArea) entryArea.hidden = false;

  botTurnRunning = false;

  if (result.checkout) {
    const playerIndex = matchState.currentPlayer;
    const statsBefore = copyStatistics(player.statistics);

    recordVisit(player, result.score, result.darts.length);
    matchState.history.push({ type: "checkout", playerIndex, statsBefore });
    finishLeg(playerIndex);
    return;
  }

  finishTurn(
    result.score,
    result.bust,
    result.bust ? "Dartbot busts!" : "Dartbot scored " + result.score + ".",
    result.darts.length
  );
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
    matchState.players.forEach(player => player.legs = 0);

    const setsNeeded = Math.floor(matchState.bestOfSets / 2) + 1;
    if (winner.sets >= setsNeeded) {
      finishMatch(winnerIndex);
      return;
    }

    matchState.setNumber++;
  }

  matchState.legNumber++;

  // Alternate who starts each leg.
  matchState.firstPlayer = 1 - matchState.firstPlayer;

  resetLeg();
  updateMatchDisplay();

  setMatchMessage(winner.name + " wins the leg! New leg starting.");
  maybeStartDartbotTurn();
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
  botTurnRunning = false;
  botTurnToken++;

  const winner = matchState.players[winnerIndex];

  const winnerText = document.getElementById("matchWinnerText");
  const details = document.getElementById("matchFinishDetails");

  if (winnerText) winnerText.textContent = winner.name + " Wins!";
  if (details) details.textContent = "Final result: " + winner.sets + " sets won.";

  const entryArea = document.getElementById("matchEntryArea");
  const throwBox = document.getElementById("dartbotThrowBox");
  if (entryArea) entryArea.hidden = true;
  if (throwBox) throwBox.hidden = true;

  updateMatchDisplay();
  showMatchStatistics(winnerIndex);
  window.showPage("match-statistics");
}

// =====================================
// MATCH STATISTICS
// =====================================

function showMatchStatistics(winnerIndex) {
  if (!matchState) return;

  const winner = matchState.players[winnerIndex];
  const heading = document.getElementById("statisticsWinner");
  if (heading) heading.textContent = winner.name + " Wins the Match!";

  matchState.players.forEach((player, index) => {
    const name = document.getElementById("statisticsPlayer" + index);
    const grid = document.getElementById("statisticsGrid" + index);

    if (name) name.textContent = player.name;
    if (!grid) return;

    const stats = player.statistics;

    grid.innerHTML = `
      <div class="stat-card"><strong>${getPlayerAverage(player)}</strong><span>Average</span></div>
      <div class="stat-card"><strong>${player.totalLegsWon}</strong><span>Legs Won</span></div>
      <div class="stat-card"><strong>${stats.visits60}</strong><span>60–99</span></div>
      <div class="stat-card"><strong>${stats.visits100}</strong><span>100–139</span></div>
      <div class="stat-card"><strong>${stats.visits140}</strong><span>140–179</span></div>
      <div class="stat-card"><strong>${stats.visits180}</strong><span>180</span></div>
      <div class="stat-card"><strong>${getPlayer60PlusPercentage(player)}%</strong><span>60+ Visits</span></div>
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

  showExitModal(() => {
    matchState = null;
    bullupState = null;
    currentDarts = [];
    selectedMultiplier = 1;
    botTurnRunning = false;
    botTurnToken++;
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

  if (matchState.players[matchState.currentPlayer].isDartbot) {
    setMatchMessage("Wait for the Dartbot to finish its turn.");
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

    if (winner.sets > 0 && winner.legs === 0) winner.sets--;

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
      const time = Math.min(duration - 0.05, (i + 1) * duration / (count + 1));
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

      message.textContent = "Analyzing " + Math.round((i + 1) / count * 100) + "%";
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
      if (smooth[i].movement >= smooth[i - 1].movement &&
          smooth[i].movement >= smooth[i + 1].movement) {
        peaks.push(smooth[i]);
      }
    }

    peaks.sort((a, b) => b.movement - a.movement);

    const selected = [];

    for (const candidate of peaks) {
      const farEnough = selected.every(item => Math.abs(item.time - candidate.time) >= 2);
      if (farEnough) selected.push(candidate);
      if (selected.length === 3) break;
    }

    if (selected.length < 3) {
      for (const candidate of smooth) {
        const farEnough = selected.every(item => Math.abs(item.time - candidate.time) >= 2);
        if (farEnough) selected.push(candidate);
        if (selected.length === 3) break;
      }
    }

    selected.sort((a, b) => a.time - b.time);
    if (selected.length === 0) throw new Error("No possible moments found.");

    throwClips = {};

    selected.forEach((moment, index) => {
      const number = index + 1;      throwClips[number] = {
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

window.closeThrowPlayer = function() {
  const player = document.getElementById("throwPlayer");
  const clip = document.getElementById("throwClip");
  if (clip) clip.pause();
  if (player) player.hidden = true;
};

window.setThrowStart = function() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");
  if (!clip || !message) return;
  throwStart = clip.currentTime;
  message.textContent = "Start set at " + throwStart.toFixed(2) + " seconds.";
};

window.setThrowEnd = function() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");
  if (!clip || !message) return;
  throwEnd = clip.currentTime;
  message.textContent = "End set at " + throwEnd.toFixed(2) + " seconds.";
};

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

  throwClips[number] = { start: throwStart, end: throwEnd };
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
// INTERPOLATED LANDMARKS
// =====================================

function getDisplayedLandmarks(now = performance.now()) {
  if (!landmarkTransitionTo) return smoothLandmarks;
  if (!landmarkTransitionFrom) return landmarkTransitionTo;

  const elapsed = now - landmarkTransitionStart;
  const progress = Math.max(0, Math.min(1, elapsed / landmarkTransitionDuration));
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
// PROCESS LANDMARKS
// =====================================

function updateLandmarks(rawLandmarks, sampleTime, analysisTime = 0) {
  if (!rawLandmarks || !Number.isFinite(sampleTime)) return;

  const now = performance.now();

  let interval =
    previousSampleTime === null ? 1 / 30 : sampleTime - previousSampleTime;

  if (!Number.isFinite(interval) || interval <= 0 || interval > 0.5) {
    updateLandmarks.filterState = null;
    interval = 1 / 30;
  }

  if (!updateLandmarks.filterState ||
      updateLandmarks.filterState.length !== rawLandmarks.length) {
    updateLandmarks.filterState = rawLandmarks.map(point => ({
      x: point.x, y: point.y, z: point.z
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
// RESPONSIVE POSE OVERLAY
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

  function resizeCanvas() {
    if (!video.videoWidth || !video.videoHeight) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const scale = Math.min(1, 256 / video.videoWidth);
    analysisCanvas.width = Math.round(video.videoWidth * scale);
    analysisCanvas.height = Math.round(video.videoHeight * scale);
  }

  function drawArm(landmarks, shoulderIndex, elbowIndex, wristIndex) {
    const points = [
      landmarks[shoulderIndex],
      landmarks[elbowIndex],
      landmarks[wristIndex]
    ];

    if (points.some(point => !point || point.visibility < 0.35)) return;

    ctx.beginPath();
    ctx.moveTo(points[0].x * canvas.width, points[0].y * canvas.height);
    ctx.lineTo(points[1].x * canvas.width, points[1].y * canvas.height);
    ctx.lineTo(points[2].x * canvas.width, points[2].y * canvas.height);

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

  function createAnalysisBitmap() {
    const width = analysisCanvas.width;
    const height = analysisCanvas.height;
    analysisCtx.drawImage(video, 0, 0, width, height);
    return createImageBitmap(analysisCanvas);
  }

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
          video, 0, 0, analysisCanvas.width, analysisCanvas.height
        );

        const start = performance.now();
        const result = fallbackPoseLandmarker.detectForVideo(analysisCanvas, now);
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
          "FPS: " + throwItRenderFPS + " | AI: " + throwItAIFPS;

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
  });  });

  window.addEventListener("resize", resizeCanvas);
  console.log("ThrowIt responsive pose overlay ready!");
})();

// =====================================
// STARTUP
// =====================================

createDartbotSelection();
initializeThrowItWorker();


// =====================================
// PRACTICE MODES
// =====================================

const practiceModes = {
  scoring: { title: "Scoring", page: "practice-scoring" },
  doubles: { title: "Doubles", page: "practice-doubles" },
  "clock-single": { title: "Around the Clock - Singles", page: "practice-clock-single" },
  "clock-double": { title: "Around the Clock - Doubles", page: "practice-clock-double" },
  "clock-triple": { title: "Around the Clock - Trebles", page: "practice-clock-triple" },
  checkouts: { title: "Random Checkouts", page: "practice-checkouts" },
  bullseye: { title: "Bullseye", page: "practice-bullseye" }
};

let activePracticeMode = null;
let practiceState = null;
let practiceEntryMode = "total";
let practiceMultiplier = 1;
let practiceDarts = [];

function practiceLoad(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem("throwIt_" + key));
    return Array.isArray(value) ? value : fallback;
  } catch (error) {
    return fallback;
  }
}

function practiceSave(key, value) {
  try {
    localStorage.setItem("throwIt_" + key, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save practice data:", error);
  }
}

function practiceEscape(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function practiceCreatePages() {
  const host = document.getElementById("practiceDynamicPages");
  if (!host || host.dataset.ready === "yes") return;
  host.dataset.ready = "yes";

  Object.entries(practiceModes).forEach(([key, mode]) => {
    const section = document.createElement("section");
    section.id = mode.page;
    section.className = "practice-page";
    section.hidden = true;
    section.innerHTML = `
      <div class="practice-topbar">
        <button class="practice-back" onclick="leavePractice()">← Back</button>
        <h2 style="margin:0">${mode.title}</h2>
      </div>
      <div id="${mode.page}-content"></div>
    `;
    host.appendChild(section);
  });

  document.getElementById("practice-scoring-content").innerHTML = `
    <div class="practice-panel"><h3>Choose a scoring challenge</h3>
      <button class="practice-row" onclick="startScoringMode('20s')">20s</button>
      <button class="practice-row" onclick="startScoringMode('19s')">19s</button>
      <button class="practice-row" onclick="startScoringMode('99darts')">99 Darts</button>
    </div>`;
}

window.openPractice = function(mode) {
  practiceCreatePages();
  document.querySelectorAll(".practice-leaderboard").forEach(node => node.remove());
  activePracticeMode = mode;
  const page = practiceModes[mode]?.page;
  if (!page) return;
  if (mode === "doubles") renderDoublesSetup();
  if (mode.startsWith("clock-")) renderClockSetup(mode);
  if (mode === "checkouts") renderCheckoutSetup();
  if (mode === "bullseye") renderBullseyeSetup();
  if (mode === "scoring") renderScoringHome();
  window.showPage(page);
};

window.leavePractice = function() {
  practiceState = null;
  document.querySelectorAll(".practice-leaderboard").forEach(node => node.remove());
  window.showPage("exercises");
};

function practiceContent() {
  return document.getElementById(practiceModes[activePracticeMode].page + "-content");
}

function practiceLeaderboard(key, title, scoreLabel, descending = true) {
  const records = practiceLoad("leaderboard_" + key, []);
  records.sort((a, b) => descending ? b.score - a.score : a.score - b.score);
  const rows = records.slice(0, 5);
  const old = document.querySelector(".practice-leaderboard");
  if (old) old.remove();
  const panel = document.createElement("aside");
  panel.className = "practice-leaderboard";
  panel.innerHTML = `<h4>${title} · TOP 5</h4>${
    rows.length ? `<ol>${rows.map(row =>
      `<li>${practiceEscape(row.name)} — <strong>${practiceEscape(row.score)}${scoreLabel}</strong>${row.average ? `<small style="display:block;color:#aab8ad">Avg ${practiceEscape(row.average)}</small>` : ""}</li>`
    ).join("")}</ol>` : `<div class="empty">No records yet</div>`
  }`;
  document.body.appendChild(panel);
}

function practiceSubmitRecord(key, score, label, extra = {}, descending = true, scoreLabel = "") {
  const records = practiceLoad("leaderboard_" + key, []);
  const sortRecords = items => items.sort((a, b) => descending ? b.score - a.score : a.score - b.score);
  const sorted = sortRecords([...records, { name: "", score, ...extra }]).slice(0, 5);
  if (!sorted.some(item => item.name === "" && item.score === score)) return;
  let name = prompt("New personal best! What name should appear on the leaderboard?");
  if (!name || !name.trim()) name = "Player";
  const updated = sortRecords([...records, { name: name.trim().slice(0, 18), score, ...extra }]).slice(0, 5);
  practiceSave("leaderboard_" + key, updated);
  practiceLeaderboard(key, label, scoreLabel, descending);
}

function practiceStatsCard(value, label) {
  return `<div class="practice-stat"><strong>${value}</strong><span>${label}</span></div>`;
}

// ----- Doubles: 20 targets, five visits / fifteen darts each.
function renderDoublesSetup() {
  const content = practiceContent();
  if (!content) return;
  content.innerHTML = `
    <button class="practice-red-button" onclick="startDoublesPractice()">PRACTISE</button>
    <div class="practice-panel"><h3>Select doubles</h3>
      <label class="practice-row-select"><span><strong>Select all doubles</strong></span><input type="checkbox" id="doubleSelectAll" checked onchange="toggleAllDoubles(this.checked)"></label>
      <div id="doubleSelectionList">${Array.from({length:20}, (_, i) =>
        `<label class="practice-row-select"><span>Double ${i + 1}</span><input type="checkbox" class="double-target-check" value="${i + 1}" checked></label>`
      ).join("")}</div>
    </div>`;
}
window.toggleAllDoubles = function(checked) {
  document.querySelectorAll(".double-target-check").forEach(input => input.checked = checked);
};
window.startDoublesPractice = function() {
  const selected = [...document.querySelectorAll(".double-target-check:checked")].map(input => Number(input.value));
  if (!selected.length) { alert("Select at least one double."); return; }
  practiceState = { type: "doubles", targets: selected, targetIndex: 0, dartIndex: 0,
    attempts: Object.fromEntries(selected.map(n => [n, 0])),
    hits: Object.fromEntries(selected.map(n => [n, 0])) };
  renderDoublesTurn();
};
function renderDoublesTurn() {
  const state = practiceState, target = state.targets[state.targetIndex];
  practiceContent().innerHTML = `
    <div class="practice-panel"><div class="practice-progress">Double ${state.targetIndex + 1}/${state.targets.length}</div>
      <div class="practice-big-number">D${target}</div>
      <p class="practice-subtitle">Visit ${Math.floor(state.dartIndex / 3) + 1}/5 · Dart ${state.dartIndex % 3 + 1}/3</p>
      <p class="practice-subtitle">15 darts per double</p>
      <div class="practice-hit-miss"><button onclick="recordDoubleDart(true)">HIT</button><button onclick="recordDoubleDart(false)">MISS</button></div>
      <p class="practice-subtitle">Hits: ${state.hits[target]} · Attempts: ${state.attempts[target]}</p>
    </div>`;
}
window.recordDoubleDart = function(hit) {
  const s = practiceState; if (!s || s.type !== "doubles") return;
  const n = s.targets[s.targetIndex]; s.attempts[n]++;
  if (hit) s.hits[n]++;
  s.dartIndex++;
  if (s.dartIndex >= 15) {
    s.targetIndex++; s.dartIndex = 0;
    if (s.targetIndex >= s.targets.length) return finishDoublesPractice();
  }
  renderDoublesTurn();
};
function finishDoublesPractice() {
  const s = practiceState;
  const totalAttempts = Object.values(s.attempts).reduce((a,b)=>a+b,0);
  const totalHits = Object.values(s.hits).reduce((a,b)=>a+b,0);
  practiceContent().innerHTML = `<div class="practice-panel"><h3>Doubles complete!</h3>
    <div class="practice-stat-grid">${practiceStatsCard(totalHits + "/" + totalAttempts,"Total hits")}${practiceStatsCard(totalAttempts ? (totalHits/totalAttempts*100).toFixed(1)+"%" : "0%","Accuracy")}</div>
    <h3 style="margin-top:20px">Each double</h3>${s.targets.map(n =>
      `<div class="practice-results-row"><span>Double ${n}</span><strong>${s.hits[n]}/${s.attempts[n]} · ${s.attempts[n] ? (s.hits[n]/s.attempts[n]*100).toFixed(1) : 0}%</strong></div>`
    ).join("")}<button class="practice-red-button" onclick="renderDoublesSetup()">PRACTISE AGAIN</button></div>`;
  practiceState = null;
};

// ----- Around the Clock: hit/miss on 1-20, one number advances on a hit.
function renderClockSetup(mode) {
  const key = mode.replace("clock-", "");
  const label = key === "single" ? "Singles" : key === "double" ? "Doubles" : "Trebles";
  const boardKey = "clock_" + key;
  practiceLeaderboard(boardKey, label, " attempts", false);
  practiceContent().innerHTML = `<button class="practice-red-button" onclick="startClockPractice('${key}')">PRACTISE</button>
    <div class="practice-panel"><h3>${label} challenge</h3><p>Hit every number from 1 to 20 in order. A miss keeps you on the same number.</p>
    <p class="practice-muted">Your personal Top 5 is shown in the corner.</p></div>`;
}
window.startClockPractice = function(kind) {
  practiceState = { type:"clock", kind, number:1, attempts:{}, hits:0, totalAttempts:0 };
  renderClockTurn();
};
function renderClockTurn() {
  const s = practiceState, kind = s.kind;
  const ring = kind === "single" ? "SINGLE" : kind === "double" ? "DOUBLE" : "TREBLE";
  const highlight = kind === "single" ? "single" : kind === "double" ? "double" : "triple";
  practiceContent().innerHTML = `<div class="practice-panel">
    <div class="practice-progress">${s.number}/20</div>
    <svg class="practice-board" viewBox="0 0 300 300" role="img" aria-label="Dartboard target ${ring} ${s.number}">
      <circle cx="150" cy="150" r="143" fill="#111" stroke="#ddd" stroke-width="2"/>
      <circle cx="150" cy="150" r="125" fill="#f3f0e5" stroke="#222" stroke-width="2"/>
      <circle cx="150" cy="150" r="105" fill="#1d1d1d" stroke="#aaa" stroke-width="2"/>
      <circle cx="150" cy="150" r="83" fill="#f3f0e5" stroke="#222" stroke-width="2"/>
      <circle cx="150" cy="150" r="66" fill="#1d1d1d" stroke="#aaa" stroke-width="2"/>
      <circle cx="150" cy="150" r="43" fill="#f3f0e5" stroke="#222" stroke-width="2"/>
      <circle cx="150" cy="150" r="24" fill="#1b8d48" stroke="#ddd" stroke-width="2"/>
      <circle cx="150" cy="150" r="11" fill="#d92727" stroke="#ddd" stroke-width="2"/>
      <circle cx="150" cy="150" r="${highlight === "double" ? 132 : highlight === "triple" ? 74 : 92}" fill="none" stroke="#20d968" stroke-width="${highlight === "single" ? 42 : 13}" opacity=".95"/>
      <text x="150" y="158" fill="#20d968" font-size="24" font-weight="bold" text-anchor="middle">${s.number}</text>
    </svg>
    <div class="practice-target-label">HIT ${ring} ${s.number}</div>
    <p class="practice-subtitle">Hits: ${s.hits} · Attempts: ${s.totalAttempts}</p>
    <div class="practice-hit-miss"><button onclick="recordClockResult(true)">HIT</button><button onclick="recordClockResult(false)">MISS</button></div>
  </div>`;
}
window.recordClockResult = function(hit) {
  const s = practiceState; if (!s || s.type !== "clock") return;
  s.attempts[s.number] = (s.attempts[s.number] || 0) + 1;
  s.totalAttempts++;
  if (hit) { s.hits++; s.number++; }
  if (s.number > 20) return finishClockPractice();
  renderClockTurn();
};
function finishClockPractice() {
  const s = practiceState;
  const accuracy = s.totalAttempts ? s.hits / s.totalAttempts * 100 : 0;
  practiceSubmitRecord("clock_" + s.kind, s.totalAttempts, "Around the Clock", {}, false, " attempts");
  const rows = Array.from({length:20}, (_,i) => i+1).map(n =>
    `<div class="practice-results-row"><span>${n}</span><strong>${s.attempts[n] || 0} attempts</strong></div>`
  ).join("");
  practiceContent().innerHTML = `<div class="practice-panel"><h3>Challenge complete!</h3>
    <div class="practice-stat-grid">${practiceStatsCard(accuracy.toFixed(1)+"%","Accuracy")}${practiceStatsCard(s.totalAttempts,"Total attempts")}</div>
    <h3 style="margin-top:18px">Attempts per number</h3>${rows}
    <button class="practice-red-button" onclick="renderClockSetup('clock-${s.kind}')">PRACTISE AGAIN</button></div>`;
  practiceState = null;
};

// ----- Scoring modes.
function renderScoringHome() {
  const content = practiceContent(); if (!content) return;
  content.innerHTML = `<div class="practice-panel"><h3>Choose a scoring challenge</h3>
    <button class="practice-row" onclick="startScoringMode('20s')">20s</button>
    <button class="practice-row" onclick="startScoringMode('19s')">19s</button>
    <button class="practice-row" onclick="startScoringMode('99darts')">99 Darts</button></div>`;
}
window.startScoringMode = function(mode) {
  if (mode === "20s" || mode === "19s") {
    practiceState = { type:"streak", mode, streak:0, best:0, attempts:0 };
    practiceLeaderboard("scoring_" + mode, mode, " hits");
    renderStreakTurn();
  } else {
    practiceState = { type:"99darts", darts:0, score:0, visits:0, pending:[], mode:"total" };
    practiceEntryMode = "total"; practiceDarts = []; practiceMultiplier = 1;
    practiceLeaderboard("scoring_99darts", "99 Darts", " pts");
    render99DartsTurn();
  }
};
function renderStreakTurn() {
  const s = practiceState;
  practiceContent().innerHTML = `<div class="practice-panel"><div class="practice-big-number">${s.streak}</div>
    <div class="practice-target-label">HIT ${s.mode === "20s" ? "20" : "19"}</div>
    <p class="practice-subtitle">Current streak</p>
    <div class="practice-hit-miss"><button onclick="recordStreakResult(true)">HIT</button><button onclick="recordStreakResult(false)">MISS</button></div>
    <p class="practice-subtitle">Press MISS when you miss the target. Your streak ends.</p></div>`;
}
window.recordStreakResult = function(hit) {
  const s = practiceState; if (!s || s.type !== "streak") return;
  if (hit) { s.streak++; s.attempts++; renderStreakTurn(); return; }
  const score = s.streak;
  practiceSubmitRecord("scoring_" + s.mode, score, s.mode);
  practiceContent().innerHTML = `<div class="practice-panel"><h3>Round finished</h3>
    <div class="practice-big-number">${score}</div><p class="practice-subtitle">Consecutive hits</p>
    <button class="practice-red-button" onclick="startScoringMode('${s.mode}')">PRACTISE AGAIN</button></div>`;
  practiceState = null;
};

function render99DartsTurn() {
  const s = practiceState;
  const average = s.darts ? (s.score / s.darts * 3).toFixed(2) : "0.00";
  practiceContent().innerHTML = `<div class="practice-panel">
    <div class="practice-stat-grid">${practiceStatsCard(s.score,"Total score")}${practiceStatsCard(s.darts+"/99","Darts thrown")}${practiceStatsCard(average,"3-dart average")}${practiceStatsCard(s.visits,"Visits")}</div>
    <div class="practice-controls" style="margin-top:16px"><button class="${practiceEntryMode==="total"?"active":""}" onclick="setPracticeEntryMode('total')">Total Score</button><button class="${practiceEntryMode==="darts"?"active":""}" onclick="setPracticeEntryMode('darts')">Individual Darts</button></div>
    <div id="practice99Entry"></div></div>`;
  render99Entry();
}
window.setPracticeEntryMode = function(mode) {
  practiceEntryMode = mode; practiceDarts = []; practiceMultiplier = 1; render99DartsTurn();
};
function render99Entry() {
  const area = document.getElementById("practice99Entry"); if (!area) return;
  if (practiceEntryMode === "total") {
    area.innerHTML = `<h3>Visit ${practiceState.visits+1} · ${Math.min(3,99-practiceState.darts)} darts</h3>
      <input class="practice-input" id="practice99Total" type="number" min="0" max="180" placeholder="Visit score">
      <button class="practice-red-button" onclick="submit99Total()">SUBMIT VISIT</button>`;
  } else {
    area.innerHTML = `<h3>Visit ${practiceState.visits+1}</h3>
      <div class="practice-controls">${[1,2,3].map(n=>`<button class="${practiceMultiplier===n?"active":""}" onclick="setPracticeMultiplier(${n})">${["","Single","Double","Triple"][n]}</button>`).join("")}</div>
      <div class="practice-number-grid">${Array.from({length:20},(_,i)=>i+1).map(n=>`<button onclick="addPractice99Dart(${n})">${n}</button>`).join("")}<button onclick="addPractice99Dart(25)">25</button><button onclick="addPractice99Dart(0)">MISS</button></div>
      <p class="practice-muted">Darts: ${practiceDarts.length}/3 · Visit score: ${practiceDarts.reduce((a,d)=>a+d.score,0)}</p>
      <button class="practice-red-button" onclick="submit99Darts()">SUBMIT VISIT</button>`;
  }
}
window.setPracticeMultiplier = function(multiplier) { practiceMultiplier = multiplier; render99Entry(); };
window.addPractice99Dart = function(number) {
  if (practiceDarts.length >= Math.min(3,99-practiceState.darts)) return;
  if (number === 25 && practiceMultiplier === 3) return;
  practiceDarts.push({score:number===0?0:number*practiceMultiplier});
  practiceMultiplier = 1; render99Entry();
};
window.submit99Total = function() {
  const input = document.getElementById("practice99Total");
  const score = Number(input?.value);
  if (!input || input.value.trim()==="" || !Number.isInteger(score) || score<0 || score>180) { alert("Enter a score from 0 to 180."); return; }
  apply99Visit(score, Math.min(3,99-practiceState.darts));
};
window.submit99Darts = function() {
  if (!practiceDarts.length) { alert("Enter at least one dart."); return; }
  const count = practiceDarts.length, score = practiceDarts.reduce((a,d)=>a+d.score,0);
  apply99Visit(score,count); practiceDarts=[]; practiceMultiplier=1;
};
function apply99Visit(score, darts) {
  const s=practiceState; s.score+=score; s.darts+=darts; s.visits++;
  if (s.darts>=99) {
    practiceSubmitRecord("scoring_99darts",s.score,"99 Darts", {average:(s.score/99*3).toFixed(2)});
    practiceContent().innerHTML=`<div class="practice-panel"><h3>99 Darts complete!</h3><div class="practice-stat-grid">
      ${practiceStatsCard(s.score,"Total score")}${practiceStatsCard((s.score/99*3).toFixed(2),"3-dart average")}</div>
      <button class="practice-red-button" onclick="startScoringMode('99darts')">PRACTISE AGAIN</button></div>`;
    practiceState=null; return;
  }
  render99DartsTurn();
}

// ----- Random checkouts: 10 legs, up to 9 darts per checkout, double out.
const checkoutBogeys = new Set([159,162,163,165,166,168,169]);
function generateCheckoutNumber() {
  const options = [];
  for (let n=2;n<=170;n++) if (!checkoutBogeys.has(n)) options.push(n);
  return options[Math.floor(Math.random()*options.length)];
}
function renderCheckoutSetup() {
  practiceLeaderboard("checkouts","Best checkout","");
  practiceContent().innerHTML = `<button class="practice-red-button" onclick="startCheckoutPractice()">PRACTISE</button>
    <div class="practice-panel"><h3>Random Checkouts</h3><p>10 random checkouts. You have 9 darts (3 visits) to finish each one. Every checkout must end on a double.</p>
    <p class="practice-muted">The leaderboard records your highest checkout completed in three darts or fewer.</p></div>`;
}
window.startCheckoutPractice = function() {
  practiceState={type:"checkouts",round:0,target:generateCheckoutNumber(),remaining:0,darts:0,visits:0,score:0,highCheckout:0,results:[],pendingDarts:[],lastWasDouble:false};
  practiceEntryMode="total"; practiceDarts=[]; practiceMultiplier=1; renderCheckoutTurn();
};
function renderCheckoutTurn() {
  const s=practiceState;
  practiceContent().innerHTML=`<div class="practice-panel">
    <div class="practice-progress">Checkout ${s.round+1}/10</div>
    <div class="practice-big-number">${s.target}</div>
    <p class="practice-subtitle">Darts used: ${s.darts}/9 · Remaining: ${s.target-s.score}</p>
    <div class="practice-controls"><button class="${practiceEntryMode==="total"?"active":""}" onclick="setCheckoutEntryMode('total')">Total Score</button><button class="${practiceEntryMode==="darts"?"active":""}" onclick="setCheckoutEntryMode('darts')">Individual Darts</button></div>
    <div id="checkoutEntryArea"></div>
    <p class="practice-muted">Finish exactly on zero with a double. You can use three visits of three darts.</p>
  </div>`;
  renderCheckoutEntry();
}
window.setCheckoutEntryMode=function(mode){practiceEntryMode=mode;practiceDarts=[];practiceMultiplier=1;renderCheckoutTurn();};
function renderCheckoutEntry() {
  const area=document.getElementById("checkoutEntryArea"); if(!area)return;
  const s=practiceState, dartsLeft=9-s.darts;
  if(practiceEntryMode==="total"){
    area.innerHTML=`<h3>Visit ${Math.floor(s.darts/3)+1} · ${Math.min(3,dartsLeft)} darts</h3>
      <input class="practice-input" id="checkoutVisitScore" type="number" min="0" max="180" placeholder="Visit score">
      <label class="practice-row-select"><span>Final dart was a double</span><input id="checkoutVisitDouble" type="checkbox"></label>
      <button class="practice-red-button" onclick="submitCheckoutTotal()">SUBMIT VISIT</button>`;
  }else{
    area.innerHTML=`<h3>Visit ${Math.floor(s.darts/3)+1}</h3>
      <div class="practice-controls">${[1,2,3].map(n=>`<button class="${practiceMultiplier===n?"active":""}" onclick="setCheckoutMultiplier(${n})">${["","Single","Double","Triple"][n]}</button>`).join("")}</div>
      <div class="practice-number-grid">${Array.from({length:20},(_,i)=>i+1).map(n=>`<button onclick="addCheckoutDart(${n})">${n}</button>`).join("")}<button onclick="addCheckoutDart(25)">25</button><button onclick="addCheckoutDart(0)">MISS</button></div>
      <p class="practice-muted">Darts: ${practiceDarts.length}/3 · Visit score: ${practiceDarts.reduce((a,d)=>a+d.score,0)}</p>
      <button class="practice-red-button" onclick="submitCheckoutDarts()">SUBMIT VISIT</button>`;
  }
}
window.setCheckoutMultiplier=function(n){practiceMultiplier=n;renderCheckoutEntry();};
window.addCheckoutDart=function(n){
  if(practiceDarts.length>=Math.min(3,9-practiceState.darts))return;
  if(n===25&&practiceMultiplier===3)return;
  practiceDarts.push({number:n,multiplier:n===0?1:practiceMultiplier,score:n===0?0:n*practiceMultiplier,isDouble:n!==0&&practiceMultiplier===2});
  practiceMultiplier=1;renderCheckoutEntry();
};
window.submitCheckoutTotal=function(){
  const input=document.getElementById("checkoutVisitScore"), double=document.getElementById("checkoutVisitDouble");
  const score=Number(input?.value);
  if(!input||input.value.trim()===""||!Number.isInteger(score)||score<0||score>180){alert("Enter a visit score from 0 to 180.");return;}
  applyCheckoutVisit(score,Math.min(3,9-practiceState.darts),!!double?.checked);
};
window.submitCheckoutDarts=function(){
  if(!practiceDarts.length){alert("Enter at least one dart.");return;}
  const darts=practiceDarts.slice(),score=darts.reduce((a,d)=>a+d.score,0);
  const count=darts.length,last=darts[darts.length-1];
  practiceDarts=[];practiceMultiplier=1;
  applyCheckoutVisit(score,count,!!last.isDouble);
};
function applyCheckoutVisit(score,darts,lastDouble){
  const s=practiceState; s.darts+=darts;s.score+=score;
  const left=s.target-s.score;
  if(left===0&&lastDouble){
    const used=s.darts;
    s.results.push({target:s.target,success:true,darts:used});
    if(used<=3)s.highCheckout=Math.max(s.highCheckout,s.target);
    return nextRandomCheckout();
  }
  if(left<=0||s.darts>=9){
    s.results.push({target:s.target,success:false,darts:s.darts});
    return nextRandomCheckout();
  }
  if(s.darts%3===0){renderCheckoutTurn();return;}
  renderCheckoutTurn();
}
function nextRandomCheckout(){
  const s=practiceState;s.round++;
  if(s.round>=10)return finishCheckoutPractice();
  s.target=generateCheckoutNumber();s.darts=0;s.score=0;renderCheckoutTurn();
}
function finishCheckoutPractice(){
  const s=practiceState;
  if(s.highCheckout>0)practiceSubmitRecord("checkouts",s.highCheckout,"Best checkout");
  const completed=s.results.filter(r=>r.success).length;
  practiceContent().innerHTML=`<div class="practice-panel"><h3>Round complete!</h3>
    <div class="practice-stat-grid">${practiceStatsCard(completed+"/10","Checkouts completed")}${practiceStatsCard(s.highCheckout||"—","Highest checkout in 3 darts")}</div>
    <h3 style="margin-top:18px">Checkout results</h3>${s.results.map(r=>`<div class="practice-results-row"><span>${r.target}</span><strong>${r.success?"Finished in "+r.darts+" darts":"Missed"}</strong></div>`).join("")}
    <button class="practice-red-button" onclick="renderCheckoutSetup()">PRACTISE AGAIN</button></div>`;
  practiceState=null;
}

// ----- Bullseye: 99 darts, scoring 25 / 50 / 0.
function renderBullseyeSetup(){
  practiceLeaderboard("bullseye","Bullseye"," pts");
  practiceContent().innerHTML=`<button class="practice-red-button" onclick="startBullseyePractice()">PRACTISE</button>
    <div class="practice-panel"><h3>Bullseye challenge</h3><p>Throw 99 darts. Register 25 for Outer Bull, 50 for Bullseye or 0 for Outside.</p></div>`;
}
window.startBullseyePractice=function(){
  practiceState={type:"bullseye",score:0,darts:0,hits25:0,hits50:0,misses:0};
  renderBullseyeTurn();
};
function renderBullseyeTurn(){
  const s=practiceState;
  practiceContent().innerHTML=`<div class="practice-panel"><div class="practice-big-number">${s.score}</div>
    <p class="practice-subtitle">Total points</p><div class="practice-progress">${99-s.darts} darts left</div>
    <div class="practice-hit-miss"><button onclick="recordBullseyeDart(50)">BULLSEYE<br>50</button><button onclick="recordBullseyeDart(25)">OUTER BULL<br>25</button></div>
    <button class="practice-red-button" style="background:#07100b;border-color:#20d968" onclick="recordBullseyeDart(0)">OUTSIDE · 0</button>
    <p class="practice-subtitle">50s: ${s.hits50} · 25s: ${s.hits25} · Misses: ${s.misses}</p></div>`;
}
window.recordBullseyeDart=function(value){
  const s=practiceState;if(!s||s.type!=="bullseye")return;
  s.score+=value;s.darts++;
  if(value===50)s.hits50++;else if(value===25)s.hits25++;else s.misses++;
  if(s.darts>=99){
    practiceSubmitRecord("bullseye",s.score,"Bullseye");
    practiceContent().innerHTML=`<div class="practice-panel"><h3>Practice complete!</h3>
      <div class="practice-stat-grid">${practiceStatsCard(s.score,"Total points")}${practiceStatsCard((s.score/99*3).toFixed(2),"3-dart average")}${practiceStatsCard(s.hits50,"Bullseyes")}${practiceStatsCard(s.hits25,"Outer bulls")}</div>
      <button class="practice-red-button" onclick="renderBullseyeSetup()">PRACTISE AGAIN</button></div>`;
    practiceState=null;return;
  }
  renderBullseyeTurn();
};

// Build dynamic practice screens when the app script loads.
practiceCreatePages();
