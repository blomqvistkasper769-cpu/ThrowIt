
import {
  FilesetResolver,
  PoseLandmarker
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

let poseLandmarker = null;

async function initialize() {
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
    console.log("ThrowIt AI Worker ready!");

  } catch (error) {
    self.postMessage({
      type: "error",
      message: error.message || String(error)
    });
  }
}

self.onmessage = function(event) {
  const data = event.data;

  if (data.type === "init") {
    initialize();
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

      const analysisTime = performance.now() - start;

      self.postMessage({
        type: "result",
        landmarks: result.landmarks?.[0] || null,
        analysisTime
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
