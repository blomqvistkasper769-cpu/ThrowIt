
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
// PAGE NAVIGATION
// =====================================

window.showPage = function(page) {
  const pages = [
    "home",
    "record",
    "professional",
    "saves",
    "exercises"
  ];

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

    if (preview.src) {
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

    const count = Math.min(
      40,
      Math.max(10, Math.floor(duration * 1.2))
    );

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
        gray.push(
          (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3
        );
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
        movement: (
          previous.movement +
          current.movement +
          next.movement
        ) / 3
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
      "Found " + selected.length +
      " possible moments. Review below.";

  } catch (error) {
    console.error("ThrowIt error:", error);

    message.textContent =
      "Analysis error: " + (error.message || String(error));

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
  message.textContent =
    "Start set at " + throwStart.toFixed(2) + " seconds.";
};

// =====================================
// SET THROW END
// =====================================

window.setThrowEnd = function() {
  const clip = document.getElementById("throwClip");
  const message = document.getElementById("clipMessage");

  if (!clip || !message) return;

  throwEnd = clip.currentTime;
  message.textContent =
    "End set at " + throwEnd.toFixed(2) + " seconds.";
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

  localStorage.setItem("throwClips", JSON.stringify(throwClips));

  message.textContent = "Throw " + number + " saved.";

  throwStart = null;
  throwEnd = null;
};

// =====================================
// MEDIAPIPE POSE ENGINE
// =====================================

async function checkPoseEngine() {
  await window.ThrowItPoseReady;

  console.log(
    "PoseLandmarker available:",
    typeof window.ThrowItPose.PoseLandmarker === "function"
  );
}

async function testPoseModel() {
  await window.ThrowItPoseReady;

  try {
    console.log("Loading MediaPipe model...");

    const vision =
      await window.ThrowItPose.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

    const poseLandmarker =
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

    window.throwItPoseLandmarker = poseLandmarker;

    console.log("SUCCESS: Pose model loaded!");

  } catch (error) {
    console.error("POSE MODEL ERROR:", error);
  }
}

checkPoseEngine();
testPoseModel();

// =====================================
// TEST POSE ON VIDEO
// =====================================

window.testPoseOnVideo = async function() {
  const video = document.getElementById("sidePreview");

  if (!video || !video.src || video.readyState < 2) {
    alert("Please upload your side video first.");
    return;
  }

  if (!window.throwItPoseLandmarker) {
    alert("AI model is not ready yet.");
    return;
  }

  try {
    const result = window.throwItPoseLandmarker.detectForVideo(
      video,
      performance.now()
    );

    const landmarks = result.landmarks?.[0];

    if (!landmarks) {
      console.log("No person detected.");
      alert("No body detected. Try another video frame.");
      return;
    }

    console.table({
      shoulder: landmarks[12],
      elbow: landmarks[14],
      wrist: landmarks[16]
    });

    alert("Body detected! Check the Console for shoulder, elbow and wrist.");

  } catch (error) {
    console.error("Pose test failed:", error);
  }
};

// =====================================
// OPTIMIZED LIVE AI SKELETON OVERLAY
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

  // Smaller image for AI analysis
  const analysisCanvas = document.createElement("canvas");
  const analysisCtx = analysisCanvas.getContext("2d");

  const ANALYSIS_WIDTH = 256;

  let animationId = null;
  let lastDetectionTime = 0;
  let lastPerformanceLog = 0;
  let smoothLandmarks = null;

  const DETECTION_INTERVAL = 33;

  function resizeCanvas() {
    if (!video.videoWidth || !video.videoHeight) return;

    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    analysisCanvas.width = ANALYSIS_WIDTH;
    analysisCanvas.height = Math.round(
      ANALYSIS_WIDTH * video.videoHeight / video.videoWidth
    );
  }

  function smoothPose(newLandmarks) {
    if (!smoothLandmarks) {
      smoothLandmarks = newLandmarks.map(point => ({ ...point }));
      return;
    }

    newLandmarks.forEach((point, index) => {
      const previous = smoothLandmarks[index];

      const movement = Math.hypot(
        point.x - previous.x,
        point.y - previous.y
      );

      const alpha = Math.min(1, 0.95 + movement * 2);

      previous.x += (point.x - previous.x) * alpha;
      previous.y += (point.y - previous.y) * alpha;
      previous.z += (point.z - previous.z) * alpha;
      previous.visibility = point.visibility;
    });
  }

  function drawArm(landmarks, shoulderIndex, elbowIndex, wristIndex) {
    const points = [
      landmarks[shoulderIndex],
      landmarks[elbowIndex],
      landmarks[wristIndex]
    ];

    if (points.some(point =>
      !point || point.visibility < 0.35
    )) return;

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

  function drawPose() {
    if (!video.videoWidth || !video.videoHeight) return;

    resizeCanvas();

    const now = performance.now();

    if (
      window.throwItPoseLandmarker &&
      now - lastDetectionTime >= DETECTION_INTERVAL
    ) {
      lastDetectionTime = now;

      const startTime = performance.now();

      try {
        // Send the smaller image to MediaPipe
        analysisCtx.drawImage(
          video,
          0,
          0,
          analysisCanvas.width,
          analysisCanvas.height
        );

        const result =
          window.throwItPoseLandmarker.detectForVideo(
            analysisCanvas,
            now
          );

        const landmarks = result.landmarks?.[0];

        if (landmarks) {
          smoothPose(landmarks);
        } else {
          smoothLandmarks = null;
        }

      } catch (error) {
        console.error("Pose drawing error:", error);
      }

      const analysisTime = performance.now() - startTime;

      if (now - lastPerformanceLog >= 2000) {
        console.log(
          "ThrowIt AI analysis:",
          analysisTime.toFixed(1),
          "ms"
        );

        lastPerformanceLog = now;
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!smoothLandmarks) return;

    drawArm(smoothLandmarks, 11, 13, 15);
    drawArm(smoothLandmarks, 12, 14, 16);
  }

  function animate() {
    if (video.paused || video.ended) {
      animationId = null;
      return;
    }

    drawPose();

    animationId = requestAnimationFrame(animate);
  }

  video.addEventListener("loadedmetadata", resizeCanvas);

  video.addEventListener("play", function() {
    if (animationId !== null) {
      cancelAnimationFrame(animationId);
    }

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
    lastDetectionTime = 0;
    drawPose();
  });

  window.addEventListener("resize", resizeCanvas);

  console.log("ThrowIt optimized pose overlay ready!");
})();
