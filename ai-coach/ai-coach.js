
// =====================================
// THROWIT AI COACH V3
// Adaptive Dart Technique Analysis
// =====================================

console.log("ThrowIt AI Coach V3 initialized.");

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

    console.log("ThrowIt AI Coach V3 ready.");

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
        if (!frame || !frame.arm) {
          return false;
        }

        const angle = frame.arm.elbowAngle;
        const confidence = frame.arm.confidence;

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
  // AVERAGE
  // =====================================

  getAverage(values) {
    const valid = values.filter(value =>
      typeof value === "number" &&
      Number.isFinite(value)
    );

    if (!valid.length) {
      return null;
    }

    return valid.reduce(
      (sum, value) => sum + value,
      0
    ) / valid.length;
  },

  // =====================================
  // STANDARD DEVIATION
  // =====================================

  getStandardDeviation(values) {
    const valid = values.filter(value =>
      typeof value === "number" &&
      Number.isFinite(value)
    );

    if (valid.length < 2) {
      return null;
    }

    const average = this.getAverage(valid);

    const variance = this.getAverage(
      valid.map(value =>
        Math.pow(value - average, 2)
      )
    );

    return Math.sqrt(variance);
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

    const average = this.getAverage(angles);

    const minimum = Math.min(...angles);
    const maximum = Math.max(...angles);

    const angleRange = maximum - minimum;

    const getValues = key => {
      return validFrames
        .map(frame => frame.arm[key])
        .filter(value =>
          typeof value === "number" &&
          Number.isFinite(value)
        );
    };

    const averageValue = key =>
      this.getAverage(getValues(key));

    const rangeValue = key => {
      const values = getValues(key);

      if (!values.length) {
        return null;
      }

      return Math.max(...values) - Math.min(...values);
    };

    const confidenceValues =
      getValues("confidence");

    const averageConfidence =
      confidenceValues.length
        ? Math.round(
            this.getAverage(confidenceValues)
          )
        : null;

    const smoothed =
      this.smoothAngles(validFrames, 3);

    const angleChanges = [];

    let totalChange = 0;
    let largeChanges = 0;

    for (let i = 1; i < smoothed.length; i++) {
      const difference =
        smoothed[i].smoothedAngle -
        smoothed[i - 1].smoothedAngle;

      const absoluteDifference =
        Math.abs(difference);

      angleChanges.push(absoluteDifference);

      totalChange += absoluteDifference;

      if (absoluteDifference > 12) {
        largeChanges++;
      }
    }

    const averageChange =
      angleChanges.length
        ? totalChange / angleChanges.length
        : 0;

    const largeChangeRate =
      angleChanges.length
        ? largeChanges / angleChanges.length * 100
        : 0;

    const timeDifferences = [];

    for (let i = 1; i < validFrames.length; i++) {
      const difference =
        validFrames[i].time -
        validFrames[i - 1].time;

      if (
        typeof difference === "number" &&
        Number.isFinite(difference) &&
        difference > 0
      ) {
        timeDifferences.push(difference);
      }
    }

    return {
      samples: validFrames.length,

      averageAngle: Math.round(average),

      minimumAngle: minimum,

      maximumAngle: maximum,

      angleRange: angleRange,

      angleStandardDeviation:
        this.getStandardDeviation(angles),

      averageConfidence: averageConfidence,

      averageShoulderAngle:
        averageValue("shoulderAngle") === null
          ? null
          : Math.round(
              averageValue("shoulderAngle")
            ),

      shoulderAngleRange:
        rangeValue("shoulderAngle"),

      shoulderAngleStandardDeviation:
        this.getStandardDeviation(
          getValues("shoulderAngle")
        ),

      averageArmExtension:
        averageValue("armExtension"),

      armExtensionRange:
        rangeValue("armExtension"),

      averageChange: averageChange,

      changeStandardDeviation:
        this.getStandardDeviation(angleChanges),

      largeChanges: largeChanges,

      largeChangeRate: largeChangeRate,

      averageFrameInterval:
        this.getAverage(timeDifferences),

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

      const average = this.getAverage(
        nearby.map(item => item.arm.elbowAngle)
      );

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
  // SELECT BEST CAMERA VIEW
  // =====================================

  selectBestView(side, front) {
    const views = [
      { name: "side", stats: side },
      { name: "front", stats: front }
    ].filter(view =>
      view.stats &&
      view.stats.samples >= 10
    );

    if (!views.length) {
      return null;
    }

    const score = stats => {
      const confidence =
        stats.averageConfidence === null
          ? 50
          : stats.averageConfidence;

      return (
        Math.min(stats.samples, 200) * 0.3 +
        confidence * 0.7
      );
    };

    views.sort((a, b) =>
      score(b.stats) - score(a.stats)
    );

    return views[0];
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

    const bestView =
      this.selectBestView(
        sideStatistics,
        frontStatistics
      );

    return {
      side: sideStatistics,

      front: frontStatistics,

      bestView: bestView
        ? bestView.name
        : null,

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

    const selectedView =
      this.selectBestView(
        analysis.side,
        analysis.front
      );

    const stats =
      selectedView ? selectedView.stats : null;

    if (!stats) {
      return {
        message:
          "Not enough reliable movement data was detected.",

        strengths: [],

        improvements: [
          "Keep your entire throwing arm visible.",
          "Use good lighting and keep the camera still.",
          "Try recording from the side or front."
        ],

        exercise:
          "Record five throws with your shoulder, elbow and wrist visible.",

        statistics: analysis
      };
    }

    const strengths = [];
    const improvements = [];

    let exercise =
      "Make five controlled throws. Return to the same starting position before each throw. Compare the movements in the recordings.";

    // =====================================
    // TRACKING QUALITY
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence >= 85
    ) {
      strengths.push(
        "The camera tracked your throwing arm clearly during this recording."
      );
    } else if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 70
    ) {
      improvements.push(
        "Some parts of your arm were difficult for the camera to track. Improve the lighting and camera position."
      );
    }

    if (stats.samples >= 100) {
      strengths.push(
        "The recording contained a large amount of usable movement data."
      );
    }

    // =====================================
    // ELBOW MOVEMENT RANGE
    // =====================================

    if (stats.angleRange > 65) {
      improvements.push(
        "A large elbow-angle range was detected. Review whether the movement is consistent across individual throws."
      );

      exercise =
        "Practise five slow throws. Pause at your starting position, then perform the throwing movement while keeping the video recording.";
    } else if (stats.angleRange < 15) {
      improvements.push(
        "Very little elbow-angle change was detected. Check that the complete throwing movement is visible in the recording."
      );

      exercise =
        "Record five throws from the side. Make sure the camera can see your shoulder, elbow and wrist throughout each throw.";
    } else {
      strengths.push(
        "The recording showed a measurable change in elbow angle during the throwing movement."
      );
    }

    // =====================================
    // ELBOW MOVEMENT VARIATION
    // =====================================

    if (
      stats.angleStandardDeviation !== null &&
      stats.angleStandardDeviation > 25
    ) {
      improvements.push(
        "Your elbow angle varied considerably across the recorded frames. Compare the individual throws to investigate this variation."
      );

      exercise =
        "Practise five throws using the same starting position. Record each throw and compare the elbow movement.";
    } else if (
      stats.angleStandardDeviation !== null &&
      stats.angleStandardDeviation < 8 &&
      stats.angleRange > 15
    ) {
      strengths.push(
        "The elbow-angle measurements were relatively concentrated around their average during this recording."
      );
    }

    // =====================================
    // SHOULDER MOVEMENT
    // =====================================

    if (
      stats.shoulderAngleRange !== null &&
      stats.shoulderAngleRange > 55
    ) {
      improvements.push(
        "The measured shoulder-to-arm angle changed considerably. Review the video to see whether your shoulder moves during the throw."
      );

      exercise =
        "Record five slow throws from the side. Pay attention to your shoulder position and compare it between throws.";
    } else if (
      stats.shoulderAngleRange !== null &&
      stats.shoulderAngleRange < 15
    ) {
      strengths.push(
        "The measured shoulder-to-arm angle remained within a relatively narrow range."
      );
    }

    // =====================================
    // MOVEMENT CHANGES
    // =====================================

    if (stats.averageChange > 8) {
      improvements.push(
        "The measured elbow angle changed noticeably between nearby frames. Review the video to check whether the movement is smooth."
      );

      exercise =
        "Make five slow, controlled throws. Focus on a consistent movement rather than throwing harder.";
    } else if (
      stats.averageChange !== null &&
      stats.averageChange < 2 &&
      stats.samples >= 20
    ) {
      improvements.push(
        "Very little angle change was measured between nearby frames. Check whether the recording captures the actual throw."
      );
    }

    // =====================================
    // SUDDEN MOVEMENT CHANGES
    // =====================================

    if (stats.largeChangeRate > 20) {
      improvements.push(
        "Several relatively large angle changes were detected between frames. Check the recording for sudden movements or tracking errors."
      );

      exercise =
        "Record five throws at a slower pace. Compare the movement frame by frame to identify sudden changes.";
    }

    // =====================================
    // RECORDING QUALITY
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 75
    ) {
      exercise =
        "Record five throws again. Keep your complete throwing arm visible and make sure the lighting is good.";
    }

    // =====================================
    // DEFAULT FEEDBACK
    // =====================================

    if (!strengths.length) {
      strengths.push(
        "Your throwing arm was successfully detected and movement measurements were collected."
      );
    }

    if (!improvements.length) {
      improvements.push(
        "No clear movement issue was detected by these measurements. Compare several separate throws before drawing conclusions about your technique."
      );
    }

    // =====================================
    // ANALYSIS SUMMARY
    // =====================================

    const summary =
      "Analysis based on the " +
      selectedView.name +
      " camera view, using " +
      stats.samples +
      " valid frames.";

    return {
      message: "Your throwing analysis is complete.",

      summary: summary,

      viewUsed: selectedView.name,

      strengths: strengths.slice(0, 3),

      improvements: improvements.slice(0, 3),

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

      if (feedback.summary) {
        text += feedback.summary + "\n\n";
      }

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

console.log("ThrowIt AI Coach V3 loaded.");
