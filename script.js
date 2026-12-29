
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
  const pages = ["home", "record", "professional", "saves", "exercises"];

  pages.forEach(id => {
    const section = document.getElementById(id);
    if (section) section.hidden = id !== page;
  });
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

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true
    });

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

  if (
    throwStart === null ||
    throwEnd === null ||
    throwEnd <= throwStart
  ) {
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
let landmarkTransitionDuration = 20;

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
          updateLandmarks(
            data.landmarks,
            data.videoTime,
            data.analysisTime
          );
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
// PROCESS LANDMARKS - ONE EURO FILTER
// =====================================

function updateLandmarks(rawLandmarks, sampleTime, analysisTime = 0) {
  if (!rawLandmarks || !Number.isFinite(sampleTime)) return;

  const now = performance.now();

  let interval =
    previousSampleTime === null
      ? 1 / 30
      : sampleTime - previousSampleTime;

  // Reset if the video jumps or the timing becomes invalid.
  if (
    !Number.isFinite(interval) ||
    interval <= 0 ||
    interval > 0.5
  ) {
    updateLandmarks.filterState = null;
    interval = 1 / 30;
  }

  const dt = Math.max(0.001, Math.min(0.5, interval));

  // =====================================
  // FILTER SETTINGS
  // =====================================

  // Higher minCutoff = faster response but more visible jitter.
  const minCutoff = 1.3;

  // Higher beta = less smoothing during fast movement.
  const beta = 0.35;

  // Smooths the velocity measurement.
  const derivativeCutoff = 1.0;

  function smoothingAlpha(cutoff, deltaTime) {
    const safeCutoff = Math.max(0.001, cutoff);
    const tau = 1 / (2 * Math.PI * safeCutoff);

    return 1 / (1 + tau / deltaTime);
  }

  // =====================================
  // INITIALIZE FILTER STATE
  // =====================================

  if (
    !updateLandmarks.filterState ||
    updateLandmarks.filterState.length !== rawLandmarks.length
  ) {
    updateLandmarks.filterState = rawLandmarks.map(point => ({
      x: point.x,
      y: point.y,
      z: point.z,

      rawX: point.x,
      rawY: point.y,
      rawZ: point.z,

      dx: 0,
      dy: 0,
      dz: 0
    }));
  }

  const currentlyDisplayed = getDisplayedLandmarks(now);

  // =====================================
  // ADAPTIVE ONE EURO FILTER
  // =====================================

  const filteredLandmarks = rawLandmarks.map((target, index) => {
    const state = updateLandmarks.filterState[index];

    // Measure movement using the difference between raw frames.
    const rawDx = (target.x - state.rawX) / dt;
    const rawDy = (target.y - state.rawY) / dt;
    const rawDz = (target.z - state.rawZ) / dt;

    // Smooth the velocity estimate.
    const derivativeAlpha = smoothingAlpha(
      derivativeCutoff,
      dt
    );

    const dx = state.dx + derivativeAlpha * (rawDx - state.dx);
    const dy = state.dy + derivativeAlpha * (rawDy - state.dy);
    const dz = state.dz + derivativeAlpha * (rawDz - state.dz);

    const speed = Math.sqrt(
      dx * dx +
      dy * dy +
      dz * dz
    );

    // Increase responsiveness automatically when movement gets faster.
    const cutoff = minCutoff + beta * speed;

    const alpha = smoothingAlpha(cutoff, dt);

    const x = state.x + alpha * (target.x - state.x);
    const y = state.y + alpha * (target.y - state.y);
    const z = state.z + alpha * (target.z - state.z);

    // Store both raw and filtered positions.
    updateLandmarks.filterState[index] = {
      x,
      y,
      z,

      rawX: target.x,
      rawY: target.y,
      rawZ: target.z,

      dx,
      dy,
      dz
    };

    return {
      ...target,
      x,
      y,
      z
    };
  });

  // =====================================
  // SHORT DISPLAY TRANSITION
  // =====================================

  landmarkTransitionFrom = currentlyDisplayed
    ? currentlyDisplayed.map(point => ({ ...point }))
    : filteredLandmarks.map(point => ({ ...point }));

  landmarkTransitionTo = filteredLandmarks.map(point => ({
    ...point
  }));

  landmarkTransitionStart = now;

  landmarkTransitionDuration = interval > 0
    ? Math.max(12, Math.min(25, interval * 1000 * 0.18))
    : 15;

  smoothLandmarks = filteredLandmarks;

  previousRawLandmarks = rawLandmarks.map(point => ({
    ...point
  }));

  previousSampleTime = sampleTime;
}

// =====================================
// TEST AI ON VIDEO
// =====================================

window.testPoseOnVideo = async function() {
  const video = document.getElementById("sidePreview");

  if (!video || !video.src || video.readyState < 2) {
    alert("Please upload your side video first.");
    return;
  }

  if (!workerReady && !fallbackReady) {
    alert("AI model is still loading. Please wait.");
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

        alert("Body detected! Check the Console.");
      } else {
        alert("No body detected.");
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
  const analysisCtx = analysisCanvas.getContext("2d", {
    alpha: false
  });

  let animationId = null;

  let fpsFrames = 0;
  let fpsLastTime = performance.now();

  // =====================================
  // CANVAS SIZE
  // =====================================

  function resizeCanvas() {
    if (!video.videoWidth || !video.videoHeight) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const scale = Math.min(1, 192 / video.videoWidth);

    analysisCanvas.width = Math.round(video.videoWidth * scale);
    analysisCanvas.height = Math.round(video.videoHeight * scale);
  }

  // =====================================
  // DRAW ARM
  // =====================================

  function drawArm(landmarks, shoulderIndex, elbowIndex, wristIndex) {
    const points = [
      landmarks[shoulderIndex],
      landmarks[elbowIndex],
      landmarks[wristIndex]
    ];

    if (points.some(point => !point || point.visibility < 0.35)) {
      return;
    }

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

  // =====================================
  // CREATE A SCALED BITMAP
  // =====================================

  function createAnalysisBitmap() {
    const width = analysisCanvas.width;
    const height = analysisCanvas.height;

    analysisCtx.drawImage(
      video,
      0,
      0,
      width,
      height
    );

    return createImageBitmap(analysisCanvas);
  }

  // =====================================
  // SEND FRAME TO WORKER
  // =====================================

  async function analyzeFrame() {
    if (
      video.paused ||
      video.ended ||
      !analysisCanvas.width
    ) {
      return;
    }

    if (workerFramePending) return;

    const now = performance.now();
    const sampleTime = video.currentTime;

    try {
      if (workerReady && poseWorker) {
        workerFramePending = true;

        const bitmap = await createAnalysisBitmap();

        if (
          video.paused ||
          video.ended ||
          !workerReady ||
          !poseWorker
        ) {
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
          updateLandmarks(
            result.landmarks[0],
            sampleTime,
            analysisTime
          );
        }
      }

    } catch (error) {
      workerFramePending = false;
      console.error("ThrowIt frame error:", error);
    }
  }

  // =====================================
  // DRAW POSE
  // =====================================

  function drawPose() {
    if (!video.videoWidth || !video.videoHeight) return;

    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      resizeCanvas();
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const displayedLandmarks = getDisplayedLandmarks();

    if (!displayedLandmarks) return;

    drawArm(displayedLandmarks, 11, 13, 15);
    drawArm(displayedLandmarks, 12, 14, 16);
  }

  // =====================================
  // ANIMATION + FPS
  // =====================================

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
          displayText +=
            " | AI time: " + throwItAverageAI.toFixed(1) + "ms";
        }

        fpsDisplay.textContent = displayText;
      }

      fpsFrames = 0;
      fpsLastTime = currentTime;
    }

    if (!video.paused) {
      analyzeFrame();
    }

    drawPose();

    animationId = requestAnimationFrame(animate);
  }

  // =====================================
  // VIDEO EVENTS
  // =====================================

  video.addEventListener("loadedmetadata", resizeCanvas);

  video.addEventListener("play", function() {
    if (animationId !== null) {
      cancelAnimationFrame(animationId);
    }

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

    // Reset adaptive filter after seeking.
    updateLandmarks.filterState = null;

    landmarkTransitionFrom = null;
    landmarkTransitionTo = null;
    landmarkTransitionStart = 0;

    lastDetectionTime = 0;

    drawPose();

    if (!video.paused) {
      analyzeFrame();
    }
  });

  window.addEventListener("resize", resizeCanvas);

  console.log("ThrowIt responsive pose overlay ready!");
})();

// =====================================
// START WORKER
// =====================================

initializeThrowItWorker();
