// =====================================
// THROWIT - SCRIPT 2
// =====================================

console.log("THROWIT SCRIPT 2 LOADED");

// =====================================
// DARTBOT
// =====================================

function initDartBot() {
  const dartbotPage = document.getElementById("match-dartbot");

  if (!dartbotPage) {
    console.error("DartBot page not found!");
    return;
  }

  console.log("DartBot page found!");
}

initDartBot();
