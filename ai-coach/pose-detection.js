
// THROWIT AI COACH
// Improved MediaPipe Pose Detection

console.log("ThrowIt Pose Detection initialized.");

window.ThrowItPoseDetection = {

  poseLandmarker: null,
  initialized: false,
  visibilityThreshold: 0.5,

  async initialize() {
    try {
      await window.ThrowItPoseReady;

      const pose = window.ThrowItPose;

      if (!pose) {
        throw new Error("MediaPipe is unavailable.");
      }

      const vision =
        await pose.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

      this.poseLandmarker =
        await pose.PoseLandmarker.createFromOptions(
          vision,
          {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"
            },

            runningMode: "VIDEO",
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5
          }
        );

      this.initialized = true;

      console.log("ThrowIt Pose Detection ready.");

      return true;

    } catch (error) {
      console.error("Pose Detection failed:", error);
      this.initialized = false;
      return false;
    }
  },

  detect(video) {
    if (
      !this.initialized ||
      !this.poseLandmarker ||
      !video ||
      video.readyState < 2
    ) {
      return null;
    }

    try {
      return this.poseLandmarker.detectForVideo(
        video,
        performance.now()
      );

    } catch (error) {
      console.error("Pose detection error:", error);
      return null;
    }
  },

  getAngle(a, b, c) {
    if (!a || !b || !c) {
      return null;
    }

    const radians =
      Math.atan2(c.y - b.y, c.x - b.x) -
      Math.atan2(a.y - b.y, a.x - b.x);

    let degrees = Math.abs(
      radians * 180 / Math.PI
    );

    if (degrees > 180) {
      degrees = 360 - degrees;
    }

    return Math.round(degrees);
  },

  getArmData(results, side = "right") {
    if (
      !results ||
      !results.landmarks ||
      !results.landmarks.length
    ) {
      return null;
    }

    const landmarks = results.landmarks[0];

    const indexes = side === "left"
      ? {
          shoulder: 11,
          elbow: 13,
          wrist: 15
        }
      : {
          shoulder: 12,
          elbow: 14,
          wrist: 16
        };

    const shoulder = landmarks[indexes.shoulder];
    const elbow = landmarks[indexes.elbow];
    const wrist = landmarks[indexes.wrist];

    if (!shoulder || !elbow || !wrist) {
      return null;
    }

    const points = [shoulder, elbow, wrist];

    for (const point of points) {
      if (
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y)
      ) {
        return null;
      }
    }

    // Use visibility or presence when available.
    // Some MediaPipe results do not include visibility.
    const visibility = points.map(point => {
      if (typeof point.visibility === "number") {
        return point.visibility;
      }

      if (typeof point.presence === "number") {
        return point.presence;
      }

      return 1;
    });

    if (
      visibility.some(
        value => value < this.visibilityThreshold
      )
    ) {
      return null;
    }

    const averageVisibility =
      visibility.reduce(
        (sum, value) => sum + value,
        0
      ) / visibility.length;

    const elbowAngle = this.getAngle(
      shoulder,
      elbow,
      wrist
    );

    if (elbowAngle === null) {
      return null;
    }

    return {
      side: side,

      shoulder: {
        x: shoulder.x,
        y: shoulder.y,
        visibility: visibility[0]
      },

      elbow: {
        x: elbow.x,
        y: elbow.y,
        visibility: visibility[1]
      },

      wrist: {
        x: wrist.x,
        y: wrist.y,
        visibility: visibility[2]
      },

      elbowAngle: elbowAngle,

      confidence: Math.round(
        averageVisibility * 100
      )
    };
  },

  analyzePose(video, side = "right") {
    const results = this.detect(video);

    if (!results) {
      return null;
    }

    const arm = this.getArmData(results, side);

    return {
      detected: !!arm,
      arm: arm,
      timestamp: video.currentTime
    };
  }

};

console.log("ThrowIt Pose Detection module loaded.");
