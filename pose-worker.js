
// =====================================
// THROWIT - OPTIMIZED POSE WORKER
// =====================================

const MEDIAPIPE_VERSION = "0.10.36-rc.20260613";

const MEDIAPIPE_BUNDLE =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" +
  MEDIAPIPE_VERSION +
  "/vision_bundle.js";

const MEDIAPIPE_WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" +
  MEDIAPIPE_VERSION +
  "/wasm";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let poseLandmarker = null;
let initializing = false;

// Performance tracking
let totalAnalyses = 0;
let lastStatsTime = performance.now();
let analysisTimes = [];
let lastVideoTime = -1;

// Only one analysis runs at a time.
// If a new frame arrives while busy, keep the newest one.
let processing = false;
let latestFrame = null;

// =====================================
// LOAD MEDIAPIPE
// =====================================

async function initialize() {
  if (poseLandmarker || initializing) return;

  initializing = true;

  try {
    self.postMessage({ type: "loading" });

    console.log("Loading MediaPipe:", MEDIAPIPE_VERSION);

    importScripts(MEDIAPIPE_BUNDLE);

    const { FilesetResolver, PoseLandmarker } = Vision;

    if (!FilesetResolver || !PoseLandmarker) {
      throw new Error("MediaPipe classes could not be loaded.");
    }

    const vision = await FilesetResolver.forVisionTasks(
      MEDIAPIPE_WASM
    );

    poseLandmarker = await PoseLandmarker.createFromOptions(
      vision,
      {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "CPU"
        },
        runningMode: "VIDEO",
        numPoses: 1
      }
    );

    self.postMessage({ type: "ready" });

    console.log("ThrowIt AI Worker ready!");

  } catch (error) {
    console.error("Worker initialization failed:", error);

    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });

  } finally {
    initializing = false;
  }
}

// =====================================
// PROCESS ONE FRAME
// =====================================

function processFrame(data) {
  const bitmap = data.bitmap;

  if (!poseLandmarker || !bitmap) {
    if (bitmap) bitmap.close();
    return;
  }

  try {
    const start = performance.now();

    const result = poseLandmarker.detectForVideo(
      bitmap,
      data.timestamp
    );

    const analysisTime = performance.now() - start;

    totalAnalyses++;
    analysisTimes.push(analysisTime);

    if (analysisTimes.length > 30) {
      analysisTimes.shift();
    }

    const averageAnalysisTime =
      analysisTimes.reduce((sum, value) => sum + value, 0) /
      analysisTimes.length;

    const now = performance.now();

    if (now - lastStatsTime >= 1000) {
      const actualAIFrames = totalAnalyses;

      self.postMessage({
        type: "performance",
        analysesPerSecond: actualAIFrames,
        averageAnalysisTime: averageAnalysisTime
      });

      totalAnalyses = 0;
      lastStatsTime = now;
    }

    // Ignore results older than the most recently processed video frame.
    if (data.videoTime >= lastVideoTime) {
      lastVideoTime = data.videoTime;

      self.postMessage({
        type: "result",
        landmarks: result.landmarks?.[0] || null,
        analysisTime: analysisTime,
        timestamp: data.timestamp,
        videoTime: data.videoTime
      });
    }

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });

  } finally {
    bitmap.close();
  }
}

// =====================================
// FRAME QUEUE
// =====================================

function handleFrame(data) {
  if (!poseLandmarker) {
    if (data.bitmap) data.bitmap.close();
    return;
  }

  // Replace an older waiting frame with the newest one.
  if (processing) {
    if (latestFrame?.bitmap) {
      latestFrame.bitmap.close();
    }

    latestFrame = data;
    return;
  }

  processing = true;
  processNextFrame(data);
}

function processNextFrame(data) {
  try {
    processFrame(data);
  } finally {
    if (latestFrame) {
      const next = latestFrame;
      latestFrame = null;

      processNextFrame(next);
    } else {
      processing = false;
    }
  }
}

// =====================================
// RECEIVE MESSAGES
// =====================================

self.onmessage = async function(event) {
  const data = event.data;

  if (data.type === "init") {
    await initialize();
    return;
  }

  if (data.type === "frame") {
    handleFrame(data);
  }
};
