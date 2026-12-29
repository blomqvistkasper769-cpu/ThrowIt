// =====================================
// THROWIT - POSE WORKER
// =====================================

importScripts(
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.js"
);

const { FilesetResolver, PoseLandmarker } = Vision;

let poseLandmarker = null;
let initializing = false;

// =====================================
// INITIALIZE MEDIAPIPE
// =====================================

async function initialize() {
  if (poseLandmarker || initializing) return;

  initializing = true;

  try {
    self.postMessage({ type: "loading" });

    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    poseLandmarker = await PoseLandmarker.createFromOptions(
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

    self.postMessage({ type: "ready" });

    console.log("ThrowIt AI worker ready!");

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });

  } finally {
    initializing = false;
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

  if (data.type === "frame" && poseLandmarker) {
    const bitmap = data.bitmap;

    try {
      const start = performance.now();

      const result = poseLandmarker.detectForVideo(
        bitmap,
        data.timestamp
      );

      self.postMessage({
        type: "result",
        landmarks: result.landmarks?.[0] || null,
        analysisTime: performance.now() - start,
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
  }
};
