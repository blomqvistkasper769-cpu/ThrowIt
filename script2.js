
/* =========================================
   THROWIT - SMART DARTBOT
   ========================================= */

console.log("THROWIT SMART DARTBOT LOADED");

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
   DARTBOARD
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
      aria-label="Competition dartboard">

      <defs>
        <radialGradient id="dartboardBackground">
          <stop offset="0%" stop-color="#292929"/>
          <stop offset="100%" stop-color="#090909"/>
        </radialGradient>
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
   BULL UP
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

  document.getElementById("bullupPlayerButtons").hidden =
    dartbotBullupScores[0] !== null;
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
      console.warn("Could not set Bull Up winner as starter.", error);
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
   DART TARGETS AND CHECKOUT ROUTES
   ========================================= */

const dartboardNumbers = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
  3, 19, 7, 16, 8, 11, 14, 9, 12, 5
];

function createTarget(number, multiplier) {
  return {
    number,
    multiplier,
    score: number * multiplier,
    label:
      multiplier === 3 ? "T" + number :
      multiplier === 2 ? "D" + number :
      "S" + number
  };
}

function getBotTargets() {
  const targets = [];

  // High scoring targets first.
  for (const number of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10]) {
    targets.push(createTarget(number, 3));
  }

  // Remaining treble targets.
  for (let number = 9; number >= 1; number--) {
    targets.push(createTarget(number, 3));
  }

  // Singles.
  for (const number of dartboardNumbers) {
    targets.push(createTarget(number, 1));
  }

  // Preferred doubles first.
  for (const number of [20, 16, 18, 12, 10, 8, 4, 2, 1]) {
    targets.push(createTarget(number, 2));
  }

  // All other doubles.
  for (let number = 1; number <= 20; number++) {
    if (![20, 16, 18, 12, 10, 8, 4, 2, 1].includes(number)) {
      targets.push(createTarget(number, 2));
    }
  }

  // Bullseye and outer bull.
  targets.push({
    number: 25,
    multiplier: 2,
    score: 50,
    label: "BULL"
  });

  targets.push({
    number: 25,
    multiplier: 1,
    score: 25,
    label: "25"
  });

  return targets;
}

const botTargets = getBotTargets();

function isValidFinishingTarget(target, gameOut) {
  if (gameOut !== "double") {
    return true;
  }

  return target.multiplier === 2;
}

/*
  Finds a checkout route.

  Examples:
  40  = D20
  32  = D16
  100 = T20, D20
  121 = T20, 11, D20
  170 = T20, T20, Bull
*/

function findCheckoutRoute(score, dartsLeft, gameOut) {
  if (score <= 0 || dartsLeft <= 0) return null;

  const memo = new Map();

  function search(remaining, darts) {
    if (remaining <= 0 || darts <= 0) return null;

    const key = remaining + "-" + darts;

    if (memo.has(key)) {
      return memo.get(key);
    }

    if (darts === 1) {
      const finish = botTargets.find(target =>
        target.score === remaining &&
        isValidFinishingTarget(target, gameOut)
      );

      const result = finish ? [finish] : null;

      memo.set(key, result);
      return result;
    }

    for (const target of botTargets) {
      if (target.score >= remaining) continue;

      const nextRemaining = remaining - target.score;

      // Leaving 1 is never a valid checkout.
      if (nextRemaining === 1) continue;

      const rest = search(nextRemaining, darts - 1);

      if (rest) {
        const result = [target, ...rest];
        memo.set(key, result);
        return result;
      }
    }

    memo.set(key, null);
    return null;
  }

  return search(score, dartsLeft);
}

/*
  Selects the next target.

  First priority:
  Complete a checkout route.

  Second priority:
  Set up a checkout for the remaining darts.

  Normal scoring:
  Aim for treble 20.
*/

