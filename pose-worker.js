
importScripts(
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/vision_bundle.js"
);

let poseLandmarker = null;

async function initialize() {
  try {
    self.postMessage({ type: "loading" });

    const vision = await Vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.36-rc.20260613/wasm"
    );

    poseLandmarker = await Vision.PoseLandmarker.createFromOptions(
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
    console.log("ThrowIt worker AI ready!");

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });
  }
}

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
        analysisTime: performance.now() - start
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
};
