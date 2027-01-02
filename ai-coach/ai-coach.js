
// =====================================
// THROWIT AI COACH V2
// Dart Technique Feedback System
// =====================================

console.log("ThrowIt AI Coach V2 initialized.");

window.ThrowItAICoach = {

  initialized: false,
  armSide: "right",
  analysisRunning: false,
  minimumConfidence: 50,

  // =====================================
  // INITIALIZATION
  // =====================================

  async initialize() {
    console.log("Initializing ThrowIt AI Coach...");

    if (
      !window.ThrowItPoseDetection ||
      !window.ThrowItVideoAnalysis
    ) {
      console.error("AI Coach modules are missing.");
      return false;
    }

    const poseReady =
      await window.ThrowItPoseDetection.initialize();

    if (!poseReady) {
      console.error("Pose Detection failed.");
      return false;
    }

    const videoReady =
      window.ThrowItVideoAnalysis.initialize();

    if (!videoReady) {
      console.error("Video Analysis failed.");
      return false;
    }

    this.initialized = true;

    console.log("ThrowIt AI Coach V2 ready.");

    return true;
  },

  // =====================================
  // SETTINGS
  // =====================================

  setArmSide(side) {
    if (side !== "left" && side !== "right") {
      return false;
    }

    this.armSide = side;

    return true;
  },

  // =====================================
  // VIDEO STATUS
  // =====================================

  analyze() {
    if (!this.initialized) {
      return null;
    }

    return {
      status: "ready",

      videos:
        window.ThrowItVideoAnalysis.getVideoStatus(),

      message:
        "Ready to analyze throwing technique."
    };
  },

  // =====================================
  // LIVE FRAME COLLECTION
  // =====================================

  collectFrame() {
    if (!this.initialized) {
      return null;
    }

    const results =
      window.ThrowItVideoAnalysis.analyzeBothViews(
        this.armSide
      );

    window.ThrowItVideoAnalysis.saveFrameResults(
      results
    );

    return results;
  },

  // =====================================
  // RESET
  // =====================================

  resetAnalysis() {
    if (window.ThrowItVideoAnalysis) {
      window.ThrowItVideoAnalysis.resetResults();
    }

    this.analysisRunning = false;

    console.log("ThrowIt analysis reset.");

    return true;
  },

  // =====================================
  // VALID FRAME FILTERING
  // =====================================

  getValidFrames(frames) {
    if (!Array.isArray(frames)) {
      return [];
    }

    return frames
      .filter(frame => {
        const arm = frame.arm;

        if (!arm) {
          return false;
        }

        const angle = arm.elbowAngle;
        const confidence = arm.confidence;

        return (
          typeof angle === "number" &&
          Number.isFinite(angle) &&
          angle >= 30 &&
          angle <= 175 &&
          (
            typeof confidence !== "number" ||
            confidence >= this.minimumConfidence
          )
        );
      })
      .sort((a, b) => a.time - b.time);
  },

  // =====================================
  // GENERAL STATISTICS
  // =====================================

  calculateStatistics(frames) {
    const validFrames =
      this.getValidFrames(frames);

    if (!validFrames.length) {
      return null;
    }

    const angles = validFrames.map(
      frame => frame.arm.elbowAngle
    );

    const average = angles.reduce(
      (sum, value) => sum + value,
      0
    ) / angles.length;

    const minimum = Math.min(...angles);
    const maximum = Math.max(...angles);

    const angleRange = maximum - minimum;

    const averageValue = key => {
      const values = validFrames
        .map(frame => frame.arm[key])
        .filter(value =>
          typeof value === "number" &&
          Number.isFinite(value)
        );

      if (!values.length) {
        return null;
      }

      return values.reduce(
        (sum, value) => sum + value,
        0
      ) / values.length;
    };

    const rangeValue = key => {
      const values = validFrames
        .map(frame => frame.arm[key])
        .filter(value =>
          typeof value === "number" &&
          Number.isFinite(value)
        );

      if (!values.length) {
        return null;
      }

      return Math.max(...values) - Math.min(...values);
    };

    const confidenceValues = validFrames
      .map(frame => frame.arm.confidence)
      .filter(value =>
        typeof value === "number" &&
        Number.isFinite(value)
      );

    const averageConfidence =
      confidenceValues.length
        ? Math.round(
            confidenceValues.reduce(
              (sum, value) => sum + value,
              0
            ) / confidenceValues.length
          )
        : null;

    const smoothed =
      this.smoothAngles(validFrames, 3);

    let totalChange = 0;
    let largeChanges = 0;
    let changeCount = 0;

    for (let i = 1; i < smoothed.length; i++) {
      const difference = Math.abs(
        smoothed[i].smoothedAngle -
        smoothed[i - 1].smoothedAngle
      );

      totalChange += difference;
      changeCount++;

      if (difference > 12) {
        largeChanges++;
      }
    }

    return {
      samples: angles.length,

      averageAngle: Math.round(average),

      minimumAngle: minimum,

      maximumAngle: maximum,

      angleRange: angleRange,

      averageConfidence: averageConfidence,

      averageShoulderAngle:
        averageValue("shoulderAngle") === null
          ? null
          : Math.round(
              averageValue("shoulderAngle")
            ),

      shoulderAngleRange:
        rangeValue("shoulderAngle"),

      averageArmExtension:
        averageValue("armExtension"),

      armExtensionRange:
        rangeValue("armExtension"),

      averageChange:
        changeCount
          ? totalChange / changeCount
          : 0,

      largeChanges: largeChanges,

      duration:
        validFrames[validFrames.length - 1].time -
        validFrames[0].time
    };
  },

  // =====================================
  // SMOOTH MOVEMENT DATA
  // =====================================

  smoothAngles(samples, windowSize = 3) {
    return samples.map((sample, index) => {
      const start = Math.max(
        0,
        index - Math.floor(windowSize / 2)
      );

      const end = Math.min(
        samples.length,
        index + Math.ceil(windowSize / 2)
      );

      const nearby = samples.slice(start, end);

      const average = nearby.reduce(
        (sum, item) =>
          sum + item.arm.elbowAngle,
        0
      ) / nearby.length;

      return {
        ...sample,
        smoothedAngle: average
      };
    });
  },

  // =====================================
  // MOVEMENT PHASE DETECTION
  // =====================================

  detectThrowPhases(frames) {
    const validFrames =
      this.getValidFrames(frames);

    if (validFrames.length < 3) {
      return {
        available: false,
        message: "More valid video frames are needed.",
        phases: []
      };
    }

    const samples =
      this.smoothAngles(validFrames, 3);

    const movements = [];

    for (let i = 1; i < samples.length; i++) {
      const previous = samples[i - 1];
      const current = samples[i];

      if (current.time <= previous.time) {
        continue;
      }

      const angleChange =
        current.smoothedAngle -
        previous.smoothedAngle;

      let movement = "stable";

      if (angleChange > 3) {
        movement = "angle-increasing";
      } else if (angleChange < -3) {
        movement = "angle-decreasing";
      }

      movements.push({
        start: previous.time,
        end: current.time,
        movement: movement,
        angleChange: angleChange
      });
    }

    if (!movements.length) {
      return {
        available: false,
        message: "Not enough movement data.",
        phases: []
      };
    }

    const phases = [];

    movements.forEach(item => {
      const last = phases[phases.length - 1];

      if (last && last.movement === item.movement) {
        last.end = item.end;
        last.samples++;
        last.totalAngleChange += item.angleChange;
      } else {
        phases.push({
          movement: item.movement,
          start: item.start,
          end: item.end,
          samples: 1,
          totalAngleChange: item.angleChange
        });
      }
    });

    return {
      available: true,
      message: "Arm movement patterns detected.",
      phases: phases
    };
  },

  // =====================================
  // COMPLETE ANALYSIS
  // =====================================

  analyzeResults() {
    if (!this.initialized) {
      return null;
    }

    const results =
      window.ThrowItVideoAnalysis.getAnalysisResults();

    const sideStatistics =
      this.calculateStatistics(results.side);

    const frontStatistics =
      this.calculateStatistics(results.front);

    return {
      side: sideStatistics,

      front: frontStatistics,

      phases: {
        side: this.detectThrowPhases(results.side),
        front: this.detectThrowPhases(results.front)
      },

      totalFrames:
        results.totalSideFrames +
        results.totalFrontFrames,

      status: "completed"
    };
  },

  // =====================================
  // AI COACH FEEDBACK
  // =====================================

  getFeedback() {
    const analysis = this.analyzeResults();

    if (!analysis) {
      return {
        message: "Analysis is not available yet.",
        strengths: [],
        improvements: [
          "Complete a video analysis first."
        ],
        exercise: "Record three throws from the side.",
        statistics: null
      };
    }

    // Prefer side view, but allow front view.

    const stats =
      analysis.side || analysis.front;

    if (!stats || stats.samples < 10) {
      return {
        message:
          "Not enough reliable movement data was detected.",

        strengths: [],

        improvements: [
          "Keep your entire throwing arm visible.",
          "Use good lighting and keep the camera still."
        ],

        exercise:
          "Record three throws with your shoulder, elbow and wrist visible.",

        statistics: analysis
      };
    }

    const strengths = [];
    const improvements = [];

    // =====================================
    // TRACKING QUALITY
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence >= 80
    ) {
      strengths.push(
        "Your throwing arm was tracked clearly during much of the recording."
      );
    }

    if (stats.samples >= 100) {
      strengths.push(
        "The recording provided plenty of usable movement data."
      );
    }

    // =====================================
    // ELBOW MOVEMENT
    // =====================================

    if (stats.angleRange > 65) {
      improvements.push(
        "Your elbow angle changed considerably during the recording. Compare individual throws to see whether this movement is repeatable."
      );
    }

    if (stats.angleRange < 15) {
      improvements.push(
        "Very little elbow movement was detected. Check that the recording captures your complete throwing movement."
      );
    }

    // =====================================
    // SHOULDER MEASUREMENTS
    // =====================================

    if (
      stats.shoulderAngleRange !== null &&
      stats.shoulderAngleRange > 55
    ) {
      improvements.push(
        "Your shoulder-to-arm angle changed during the recording. Review the video to check whether your shoulder moves during the throw."
      );
    }

    // =====================================
    // TRACKING QUALITY FEEDBACK
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 75
    ) {
      improvements.push(
        "Improve your recording setup. Keep your entire throwing arm visible and use better lighting."
      );
    }

    // =====================================
    // DEFAULT FEEDBACK
    // =====================================

    if (!strengths.length) {
      strengths.push(
        "Your throwing arm was successfully tracked during the analysis."
      );
    }

    if (!improvements.length) {
      improvements.push(
        "No clear movement issue was detected from this recording. Compare several throws before drawing conclusions about your technique."
      );
    }

    // =====================================
    // PERSONALIZED EXERCISE
    // =====================================

    let exercise =
      "Make five throws. Return to the same starting position before each throw. Focus on a controlled and repeatable movement.";

    if (stats.angleRange > 65) {
      exercise =
        "Make five slow practice throws. Start from the same arm position each time and review the video to see how your elbow moves.";
    }

    if (
      stats.shoulderAngleRange !== null &&
      stats.shoulderAngleRange > 55
    ) {
      exercise =
        "Make five controlled throws while recording from the side. Review your shoulder position during each throw.";
    }

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 75
    ) {
      exercise =
        "Record five throws again. Move the camera so your complete throwing arm is visible throughout the movement.";
    }

    return {
      message: "Your throwing analysis is complete.",

      strengths: strengths.slice(0, 2),

      improvements: improvements.slice(0, 2),

      exercise: exercise,

      statistics: analysis
    };
  },

  // =====================================
  // DISPLAY AI COACH RESULTS
  // =====================================

  displayResults() {
    const feedback = this.getFeedback();

    if (!feedback.statistics) {
      return false;
    }

    const panel =
      document.getElementById("throwItResults");

    if (!panel) {
      console.error("Results panel not found.");
      return false;
    }

    const phaseBox =
      document.getElementById("throwPhases");

    if (phaseBox) {
      phaseBox.textContent = "";
      phaseBox.hidden = true;
    }

    // Hide technical measurement elements.

    [
      "sideAverageAngle",
      "sideMinAngle",
      "sideMaxAngle",
      "sideFrameCount",
      "sideConfidence",
      "frontAverageAngle",
      "frontMinAngle",
      "frontMaxAngle",
      "frontFrameCount",
      "frontConfidence"
    ].forEach(id => {
      const element =
        document.getElementById(id);

      if (element && element.parentElement) {
        element.parentElement.hidden = true;
      }
    });

    // Display feedback.

    const feedbackBox =
      document.getElementById("throwFeedback");

    if (feedbackBox) {
      let text = "";

      text += "THROWIT AI COACH\n\n";

      text += "YOUR STRENGTHS\n\n";

      feedback.strengths.forEach(item => {
        text += "✓ " + item + "\n\n";
      });

      text += "WHAT YOU CAN IMPROVE\n\n";

      feedback.improvements.forEach(item => {
        text += "• " + item + "\n\n";
      });

      text += "YOUR TRAINING EXERCISE\n\n";

      text += feedback.exercise;

      feedbackBox.textContent = text;
    }

    panel.hidden = false;

    return true;
  }

};

console.log("ThrowIt AI Coach V2 loaded.");