function chooseBotTarget(remaining, dartsLeft, gameOut, needsDoubleIn) {
  if (needsDoubleIn) {
    return createTarget(20, 2);
  }

  const checkout = findCheckoutRoute(
    remaining,
    dartsLeft,
    gameOut
  );

  if (checkout && checkout.length) {
    return checkout[0];
  }

  if (remaining > 170) {
    return createTarget(20, 3);
  }

  // Try to leave a checkout for the next darts.
  if (dartsLeft > 1) {
    for (const target of botTargets) {
      if (target.score >= remaining) continue;

      const nextRemaining = remaining - target.score;

      if (nextRemaining === 1) continue;

      const nextRoute = findCheckoutRoute(
        nextRemaining,
        dartsLeft - 1,
        gameOut
      );

      if (nextRoute) {
        return target;
      }
    }
  }

  // If no route is available, keep scoring safely.
  for (const target of botTargets) {
    if (target.score <= remaining - 2) {
      if (target.multiplier === 3) {
        return target;
      }
    }
  }

  return createTarget(20, 1);
}

/* =========================================
   DARTBOT ACCURACY
   ========================================= */

function getAdjacentNumber(number) {
  const index = dartboardNumbers.indexOf(number);

  if (index === -1) return number;

  const direction = Math.random() < 0.5 ? -1 : 1;

  const nextIndex =
    (index + direction + dartboardNumbers.length) %
    dartboardNumbers.length;

  return dartboardNumbers[nextIndex];
}

function makeDart(number, multiplier) {
  if (number === 0) {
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
    label:
      number === 25 && multiplier === 2 ? "BULL" :
      number === 25 ? "25" :
      multiplier === 3 ? "T" + number :
      multiplier === 2 ? "D" + number :
      "S" + number,
    score: number * multiplier
  };
}

/*
  The bot aims at a specific target.
  Its level determines how often it hits that target.
*/

