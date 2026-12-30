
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
   SHARED THROWIT DARTBOARD
   ========================================= */

function createThrowItDartboard(mountId) {
  const mount = document.getElementById(mountId);

  if (!mount) {
    console.error("Dartboard mount not found:", mountId);
    return;
  }

  const numbers = [
    20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
    3, 19, 7, 16, 8, 11, 14, 9, 12, 5
  ];

  const cx = 150;
  const cy = 150;

  function point(radius, angle) {
    const radians = angle * Math.PI / 180;

    return {
      x: cx + radius * Math.cos(radians),
      y: cy + radius * Math.sin(radians)
    };
  }

  function segmentPath(inner, outer, start, end) {
    const a = point(outer, start);
    const b = point(outer, end);
    const c = point(inner, end);
    const d = point(inner, start);

    return `
      M ${a.x} ${a.y}
      A ${outer} ${outer} 0 0 1 ${b.x} ${b.y}
      L ${c.x} ${c.y}
      A ${inner} ${inner} 0 0 0 ${d.x} ${d.y}
      Z
    `;
  }

  let board = `
    <svg viewBox="0 0 300 300"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Unbranded competition dartboard">

      <!-- Outer board and number ring -->
      <circle cx="150" cy="150" r="147"
        fill="#090909" stroke="#777" stroke-width="2"/>

      <circle cx="150" cy="150" r="130"
        fill="#111" stroke="#aaa" stroke-width="2"/>

      <!-- Number sectors -->
  `;

  numbers.forEach((number, index) => {
    const center = -90 + index * 18;
    const start = center - 9;
    const end = center + 9;

    const isDark = index % 2 === 0;

    const singleColor = isDark ? "#171717" : "#e8dfc9";
    const ringColor = isDark ? "#c52d32" : "#16834b";

    board += `
      <!-- Outer single -->
      <path
        d="${segmentPath(15, 110, start, end)}"
        fill="${singleColor}"
        stroke="#aaa"
        stroke-width="0.8"
      />

      <!-- Triple -->
      <path
        d="${segmentPath(80, 88, start, end)}"
        fill="${ringColor}"
        stroke="#c7c7c7"
        stroke-width="1"
      />

      <!-- Double -->
      <path
        d="${segmentPath(110, 122, start, end)}"
        fill="${ringColor}"
        stroke="#c7c7c7"
        stroke-width="1"
      />
    `;

    const label = point(139, center);

    board += `
      <text
        x="${label.x}"
        y="${label.y}"
        fill="#fff"
        font-size="12"
        font-weight="bold"
        text-anchor="middle"
        dominant-baseline="middle"
      >${number}</text>
    `;
  });

  board += `
      <!-- Inner bull -->
      <circle cx="150" cy="150" r="15"
        fill="#16834b"
        stroke="#ddd"
        stroke-width="1.5"/>

      <!-- Bullseye -->
      <circle cx="150" cy="150" r="6"
        fill="#c52d32"
        stroke="#eee"
        stroke-width="1.5"/>

      <!-- Wire rings -->
      <circle cx="150" cy="150" r="80"
        fill="none" stroke="#bbb" stroke-width="1.3"/>

      <circle cx="150" cy="150" r="88"
        fill="none" stroke="#bbb" stroke-width="1.3"/>

      <circle cx="150" cy="150" r="110"
        fill="none" stroke="#bbb" stroke-width="1.3"/>

      <circle cx="150" cy="150" r="122"
        fill="none" stroke="#bbb" stroke-width="1.3"/>

      <!-- Radial wires between all sectors -->
      <g stroke="#aaa" stroke-width="1.1">
  `;

  for (let i = 0; i < 20; i++) {
    const angle = -99 + i * 18;
    const inner = point(15, angle);
    const outer = point(122, angle);

    board += `
      <line
        x1="${inner.x}" y1="${inner.y}"
        x2="${outer.x}" y2="${outer.y}"
      />
    `;
  }

  board += `
      </g>

      <!-- Dartbot dart marker -->
      <g id="dartbotArrow">
        <line
          x1="150" y1="150"
          x2="150" y2="65"
          stroke="#20d968"
          stroke-width="5"
          stroke-linecap="round"
        />
        <path
          d="M150 48 L140 68 L160 68 Z"
          fill="#20d968"
        />
        <circle cx="150" cy="150" r="5" fill="#fff"/>
      </g>

    </svg>
  `;

  mount.innerHTML = board;

  console.log("🎯 ThrowIt dartboard created:", mountId);
}

