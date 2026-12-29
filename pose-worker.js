
// =====================================
// THROWIT - OPTIMIZED CPU POSE WORKER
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

const ACTIVE_DELEGATE = "CPU";

let poseLandmarker = null;
let PoseLandmarkerClass = null;
let initializing = false;

// =====================================
// PERFORMANCE TRACKING
// =====================================

let totalAnalyses = 0;
let lastStatsTime = 0;

const ANALYSIS_HISTORY_SIZE = 30;
const analysisTimes = new Float32Array(ANALYSIS_HISTORY_SIZE);

let historyIndex = 0;
let historyCount = 0;
let historyTotal = 0;

// =====================================
// CREATE AI MODEL
// =====================================

async function createPoseModel(vision) {
  return await PoseLandmarkerClass.createFromOptions(
    vision,
    {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: ACTIVE_DELEGATE
      },
      runningMode: "VIDEO",
      numPoses: 1
    }
  );
}

// =====================================
// LOAD MEDIAPIPE
// =====================================

async function initialize() {
  if (poseLandmarker || initializing) return;

  initializing = true;

  try {
    self.postMessage({ type: "loading" });

    console.log("Loading MediaPipe:", MEDIAPIPE_VERSION);
    console.log("ThrowIt: Starting CPU mode...");

    importScripts(MEDIAPIPE_BUNDLE);

    const visionClasses = self.Vision;

    if (
      !visionClasses ||
      !visionClasses.FilesetResolver ||
      !visionClasses.PoseLandmarker
    ) {
      throw new Error("MediaPipe classes could not be loaded.");
    }

    PoseLandmarkerClass = visionClasses.PoseLandmarker;

    const vision =
      await visionClasses.FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM
      );

    poseLandmarker = await createPoseModel(vision);

    lastStatsTime = performance.now();

    self.postMessage({
      type: "ready",
      delegate: ACTIVE_DELEGATE
    });

    console.log("ThrowIt AI Worker ready using CPU!");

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
// UPDATE PERFORMANCE DATA
// =====================================

function updatePerformance(analysisTime) {
  if (historyCount === ANALYSIS_HISTORY_SIZE) {
    historyTotal -= analysisTimes[historyIndex];
  } else {
    historyCount++;
  }

  analysisTimes[historyIndex] = analysisTime;
  historyTotal += analysisTime;

  historyIndex =
    (historyIndex + 1) % ANALYSIS_HISTORY_SIZE;

  totalAnalyses++;

  const now = performance.now();
  const elapsed = now - lastStatsTime;

  if (elapsed < 1000) return;

  const analysesPerSecond =
    totalAnalyses * 1000 / elapsed;

  const averageAnalysisTime =
    historyCount > 0
      ? historyTotal / historyCount
      : 0;

  self.postMessage({
    type: "performance",
    analysesPerSecond,
    averageAnalysisTime,
    delegate: ACTIVE_DELEGATE
  });

  totalAnalyses = 0;
  lastStatsTime = now;
}

// =====================================
// PROCESS VIDEO FRAME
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

    updatePerformance(analysisTime);

    self.postMessage({
      type: "result",
      landmarks: result.landmarks?.[0] || null,
      analysisTime,
      timestamp: data.timestamp,
      videoTime: data.videoTime
    });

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
// RECEIVE MESSAGES
// =====================================

self.onmessage = async function(event) {
  const data = event.data;

  if (!data || !data.type) return;

  if (data.type === "init") {
    await initialize();
    return;
  }

  if (data.type === "frame") {
    processFrame(data);
  }
};
