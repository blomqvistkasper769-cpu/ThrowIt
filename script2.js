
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
let dartbotSettings = null;
let dartbotThrowNumber = 0;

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

      <defs>
        <radialGradient id="dartboardBackground">
          <stop offset="0%" stop-color="#292929"/>
          <stop offset="100%" stop-color="#090909"/>
        </radialGradient>

        <filter id="dartShadow">
          <feGaussianBlur stdDeviation="2"/>
        </filter>
      </defs>

      <circle cx="150" cy="150" r="147"
        fill="url(#dartboardBackground)"
        stroke="#777" stroke-width="2"/>

      <circle cx="150" cy="150" r="130"
        fill="#111" stroke="#aaa" stroke-width="2"/>
  `;

  numbers.forEach((number, index) => {
    const center = -90 + index * 18;
    const start = center - 9;
    const end = center + 9;

    const isDark = index % 2 === 0;
    const singleColor = isDark ? "#171717" : "#e8dfc9";
    const ringColor = isDark ? "#c52d32" : "#16834b";

    board += `
      <path
        d="${segmentPath(15, 110, start, end)}"
        fill="${singleColor}"
        stroke="#aaa"
        stroke-width="0.8"
      />

      <path
        d="${segmentPath(68, 75, start, end)}"
        fill="${ringColor}"
        stroke="#ccc"
        stroke-width="1"
      />

      <path
        d="${segmentPath(110, 122, start, end)}"
        fill="${ringColor}"
        stroke="#ccc"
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
      <circle cx="150" cy="150" r="15"
        fill="#16834b"
        stroke="#ddd"
        stroke-width="1.5"/>

      <circle cx="150" cy="150" r="6"
        fill="#c52d32"
        stroke="#eee"
        stroke-width="1.5"/>

      <circle cx="150" cy="150" r="68"
        fill="none" stroke="#bbb" stroke-width="1.2"/>

      <circle cx="150" cy="150" r="75"
        fill="none" stroke="#bbb" stroke-width="1.2"/>

      <circle cx="150" cy="150" r="110"
        fill="none" stroke="#bbb" stroke-width="1.2"/>

      <circle cx="150" cy="150" r="122"
        fill="none" stroke="#bbb" stroke-width="1.2"/>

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

      <g id="dartbotArrow"></g>

    </svg>
  `;

  mount.innerHTML = board;

  console.log("🎯 ThrowIt dartboard created:", mountId);
}

window.createThrowItDartboard = createThrowItDartboard;

createThrowItDartboard("dartbotBoardMount");

/* =========================================
   DARTBOT SELECTION
   ========================================= */

window.selectDartbot = function(name) {
  if (!dartbotLevels[name]) return;

  selectedDartbot = name;

  document.querySelectorAll(".dartbot-card").forEach(card => {
    card.classList.toggle(
      "selected",
      card.dataset.bot === name
    );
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
}

window.submitBullupPlayer = function(score) {
  if (!dartbotSettings || dartbotBullupScores[0] !== null) return;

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
   START 501 MATCH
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
   DARTBOT THROW GENERATOR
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

/* =========================================
   SCHEDULE DARTBOT
   ========================================= */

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

/* =========================================
   PLAY DARTBOT TURN
   ========================================= */

function playDartbotTurn() {
  if (dartbotRunning || !dartbotSettings || !isDartbotTurn()) return;

  const entryArea = document.getElementById("matchEntryArea");

  if (!entryArea || entryArea.hidden) return;

  dartbotRunning = true;
  dartbotThrowNumber = 0;

  // Clear the previous turn's darts.
  const arrow = document.getElementById("dartbotArrow");
  if (arrow) arrow.innerHTML = "";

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
   REALISTIC DART GRAPHICS
   ========================================= */

function showDartOnBoard(dart) {
  const arrow = document.getElementById("dartbotArrow");

  if (!arrow) {
    console.warn("Dartboard arrow not found.");
    return;
  }

  const dartColors = [
    "#20d968",
    "#f2c14e",
    "#42a5f5"
  ];

  const color = dartColors[dartbotThrowNumber % 3];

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

    angle = index * 18 - 90 + (Math.random() * 8 - 4);

    if (dart.multiplier === 3) {
      distance = 71;
    } else if (dart.multiplier === 2) {
      distance = 116;
    } else {
      distance = 45 + Math.random() * 55;
    }
  }

  const radians = angle * Math.PI / 180;

  const dx = Math.cos(radians);
  const dy = Math.sin(radians);

  const sideX = -dy;
  const sideY = dx;

  const tipX = 150 + dx * distance;
  const tipY = 150 + dy * distance;

  const backX = tipX + dx * 48;
  const backY = tipY + dy * 48;

  const flightX = tipX + dx * 47;
  const flightY = tipY + dy * 47;

  // Create a separate group for this dart.
  // This keeps earlier darts on the board.
  const dartGroup = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "g"
  );

  dartGroup.innerHTML = `
    <line
      x1="${tipX}" y1="${tipY}"
      x2="${backX}" y2="${backY}"
      stroke="#000"
      stroke-width="9"
      opacity=".35"
      stroke-linecap="round"
    />

    <line
      x1="${tipX}" y1="${tipY}"
      x2="${tipX + dx * 15}" y2="${tipY + dy * 15}"
      stroke="#e5e9ec"
      stroke-width="2"
      stroke-linecap="round"
    />

    <line
      x1="${tipX + dx * 13}" y1="${tipY + dy * 13}"
      x2="${tipX + dx * 31}" y2="${tipY + dy * 31}"
      stroke="#c3cbd0"
      stroke-width="7"
      stroke-linecap="round"
    />

    <line
      x1="${tipX + dx * 14 + sideX * 1.5}"
      y1="${tipY + dy * 14 + sideY * 1.5}"
      x2="${tipX + dx * 29 + sideX * 1.5}"
      y2="${tipY + dy * 29 + sideY * 1.5}"
      stroke="#fff"
      stroke-width="1.3"
      opacity=".8"
    />

    <g stroke="#68747a" stroke-width="1.3">
      <line
        x1="${tipX + dx * 17 + sideX * 3}"
        y1="${tipY + dy * 17 + sideY * 3}"
        x2="${tipX + dx * 17 - sideX * 3}"
        y2="${tipY + dy * 17 - sideY * 3}"
      />
      <line
        x1="${tipX + dx * 22 + sideX * 3}"
        y1="${tipY + dy * 22 + sideY * 3}"
        x2="${tipX + dx * 22 - sideX * 3}"
        y2="${tipY + dy * 22 - sideY * 3}"
      />
      <line
        x1="${tipX + dx * 27 + sideX * 3}"
        y1="${tipY + dy * 27 + sideY * 3}"
        x2="${tipX + dx * 27 - sideX * 3}"
        y2="${tipY + dy * 27 - sideY * 3}"
      />
    </g>

    <line
      x1="${tipX + dx * 31}" y1="${tipY + dy * 31}"
      x2="${flightX}" y2="${flightY}"
      stroke="#e1e6e9"
      stroke-width="3"
      stroke-linecap="round"
    />

    <path
      d="
        M ${flightX} ${flightY}
        L ${flightX + sideX * 10 - dx * 9}
          ${flightY + sideY * 10 - dy * 9}
        L ${flightX + dx * 5}
          ${flightY + dy * 5}
        Z
      "
      fill="${color}"
      stroke="#fff"
      stroke-width=".8"
    />

    <path
      d="
        M ${flightX} ${flightY}
        L ${flightX - sideX * 10 - dx * 9}
          ${flightY - sideY * 10 - dy * 9}
        L ${flightX + dx * 5}
          ${flightY + dy * 5}
        Z
      "
      fill="${color}"
      stroke="#fff"
      stroke-width=".8"
    />

    <line
      x1="${flightX - sideX * 7}"
      y1="${flightY - sideY * 7}"
      x2="${flightX + sideX * 7}"
      y2="${flightY + sideY * 7}"
      stroke="#fff"
      stroke-width="1"
      opacity=".8"
    />

    <circle
      cx="${tipX + dx * 31}"
      cy="${tipY + dy * 31}"
      r="3"
      fill="#aeb7bd"
      stroke="#fff"
      stroke-width=".7"
    />
  `;

  // Append instead of replacing the previous dart.
  arrow.appendChild(dartGroup);

  console.log("🎯 Dart displayed:", dart.label);
}

/* =========================================
   ENTER TO SUBMIT SCORE
   ========================================= */

document.addEventListener("keydown", function(event) {
  if (event.key !== "Enter") return;

  const entryArea = document.getElementById("matchEntryArea");

  if (!entryArea || entryArea.hidden) return;

  const target = event.target;

  // Do not interfere with textareas or buttons.
  if (
    target.tagName === "TEXTAREA" ||
    target.tagName === "BUTTON"
  ) {
    return;
  }

  // Only handle Enter when the user is entering a score.
  if (!entryArea.contains(target)) return;

  event.preventDefault();

  // If the score input belongs to a form, submit that form.
  const form = target.closest("form");

  if (form) {
    if (typeof form.requestSubmit === "function") {
      form.requestSubmit();
    } else {
      form.dispatchEvent(new Event("submit", {
        bubbles: true,
        cancelable: true
      }));
    }

    return;
  }

  // Otherwise find the existing score-submit button.
  const buttons = Array.from(entryArea.querySelectorAll("button"));

  const submitButton = buttons.find(button => {
    const label = (
      button.innerText ||
      button.textContent ||
      button.getAttribute("aria-label") ||
      ""
    ).toLowerCase();

    return /submit|enter|score|throw|confirm|add dart/.test(label);
  });

  if (submitButton && !submitButton.disabled) {
    submitButton.click();
  }
});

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

console.log("🎯 ThrowIt Dartbot and improved dartboard ready.");
