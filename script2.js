
/* =========================================
   THROWIT - DARTBOT
   ========================================= */

console.log("THROWIT DARTBOT LOADED");

const dartbotLevels = {
  James: 10,
  Oliver: 20,
  Harry: 30,
  George: 40,
  Charlie: 50,
  Jack: 60,
  Thomas: 70,
  William: 80,
  Henry: 90,
  Edward: 100
};

let selectedDartbot = null;
let dartbotRunning = false;
let dartbotTimer = null;
let dartbotBullupRound = 1;
let dartbotBullupOrder = [0, 1];
let dartbotBullupScores = [null, null];
let dartbotBullupResults = [null, null];
let dartbotSettings = null;
let dartbotThrowNumber = 0;
let dartbotLastMatchInfo = "";

/* =========================================
   BOT SELECTION
   ========================================= */

window.selectDartbot = function(name) {
  if (!dartbotLevels[name]) return;

  selectedDartbot = name;

  document.querySelectorAll(".dartbot-card").forEach(card => {
    card.classList.toggle("selected", card.dataset.bot === name);
  });
};

/* =========================================
   START BULL UP
   ========================================= */

window.startDartbotBullup = function() {
  if (!selectedDartbot) {
    alert("Please choose a Dartbot first.");
    return;
  }

  dartbotSettings = {
    bot: selectedDartbot,
    legs: document.getElementById("botBestOfLegs").value,
    sets: document.getElementById("botBestOfSets").value,
    gameIn: document.getElementById("botGameIn").value,
    gameOut: document.getElementById("botGameOut").value
  };

  dartbotBullupRound = 1;
  dartbotBullupOrder = [0, 1];
  dartbotBullupScores = [null, null];
  dartbotBullupResults = [null, null];

  document.getElementById("dartbotSetup").hidden = true;
  document.getElementById("dartbotBullup").hidden = false;

  updateBullupDisplay();
  runBullupBotIfNeeded();
};

function updateBullupDisplay() {
  const first = dartbotBullupOrder[0];
  const second = dartbotBullupOrder[1];

  document.getElementById("bullupRound").textContent =
    "Bull Up · Round " + dartbotBullupRound;

  document.getElementById("bullupScores").textContent =
    "Player 1: " +
    (dartbotBullupScores[0] === null ? "—" : dartbotBullupScores[0]) +
    " · " +
    dartbotSettings.bot +
    ": " +
    (dartbotBullupScores[1] === null ? "—" : dartbotBullupScores[1]);

  const firstName = first === 0 ? "Player 1" : dartbotSettings.bot;
  const secondName = second === 0 ? "Player 1" : dartbotSettings.bot;

  if (dartbotBullupScores[first] === null) {
    document.getElementById("bullupInstruction").textContent =
      firstName + " throws first.";
  } else if (dartbotBullupScores[second] === null) {
    document.getElementById("bullupInstruction").textContent =
      secondName + " throws next.";
  }

  const playerButtons = document.getElementById("bullupPlayerButtons");
  playerButtons.hidden =
    dartbotBullupScores[0] !== null ||
    dartbotBullupOrder[0] !== 0 &&
    dartbotBullupOrder[1] !== 0;

  if (dartbotBullupScores[0] !== null) {
    playerButtons.hidden = true;
  }
}

window.submitBullupPlayer = function(score) {
  if (dartbotBullupScores[0] !== null) return;

  dartbotBullupScores[0] = score;
  document.getElementById("bullupPlayerButtons").hidden = true;

  updateBullupDisplay();

  if (dartbotBullupOrder[0] === 0) {
    setTimeout(runBullupBotIfNeeded, 500);
  } else {
    setTimeout(runBullupBotIfNeeded, 500);
  }
};

function runBullupBotIfNeeded() {
  if (!dartbotSettings) return;

  const botPosition = dartbotBullupOrder.indexOf(1);

  if (botPosition === -1 || dartbotBullupScores[1] !== null) {
    finishBullupRoundIfReady();
    return;
  }

  const playerPosition = dartbotBullupOrder.indexOf(0);

  if (
    playerPosition < botPosition &&
    dartbotBullupScores[0] === null
  ) {
    document.getElementById("bullupPlayerButtons").hidden = false;
    updateBullupDisplay();
    return;
  }

  if (dartbotBullupScores[1] !== null) return;

  document.getElementById("bullupInstruction").textContent =
    dartbotSettings.bot + " is throwing...";

  setTimeout(() => {
    const score = Math.random() < 0.12 ? 50 :
      Math.random() < 0.58 ? 25 : 0;

    dartbotBullupScores[1] = score;
    document.getElementById("bullupMessage").textContent =
      dartbotSettings.bot + scoredText(score) + ".";

    updateBullupDisplay();
    finishBullupRoundIfReady();
  }, 900);
}

function scoredText(score) {
  if (score === 50) return " hit the bullseye (50)";
  if (score === 25) return " hit the outer bull (25)";
  return " missed (0)";
}

