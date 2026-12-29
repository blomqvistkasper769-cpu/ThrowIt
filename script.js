
let throwClips = {};

try {
  throwClips = JSON.parse(localStorage.getItem("throwClips")) || {};
} catch {
  throwClips = {};
}

let throwStart = null;
let throwEnd = null;
let currentClipUrl = null;

// -------------------------
// PAGE NAVIGATION
// -------------------------

window.showPage = function(page) {
  ["home", "record", "professional", "saves", "exercises"]
    .forEach(id => {
      const section = document.getElementById(id);
      if (section) section.hidden = id !== page;
    });
}

// -------------------------
// VIDEO PREVIEW
// -------------------------

function previewVideo(inputId, previewId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);

  if (!input || !preview) return;

  input.addEventListener("change", function () {
    if (!input.files || !input.files[0]) return;

    preview.src = URL.createObjectURL(input.files[0]);
    preview.hidden = false;
  });
}

previewVideo("sideVideo", "sidePreview");
previewVideo("frontVideo", "frontPreview");

// -------------------------
// START ANALYSIS
// -------------------------

function startAnalysis(type) {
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
}

// -------------------------
// WAIT FOR VIDEO FRAME
// -------------------------

function seekToFrame(video, time) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      reject(new Error("Could not read a video frame."));
    }, 7000);

    function onSeeked() {
      clearTimeout(timeout);
      video.removeEventListener("seeked", onSeeked);
      resolve();
    }

    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = time;
  });
}

// -------------------------
// DETECT THROW MOVEMENTS
// -------------------------


async function detectThrows() {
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

  message.textContent = "Preparing analysis...";
  list.innerHTML = "";

  const video = document.createElement("video");
  const url = URL.createObjectURL(file);

  video.src = url;
  video.muted = true;
  video.preload = "auto";

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error("Video could not load."));
      video.load();
    });

    const duration = video.duration;

    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("Invalid video duration.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

    if (!ctx) throw new Error("Canvas unavailable.");

    const count = Math.min(40, Math.max(10, Math.floor(duration * 1.2)));
    const scores = [];
    let previous = null;

    for (let i = 0; i < count; i++) {
      const time = Math.min(
        duration - 0.05,
        (i + 1) * duration / (count + 1)
      );

      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Frame reading timed out.")),
          7000
        );

        video.onseeked = () => {
          clearTimeout(timeout);
          resolve();
        };

        video.currentTime = time;
      });

      ctx.drawImage(video, 0, 0, 32, 32);

      const pixels = ctx.getImageData(0, 0, 32, 32).data;
      const gray = [];

      for (let p = 0; p < pixels.length; p += 4) {
        gray.push(
          (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3
        );
      }

      let movement = 0;

      if (previous) {
        for (let p = 0; p < gray.length; p++) {
          movement += Math.abs(gray[p] - previous[p]);
        }

        movement /= gray.length;
      }

      scores.push({ time, movement });
      previous = gray;

      message.textContent =
        "Analyzing " + Math.round((i + 1) / count * 100) + "%";

      await new Promise(resolve => setTimeout(resolve, 0));
    }

   
// Smooth movement scores safely.
const smooth = [];

for (let i = 0; i < scores.length; i++) {
  const previous = scores[Math.max(0, i - 1)];
  const current = scores[i];
  const next = scores[Math.min(scores.length - 1, i + 1)];

  if (!previous || !current || !next) continue;

  smooth.push({
    time: current.time,
    movement: (
      previous.movement +
      current.movement +
      next.movement
    ) / 3
  });
}

if (smooth.length < 3) {
  throw new Error("Not enough frames for movement analysis.");
}


    // Find local peaks.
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

    for (let i = 0; i < peaks.length; i++) {
      const candidate = peaks[i];

      if (selected.every(item =>
        Math.abs(item.time - candidate.time) >= 2
      )) {
        selected.push(candidate);
      }

      if (selected.length === 3) break;
    }

    // Fallback: choose spaced moments if there are too few peaks.
    if (selected.length < 3) {
      for (let i = 0; i < smooth.length; i++) {
        if (selected.every(item =>
          Math.abs(item.time - smooth[i].time) >= 2
        )) {
          selected.push(smooth[i]);
        }

        if (selected.length === 3) break;
      }
    }

    selected.sort((a, b) => a.time - b.time);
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
    message.textContent =
      "Analysis error: " + (error.message || String(error));
  } finally {
    URL.revokeObjectURL(url);
  }
}


function openThrow(number) {
  const player = document.getElementById("throwPlayer");
  const title = document.getElementById("throwTitle");
  const clip = document.getElementById("throwClip");

  const side = document.getElementById("sideVideo");
  const front = document.getElementById("frontVideo");

  const file = side.files[0] || front.files[0];

  if (!file || !player || !title || !clip) return;

  if (currentClipUrl) {
    URL.revokeObjectURL(currentClipUrl);
  }

  currentClipUrl = URL.createObjectURL(file);

  title.textContent = "Throw " + number;
  player.hidden = false;

  clip.src = currentClipUrl;
  clip.load();

  clip.onloadedmetadata = function () {
    const saved = throwClips[number];

    if (!saved) return;

    clip.currentTime = saved.start;

    clip.ontimeupdate = function () {
      if (clip.currentTime >= saved.end) {
        clip.pause();
        clip.currentTime = saved.end;
        clip.ontimeupdate = null;
      }
    };
  };

  player.scrollIntoView({
    behavior: "smooth"
  });
}

// -------------------------
// ADJUST CLIP START AND END
// -------------------------

function setThrowStart() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");

  if (!clip || !message) return;

  throwStart = clip.currentTime;

  message.textContent =
    "Start set at " + throwStart.toFixed(2) + " seconds.";
}

function setThrowEnd() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");

  if (!clip || !message) return;

  throwEnd = clip.currentTime;

  message.textContent =
    "End set at " + throwEnd.toFixed(2) + " seconds.";
}

// -------------------------
// SAVE CLIP
// -------------------------

function saveThrowClip() {
  const title = document.getElementById("throwTitle");
  const message = document.getElementById("clipMessage");

  if (!title || !message) return;

  if (
    throwStart === null ||
    throwEnd === null ||
    throwEnd <= throwStart
  ) {
    message.textContent =
      "Please set valid start and end times.";
    return;
  }

  const number = Number(
    title.textContent.replace("Throw ", "")
  );

  if (!Number.isFinite(number) || number < 1) {
    message.textContent = "Could not identify this throw.";
    return;
  }

  throwClips[number] = {
    start: throwStart,
    end: throwEnd
  };

  localStorage.setItem(
    "throwClips",
    JSON.stringify(throwClips)
  );

  message.textContent =
    "Throw " + number + " saved.";

  throwStart = null;
  throwEnd = null;
}
console.log("THROWIT JAVASCRIPT LOADED");
async function checkPoseEngine() {
  await window.ThrowItPoseReady;

  console.log(
    "PoseLandmarker available:",
    typeof window.ThrowItPose.PoseLandmarker === "function"
  );
}

checkPoseEngine();
async function testPoseModel() {
  await window.ThrowItPoseReady;
  try {
    console.log("Loading MediaPipe model...");

    const vision = await window.ThrowItPose.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    const poseLandmarker =
      await window.ThrowItPose.PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "CPU"
        },
        runningMode: "VIDEO",
        numPoses: 1
      });

    window.throwItPoseLandmarker = poseLandmarker;
    console.log("SUCCESS: Pose model loaded!");

  } catch (error) {
    console.error("POSE MODEL ERROR:", error);
  }
}

testPoseModel();