function throwAtTarget(target, level) {
  const accuracy = level / 100;
  const roll = Math.random();

  // Bullseye target.
  if (target.number === 25 && target.multiplier === 2) {
    const bullChance = 0.12 + accuracy * 0.58;

    if (roll < bullChance) {
      return makeDart(25, 2);
    }

    if (roll < bullChance + 0.48) {
      return makeDart(25, 1);
    }

    return makeDart(0, 1);
  }

  // Outer bull target.
  if (target.number === 25) {
    const outerChance = 0.35 + accuracy * 0.45;

    if (roll < outerChance) {
      return makeDart(25, 1);
    }

    if (roll < outerChance + 0.18) {
      return makeDart(25, 2);
    }

    return makeDart(0, 1);
  }

  // Triple targets.
  if (target.multiplier === 3) {
    const tripleChance = 0.16 + accuracy * 0.68;

    if (roll < tripleChance) {
      return makeDart(target.number, 3);
    }

    if (roll < tripleChance + 0.48) {
      return makeDart(target.number, 1);
    }

    if (roll < tripleChance + 0.73) {
      return makeDart(getAdjacentNumber(target.number), 1);
    }

    return makeDart(
      dartboardNumbers[Math.floor(Math.random() * 20)],
      1
    );
  }

  // Double targets.
  if (target.multiplier === 2) {
    const doubleChance = 0.18 + accuracy * 0.70;

    if (roll < doubleChance) {
      return makeDart(target.number, 2);
    }

    if (roll < doubleChance + 0.52) {
      return makeDart(target.number, 1);
    }

    if (roll < doubleChance + 0.76) {
      return makeDart(getAdjacentNumber(target.number), 1);
    }

    return makeDart(0, 1);
  }

  // Single targets.
  const singleChance = 0.55 + accuracy * 0.40;

  if (roll < singleChance) {
    return makeDart(target.number, 1);
  }

  if (roll < singleChance + 0.25) {
    return makeDart(getAdjacentNumber(target.number), 1);
  }

  return makeDart(0, 1);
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
   PLAY SMART DARTBOT TURN
   ========================================= */

function playDartbotTurn() {
  if (dartbotRunning || !dartbotSettings || !isDartbotTurn()) return;

  const entryArea = document.getElementById("matchEntryArea");

  if (!entryArea || entryArea.hidden) return;

  dartbotRunning = true;
  dartbotThrowNumber = 0;

  const arrow = document.getElementById("dartbotArrow");

  if (arrow) {
    arrow.innerHTML = "";
  }

  const botLevel = dartbotLevels[dartbotSettings.bot];

  console.log("🎯 SMART DARTBOT STARTING");
  console.log("Bot:", dartbotSettings.bot);
  console.log("Level:", botLevel);

  document.getElementById("dartbotStatus").textContent =
    dartbotSettings.bot + " is thinking...";

  document.getElementById("dartbotLastThrow").textContent =
    "Planning throw...";

  if (typeof window.setMatchEntryMode === "function") {
    window.setMatchEntryMode("darts");
  }

  let plannedRemaining = 501;
  let botHasStarted = true;

  try {
    if (
      typeof matchState !== "undefined" &&
      matchState.players &&
      matchState.players[1]
    ) {
      plannedRemaining = matchState.players[1].remaining;

      botHasStarted = !!matchState.players[1].hasStarted;
    }
  } catch (error) {
    console.warn("Could not read bot score:", error);
  }

  const gameIn = document.getElementById("gameIn").value;
  const gameOut = document.getElementById("gameOut").value;

  if (gameIn !== "double") {
    botHasStarted = true;
  }

  let dartsThrown = 0;

  function throwOneDart() {
    if (!isDartbotTurn()) {
      dartbotRunning = false;
      return;
    }

    if (dartsThrown >= 3) {
      dartbotRunning = false;
      return;
    }

    const dartsLeft = 3 - dartsThrown;

    const needsDoubleIn =
      gameIn === "double" && !botHasStarted;

    const target = chooseBotTarget(
      plannedRemaining,
      dartsLeft,
      gameOut,
      needsDoubleIn
    );

    const dart = throwAtTarget(target, botLevel);

    console.log(
      "🎯 BOT TARGET:",
      target.label,
      "ACTUAL THROW:",
      dart.label,
      "SCORE:",
      dart.score,
      "REMAINING BEFORE:",
      plannedRemaining
    );

    if (typeof window.setMatchMultiplier === "function") {
      window.setMatchMultiplier(dart.multiplier);
    }

    showDartOnBoard(dart);

    document.getElementById("dartbotLastThrow").textContent =
      "Dart " + (dartsThrown + 1) + ": " +
      dart.label + " (" + dart.score + ")";

    dartsThrown++;
    dartbotThrowNumber = dartsThrown;

    if (typeof window.addMatchDart !== "function") {
      dartbotRunning = false;
      console.error("addMatchDart was not found.");
      return;
    }

    window.addMatchDart(dart.number);

    // Double-in: the bot must hit a double before scoring starts.
    if (!botHasStarted) {
      if (dart.multiplier === 2) {
        botHasStarted = true;
        plannedRemaining -= dart.score;
      }
    } else {
      plannedRemaining -= dart.score;
    }

    // Stop planning if the match engine has already ended the turn.
    if (!isDartbotTurn()) {
      dartbotRunning = false;
      return;
    }

    if (dartsThrown < 3) {
      setTimeout(throwOneDart, 850);
    } else {
      setTimeout(() => {
        dartbotRunning = false;

        document.getElementById("dartbotStatus").textContent =
          "Turn complete.";

        console.log(
          "🎯 DARTBOT TURN COMPLETE. Planned remaining:",
          plannedRemaining
        );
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
    distance = dart.multiplier === 2 ? 7 : 12;
  } else if (dart.number === 0) {
    distance = 130;
  } else {
    const index = dartboardNumbers.indexOf(dart.number);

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

  if (
    target.tagName === "TEXTAREA" ||
    target.tagName === "BUTTON"
  ) {
    return;
  }

  if (!entryArea.contains(target)) return;

  event.preventDefault();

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

console.log("🎯 ThrowIt smart Dartbot ready.");
