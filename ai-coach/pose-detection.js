
// =====================================
// THROWIT POSE DETECTION V3
// Fast MediaPipe Lite Model
// GPU with automatic CPU fallback
// =====================================

console.log("ThrowIt Pose Detection V3 initialized.");

window.ThrowItPoseDetection = {

  poseLandmarker: null,
  initialized: false,
  visibilityThreshold: 0.5,
  lastTimestamp: -1,
  activeDelegate: null,

  modelAssetPath:
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",

  // =====================================
  // INITIALIZATION
  // =====================================

  async initialize() {
    try {
      if (this.initialized && this.poseLandmarker) {
        return true;
      }

      console.log("Loading MediaPipe Lite model...");

      await window.ThrowItPoseReady;

      const pose = window.ThrowItPose;

      if (!pose) {
        throw new Error("MediaPipe is unavailable.");
      }

      const vision =
        await pose.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

      const options = {
        baseOptions: {
          modelAssetPath: this.modelAssetPath,
          delegate: "GPU"
        },

        runningMode: "VIDEO",
        numPoses: 1,

        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      };

      // Try GPU first.

      try {
        console.log("Trying GPU acceleration...");

        this.poseLandmarker =
          await pose.PoseLandmarker.createFromOptions(
            vision,
            options
          );

        this.activeDelegate = "GPU";

        console.log("GPU acceleration enabled.");

      } catch (gpuError) {
        console.warn(
          "GPU unavailable. Switching to CPU.",
          gpuError
        );

        // CPU fallback.

        options.baseOptions.delegate = "CPU";

        this.poseLandmarker =
          await pose.PoseLandmarker.createFromOptions(
            vision,
            options
          );

        this.activeDelegate = "CPU";

        console.log("CPU fallback enabled.");
      }

      this.initialized = true;
      this.lastTimestamp = -1;

      console.log(
        "ThrowIt Pose Detection V3 ready.",
        "Delegate:",
        this.activeDelegate
      );

      return true;

    } catch (error) {
      console.error("Pose Detection failed:", error);

      this.initialized = false;
      this.poseLandmarker = null;

      return false;
    }
  },

  // =====================================
  // DETECT POSE
  // =====================================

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
      let timestamp =
        Math.round(performance.now());

      if (timestamp <= this.lastTimestamp) {
        timestamp = this.lastTimestamp + 1;
      }

      this.lastTimestamp = timestamp;

      return this.poseLandmarker.detectForVideo(
        video,
        timestamp
      );

    } catch (error) {
      console.error("Pose detection error:", error);
      return null;
    }
  },

  // =====================================
  // CALCULATE ANGLE
  // =====================================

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

  // =====================================
  // CALCULATE DISTANCE
  // =====================================

  getDistance(a, b) {
    if (!a || !b) {
      return null;
    }

    return Math.sqrt(
      Math.pow(a.x - b.x, 2) +
      Math.pow(a.y - b.y, 2)
    );
  },

  // =====================================
  // LANDMARK VISIBILITY
  // =====================================

  getPointVisibility(point) {
    if (!point) {
      return 0;
    }

    if (typeof point.visibility === "number") {
      return point.visibility;
    }

    if (typeof point.presence === "number") {
      return point.presence;
    }

    return 1;
  },

  // =====================================
  // ARM DATA
  // =====================================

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
          wrist: 15,
          hip: 23,
          oppositeShoulder: 12
        }
      : {
          shoulder: 12,
          elbow: 14,
          wrist: 16,
          hip: 24,
          oppositeShoulder: 11
        };

    const shoulder = landmarks[indexes.shoulder];
    const elbow = landmarks[indexes.elbow];
    const wrist = landmarks[indexes.wrist];
    const hip = landmarks[indexes.hip];

    const oppositeShoulder =
      landmarks[indexes.oppositeShoulder];

    const requiredPoints = [
      shoulder,
      elbow,
      wrist
    ];

    if (
      requiredPoints.some(point =>
        !point ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y)
      )
    ) {
      return null;
    }

    const visibility = requiredPoints.map(
      point => this.getPointVisibility(point)
    );

    if (
      visibility.some(value =>
        value < this.visibilityThreshold
      )
    ) {
      return null;
    }

    const confidence =
      visibility.reduce(
        (sum, value) => sum + value,
        0
      ) / visibility.length;

    const elbowAngle = this.getAngle(
      shoulder,
      elbow,
      wrist
    );

    const shoulderAngle =
      hip &&
      this.getPointVisibility(hip) >=
        this.visibilityThreshold
        ? this.getAngle(hip, shoulder, elbow)
        : null;

    const shoulderWidth =
      oppositeShoulder &&
      this.getPointVisibility(oppositeShoulder) >=
        this.visibilityThreshold
        ? this.getDistance(
            shoulder,
            oppositeShoulder
          )
        : null;

    const armExtension =
      this.getDistance(shoulder, wrist);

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

      shoulderAngle: shoulderAngle,

      shoulderWidth: shoulderWidth,

      armExtension: armExtension,

      wristDistanceFromShoulder:
        armExtension,

      confidence: Math.round(confidence * 100)
    };
  },

  // =====================================
  // COMPLETE POSE ANALYSIS
  // =====================================

  analyzePose(video, side = "right") {
    const results = this.detect(video);

    if (!results) {
      return null;
    }

    const arm = this.getArmData(
      results,
      side
    );

    return {
      detected: !!arm,
      arm: arm,
      timestamp: video.currentTime
    };
  }

};

console.log("ThrowIt Pose Detection V3 loaded.");