function finishBullupRoundIfReady() {
  if (
    dartbotBullupScores[0] === null ||
    dartbotBullupScores[1] === null
  ) {
    if (dartbotBullupScores[0] === null) {
      document.getElementById("bullupPlayerButtons").hidden = false;
    }
    return;
  }

  const playerScore = dartbotBullupScores[0];
  const botScore = dartbotBullupScores[1];

  if (playerScore > botScore) {
    startDartbotMatch(0);
    return;
  }

  if (botScore > playerScore) {
    startDartbotMatch(1);
    return;
  }

  dartbotBullupRound++;
  dartbotBullupOrder.reverse();
  dartbotBullupScores = [null, null];

  document.getElementById("bullupMessage").textContent =
    "It's a tie! The throwing order changes.";

  updateBullupDisplay();
  runBullupBotIfNeeded();
}

/* =========================================
   START THE 501 MATCH
   ========================================= */

function startDartbotMatch(winnerIndex) {
  document.getElementById("bullupMessage").textContent =
    winnerIndex === 0
      ? "Player 1 wins Bull Up!"
      : dartbotSettings.bot + " wins Bull Up!";

  document.getElementById("player1Name").value = "Player 1";
  document.getElementById("player2Name").value = dartbotSettings.bot;

  document.getElementById("bestOfLegs").value = dartbotSettings.legs;
  document.getElementById("bestOfSets").value = dartbotSettings.sets;
  document.getElementById("gameIn").value = dartbotSettings.gameIn;
  document.getElementById("gameOut").value = dartbotSettings.gameOut;

  setTimeout(() => {
    if (typeof window.start501Match !== "function") {
      alert("The match system could not be started.");
      return;
    }

    window.start501Match();

    try {
      if (typeof matchState !== "undefined") {
        matchState.currentPlayer = winnerIndex;
      }
    } catch (error) {
      console.warn("Could not set the Bull Up winner as starter.", error);
    }

    if (typeof window.updateMatchDisplay === "function") {
      window.updateMatchDisplay();
    }

    document.getElementById("dartbotBoardBox").hidden = false;
    document.getElementById("dartbotStatus").textContent =
      dartbotSettings.bot + " is ready.";

    document.getElementById("matchEntryArea").hidden = false;

    if (winnerIndex === 1) {
      scheduleDartbotTurn(900);
    }
  }, 1000);
}

/* =========================================
   DARTBOT THROW LOGIC
   ========================================= */

function randomDartForLevel(level) {
  const accuracy = level / 100;
  const roll = Math.random();

  let number;
  let multiplier = 1;

  if (roll < accuracy * 0.42) {
    number = 20;
    multiplier = 3;
  } else if (roll < accuracy * 0.58) {
    number = 19;
    multiplier = 3;
  } else if (roll < accuracy * 0.72) {
    number = 18;
    multiplier = 3;
  } else if (roll < accuracy * 0.82) {
    number = 20;
    multiplier = 1;
  } else if (roll < accuracy * 0.91) {
    number = 19;
    multiplier = 1;
  } else {
    number = Math.floor(Math.random() * 20) + 1;
    multiplier = 1;
  }

  if (Math.random() > accuracy + 0.12) {
    number = Math.floor(Math.random() * 20) + 1;
    multiplier = 1;
  }

  if (number === 20 && multiplier === 3 && Math.random() < 0.08) {
    return { number: 0, multiplier: 1, label: "MISS", score: 0 };
  }

  return {
    number,
    multiplier,
    label: multiplier === 3 ? "T" + number :
      multiplier === 2 ? "D" + number : "S" + number,
    score: number * multiplier
  };
}

function scheduleDartbotTurn(delay = 1000) {
  if (dartbotTimer) clearTimeout(dartbotTimer);

  dartbotTimer = setTimeout(() => {
    dartbotTimer = null;
    playDartbotTurn();
  }, delay);
}

function isDartbotTurn() {
  try {
    return (
      typeof matchState !== "undefined" &&
      matchState &&
      matchState.currentPlayer === 1 &&
      !matchState.finished
    );
  } catch (error) {
    return false;
  }
}

