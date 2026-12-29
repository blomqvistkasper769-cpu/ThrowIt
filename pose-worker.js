
// =====================================
// THROWIT - POSE WORKER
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
// RECEIVE VIDEO FRAMES
// =====================================

self.onmessage = async function(event) {
  const data = event.data;

  if (data.type === "init") {
    await initialize();
    return;
  }

  if (data.type !== "frame") return;

  const bitmap = data.bitmap;

  if (!poseLandmarker) {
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

    self.postMessage({
      type: "result",
      landmarks: result.landmarks?.[0] || null,
      analysisTime: analysisTime,
      timestamp: data.timestamp,
      videoTime: data.videoTime
    });

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });

  } finally {
    if (bitmap) bitmap.close();
  }
};