/* Make the shared board creator available to future features */
window.createThrowItDartboard = createThrowItDartboard;

/* Create the Dartbot match board */
createThrowItDartboard("dartbotBoardMount");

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

  document.getElementById("bullupMessage").textContent = "";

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

  playerButtons.hidden = dartbotBullupScores[0] !== null;

  if (
    dartbotBullupOrder[0] === 1 &&
    dartbotBullupScores[1] === null
  ) {
    playerButtons.hidden = true;
  }
}

window.submitBullupPlayer = function(score) {
  if (dartbotBullupScores[0] !== null) return;

  dartbotBullupScores[0] = score;

  document.getElementById("bullupPlayerButtons").hidden = true;

  updateBullupDisplay();

  setTimeout(runBullupBotIfNeeded, 500);
};

function runBullupBotIfNeeded() {
  if (!dartbotSettings) return;

  const botPosition = dartbotBullupOrder.indexOf(1);
  const playerPosition = dartbotBullupOrder.indexOf(0);

  if (dartbotBullupScores[1] !== null) {
    finishBullupRoundIfReady();
    return;
  }

  if (
    playerPosition < botPosition &&
    dartbotBullupScores[0] === null
  ) {
    document.getElementById("bullupPlayerButtons").hidden = false;
    updateBullupDisplay();
    return;
  }

  document.getElementById("bullupInstruction").textContent =
    dartbotSettings.bot + " is throwing...";

  document.getElementById("bullupPlayerButtons").hidden = true;

  setTimeout(() => {
    const roll = Math.random();

    const score =
      roll < 0.12 ? 50 :
      roll < 0.58 ? 25 : 0;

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
    return {
      number: 0,
      multiplier: 1,
      label: "MISS",
      score: 0
    };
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
  dartbotThrowNumber = 0;

  console.log("🎯 DARTBOT: Starting turn!");
  console.log("Bot:", dartbotSettings.bot);
  console.log("Level:", dartbotLevels[dartbotSettings.bot]);

  document.getElementById("dartbotStatus").textContent =
    dartbotSettings.bot + " is throwing...";

  document.getElementById("dartbotLastThrow").textContent =
    "Getting ready...";

  if (typeof window.setMatchEntryMode === "function") {
    window.setMatchEntryMode("darts");
  }

  const gameIn = document.getElementById("gameIn").value;

  const firstDart = randomDartForLevel(
    dartbotLevels[dartbotSettings.bot]
  );

  if (gameIn === "double") {
    firstDart.number = Math.floor(Math.random() * 20) + 1;
    firstDart.multiplier = 2;
    firstDart.label = "D" + firstDart.number;
    firstDart.score = firstDart.number * 2;
  }

  const darts = [firstDart];

  while (darts.length < 3) {
    darts.push(
      randomDartForLevel(dartbotLevels[dartbotSettings.bot])
    );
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
      "Dart " + (dartbotThrowNumber + 1) + ": " +
      dart.label + " (" + dart.score + ")";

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
   SHOW DART ON THE SHARED BOARD
   ========================================= */

function showDartOnBoard(dart) {
  const arrow = document.getElementById("dartbotArrow");

  if (!arrow) {
    console.warn("Dartboard arrow not found.");
    return;
  }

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
      distance = 84;
    } else if (dart.multiplier === 2) {
      distance = 116;
    } else {
      distance = 65 + Math.random() * 35;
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
   WATCH FOR DARTBOT TURNS
   ========================================= */

function watchMatchForDartbot() {
  setInterval(() => {
    if (!dartbotSettings) return;
    if (dartbotRunning || dartbotTimer) return;
    if (!isDartbotTurn()) return;

    const entryArea = document.getElementById("matchEntryArea");

    if (!entryArea || entryArea.hidden) return;

    console.log("🎯 Dartbot turn detected.");

    scheduleDartbotTurn(700);
  }, 500);
}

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

console.log("🎯 ThrowIt Dartbot and shared dartboard ready.");