function playDartbotTurn() {
  if (dartbotRunning || !dartbotSettings || !isDartbotTurn()) return;

  const entryArea = document.getElementById("matchEntryArea");
  if (!entryArea || entryArea.hidden) return;

  dartbotRunning = true;
   console.log("🎯 DARTBOT: Starting turn!");
console.log("Bot:", dartbotSettings.bot);
console.log("Level:", dartbotLevels[dartbotSettings.bot]);
  dartbotThrowNumber = 0;

  document.getElementById("dartbotStatus").textContent =
    dartbotSettings.bot + " is throwing...";

  document.getElementById("dartbotLastThrow").textContent =
    "Getting ready...";

  if (typeof window.setMatchEntryMode === "function") {
    window.setMatchEntryMode("darts");
  }

  const gameIn = document.getElementById("gameIn").value;
  const firstDart = randomDartForLevel(dartbotLevels[dartbotSettings.bot]);

  if (gameIn === "double") {
    firstDart.number = Math.floor(Math.random() * 20) + 1;
    firstDart.multiplier = 2;
    firstDart.label = "D" + firstDart.number;
    firstDart.score = firstDart.number * 2;
  }

  const darts = [firstDart];

  while (darts.length < 3) {
    darts.push(randomDartForLevel(dartbotLevels[dartbotSettings.bot]));
  }

  function throwOneDart() {
    if (!isDartbotTurn()) {
      dartbotRunning = false;
      return;
    }

    if (dartbotThrowNumber >= 3) {
      dartbotRunning = false;
      document.getElementById("dartbotStatus").textContent =
        "Turn complete.";
      return;
    }

    const dart = darts[dartbotThrowNumber];
console.log(
  "🎯 DARTBOT THROW",
  dartbotThrowNumber + 1,
  dart.label,
  "Score:",
  dart.score
);
    if (typeof window.setMatchMultiplier === "function") {
      window.setMatchMultiplier(dart.multiplier);
    }

    showDartOnBoard(dart);

    document.getElementById("dartbotLastThrow").textContent =
      "Dart " + (dartbotThrowNumber + 1) + ": " + dart.label +
      " (" + dart.score + ")";

    dartbotThrowNumber++;

    if (typeof window.addMatchDart === "function") {
      window.addMatchDart(dart.number);
    } else {
      dartbotRunning = false;
      console.error("addMatchDart was not found.");
      return;
    }

    if (dartbotThrowNumber < 3 && isDartbotTurn()) {
      setTimeout(throwOneDart, 850);
    } else {
      setTimeout(() => {
        dartbotRunning = false;
        document.getElementById("dartbotStatus").textContent =
          "Turn complete.";
      }, 500);
    }
  }

  setTimeout(throwOneDart, 700);
}

/* =========================================
   DARTBOARD ARROW
   ========================================= */

function showDartOnBoard(dart) {
  const arrow = document.getElementById("dartbotArrow");
  if (!arrow) return;

  let angle = Math.random() * 360;
  let distance = 55 + Math.random() * 65;

  if (dart.number === 25) {
    distance = 10;
  } else if (dart.number === 0) {
    distance = 130;
  } else {
    const boardNumbers = [
      20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
      3, 19, 7, 16, 8, 11, 14, 9, 12, 5
    ];

    const index = boardNumbers.indexOf(dart.number);
    angle = index * 18 - 90 + (Math.random() * 10 - 5);

    if (dart.multiplier === 3) {
      distance = 55 + Math.random() * 7;
    } else if (dart.multiplier === 2) {
      distance = 110 + Math.random() * 7;
    } else {
      distance = 75 + Math.random() * 25;
    }
  }

  const radians = angle * Math.PI / 180;
  const x = 150 + Math.cos(radians) * distance;
  const y = 150 + Math.sin(radians) * distance;

  const startX = x - Math.cos(radians) * 55;
  const startY = y - Math.sin(radians) * 55;

  arrow.innerHTML =
    '<line x1="' + startX + '" y1="' + startY +
    '" x2="' + x + '" y2="' + y +
    '" stroke="#20d968" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M ' + x + ' ' + y +
    ' l -10 -15 l 20 0 Z" fill="#20d968"/>' +
    '<circle cx="' + x + '" cy="' + y +
    '" r="5" fill="#ffffff"/>';
}

/* =========================================
   WATCH FOR PLAYER TURNS
   ========================================= */

function watchMatchForDartbot() {
  setInterval(() => {
    if (!dartbotSettings) return;
    if (dartbotRunning || dartbotTimer) return;
    if (!isDartbotTurn()) return;

    const entryArea = document.getElementById("matchEntryArea");

    if (!entryArea || entryArea.hidden) return;

    scheduleDartbotTurn(700);
  }, 500);
}

watchMatchForDartbot();

watchMatchForDartbot();

/* =========================================
   NAVIGATION HELPERS
   ========================================= */

window.backFromMatchGame = function() {
  if (dartbotSettings) {
    stopDartbot();
    document.getElementById("dartbotSetup").hidden = false;
    document.getElementById("dartbotBullup").hidden = true;
    window.showPage("match-dartbot");
  } else {
    window.showPage("match-friend");
  }
};

window.newMatchFromFinish = function() {
  if (dartbotSettings) {
    stopDartbot();
    document.getElementById("dartbotSetup").hidden = false;
    document.getElementById("dartbotBullup").hidden = true;
    window.showPage("match-dartbot");
  } else if (typeof window.start501Match === "function") {
    window.start501Match();
  }
};

function stopDartbot() {
  dartbotRunning = false;

  if (dartbotTimer) {
    clearTimeout(dartbotTimer);
    dartbotTimer = null;
  }
}
