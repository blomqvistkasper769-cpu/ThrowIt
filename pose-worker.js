// =====================================
// THROWIT - GPU / CPU POSE WORKER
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
let activeDelegate = "unknown";

// =====================================
// PERFORMANCE TRACKING
// =====================================

let totalAnalyses = 0;
let lastStatsTime = performance.now();
let analysisTimes = [];

// =====================================
// CREATE AI MODEL
// =====================================

async function createPoseModel(vision, delegate) {
  return await PoseLandmarker.createFromOptions(
    vision,
    {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: delegate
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

    importScripts(MEDIAPIPE_BUNDLE);

    const { FilesetResolver, PoseLandmarker } = Vision;

    if (!FilesetResolver || !PoseLandmarker) {
      throw new Error("MediaPipe classes could not be loaded.");
    }

    const vision = await FilesetResolver.forVisionTasks(
      MEDIAPIPE_WASM
    );

    // Try GPU first.
    try {
      console.log("ThrowIt: Trying GPU acceleration...");

      poseLandmarker = await createPoseModel(
        vision,
        "GPU"
      );

      activeDelegate = "GPU";

      console.log("ThrowIt: GPU acceleration ready!");

    } catch (gpuError) {
      console.warn(
        "ThrowIt: GPU unavailable. Switching to CPU.",
        gpuError
      );

      poseLandmarker = null;

      // Automatically fall back to CPU.
      poseLandmarker = await createPoseModel(
        vision,
        "CPU"
      );

      activeDelegate = "CPU";

      console.log("ThrowIt: CPU fallback ready!");
    }

    self.postMessage({
      type: "ready",
      delegate: activeDelegate
    });

    console.log(
      "ThrowIt AI Worker ready using:",
      activeDelegate
    );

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
        delegate: activeDelegate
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
