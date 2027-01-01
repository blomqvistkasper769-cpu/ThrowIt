// THROWIT AI COACH
// MediaPipe Pose Detection

console.log("ThrowIt Pose Detection initialized.");

window.ThrowItPoseDetection = {

  poseLandmarker: null,
  initialized: false,

  async initialize() {
    try {
      await window.ThrowItPoseReady;

      const pose = window.ThrowItPose;

      if (!pose) {
        throw new Error("MediaPipe is unavailable.");
      }

      const vision = await pose.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      this.poseLandmarker = await pose.PoseLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"
          },

          runningMode: "VIDEO",
          numPoses: 1
        }
      );

      this.initialized = true;

      console.log("ThrowIt Pose Detection ready.");

      return true;

    } catch (error) {
      console.error("Pose Detection failed:", error);

      return false;
    }
  },

  detect(video) {
    if (!this.initialized || !video) {
      return null;
    }

    return this.poseLandmarker.detectForVideo(
      video,
      performance.now()
    );
  }

};