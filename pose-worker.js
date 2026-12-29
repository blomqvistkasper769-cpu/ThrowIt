// =====================================
// THROWIT - CPU OPTIMIZED POSE WORKER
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
let PoseLandmarkerClass = null;
let initializing = false;

const ACTIVE_DELEGATE = "CPU";

// =====================================
// PERFORMANCE TRACKING
// =====================================

let totalAnalyses = 0;
let lastStatsTime = performance.now();
let analysisTimes = [];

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
      const elapsed = now - lastStatsTime;

      const analysesPerSecond = Math.round(
        totalAnalyses * 1000 / elapsed
      );

      self.postMessage({
        type: "performance",
        analysesPerSecond,
        averageAnalysisTime,
        delegate: ACTIVE_DELEGATE
      });

      totalAnalyses = 0;
      lastStatsTime = now;
    }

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

  if (data.type === "init") {
    await initialize();
    return;
  }

  if (data.type === "frame") {
    processFrame(data);
  }
};
