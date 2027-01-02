
// =====================================
// THROWIT AI COACH
// Dart Technique Feedback System
// =====================================

console.log("ThrowIt AI Coach initialized.");

window.ThrowItAICoach = {

  initialized: false,
  armSide: "right",
  analysisRunning: false,
  minimumConfidence: 50,

  initialize: async function() {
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

    console.log("ThrowIt AI Coach ready.");

    return true;
  },

  setArmSide: function(side) {
    if (side !== "left" && side !== "right") {
      return false;
    }

    this.armSide = side;
    return true;
  },

  analyze: function() {
    if (!this.initialized) {
      console.error("AI Coach is not initialized.");
      return null;
    }

    return {
      status: "ready",
      videos: window.ThrowItVideoAnalysis.getVideoStatus(),
      message: "Ready to analyze throwing technique."
    };
  },

  collectFrame: function() {
    if (!this.initialized) {
      return null;
    }

    const results =
      window.ThrowItVideoAnalysis.analyzeBothViews(
        this.armSide
      );

    window.ThrowItVideoAnalysis.saveFrameResults(results);

    return results;
  },

  resetAnalysis: function() {
    window.ThrowItVideoAnalysis.resetResults();

    this.analysisRunning = false;

    console.log("ThrowIt analysis reset.");

    return true;
  },

  getValidFrames: function(frames) {
    if (!Array.isArray(frames)) {
      return [];
    }

    return frames
      .filter(frame => {
        const angle = frame.arm?.elbowAngle;
        const confidence = frame.arm?.confidence;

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

  calculateStatistics: function(frames) {
    const validFrames = this.getValidFrames(frames);

    if (validFrames.length === 0) {
      return null;
    }

    const angles = validFrames.map(
      frame => frame.arm.elbowAngle
    );

    const average =
      angles.reduce((sum, angle) => sum + angle, 0) /
      angles.length;

    const confidenceValues = validFrames
      .map(frame => frame.arm.confidence)
      .filter(value =>
        typeof value === "number" &&
        Number.isFinite(value)
      );

    const averageConfidence =
      confidenceValues.length > 0
        ? Math.round(
            confidenceValues.reduce(
              (sum, value) => sum + value,
              0
            ) / confidenceValues.length
          )
        : null;

    const smoothed = this.smoothAngles(validFrames, 3);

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

    const averageChange =
      changeCount > 0
        ? totalChange / changeCount
        : 0;

    return {
      samples: angles.length,
      averageAngle: Math.round(average),
      minimumAngle: Math.min(...angles),
      maximumAngle: Math.max(...angles),
      angleRange: Math.max(...angles) - Math.min(...angles),
      averageConfidence: averageConfidence,
      averageChange: averageChange,
      largeChanges: largeChanges
    };
  },

  smoothAngles: function(samples, windowSize = 3) {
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

      const average =
        nearby.reduce(
          (sum, item) => sum + item.arm.elbowAngle,
          0
        ) / nearby.length;

      return {
        ...sample,
        smoothedAngle: average
      };
    });
  },

  detectThrowPhases: function(frames) {
    const validFrames = this.getValidFrames(frames);

    if (validFrames.length < 3) {
      return {
        available: false,
        message: "More valid video frames are needed.",
        phases: []
      };
    }

    const samples = this.smoothAngles(validFrames, 3);

    const movements = [];

    for (let i = 1; i < samples.length; i++) {
      const previous = samples[i - 1];
      const current = samples[i];

      const timeDifference =
        current.time - previous.time;

      if (timeDifference <= 0) {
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
        angleChange: Math.round(angleChange)
      });
    }

    if (movements.length === 0) {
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

  analyzeResults: function() {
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
  // NEW AI COACH FEEDBACK
  // =====================================

  getFeedback: function() {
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

    const strengths = [];
    const improvements = [];

    const stats = analysis.side;

    if (!stats || stats.samples < 10) {
      return {
        message: "Not enough reliable movement data was detected.",
        strengths: [],
        improvements: [
          "Record from the side with your entire throwing arm visible.",
          "Keep the camera still and use good lighting."
        ],
        exercise: "Record three throws with your shoulder, elbow and wrist visible.",
        statistics: analysis
      };
    }

    // =====================================
    // STRENGTHS - MAXIMUM 2
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence >= 80
    ) {
      strengths.push(
        "Your arm was tracked clearly during much of the recording."
      );
    }

    if (stats.samples >= 100) {
      strengths.push(
        "The analysis collected plenty of usable movement data."
      );
    }

    if (strengths.length === 0) {
      strengths.push(
        "Your throwing arm could be tracked during the analysis."
      );
    }

    // =====================================
    // IMPROVEMENTS - MAXIMUM 2
    // =====================================

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 75
    ) {
      improvements.push(
        "Improve your recording setup. Keep your entire throwing arm visible and use good lighting."
      );
    }

    if (stats.angleRange > 65) {
      improvements.push(
        "Your elbow angle varied considerably during the recording. Compare your throws and look for differences in your arm position."
      );
    } else if (stats.angleRange < 15) {
      improvements.push(
        "Very little elbow movement was detected. Make sure the video captures your complete throwing movement."
      );
    }

    if (
      improvements.length === 0 &&
      stats.largeChanges >= 3 &&
      stats.samples >= 20
    ) {
      improvements.push(
        "Changes in elbow angle were detected. Try to make your throwing movement more controlled."
      );
    }

    if (improvements.length === 0) {
      improvements.push(
        "Keep working on repeating the same starting position for each throw."
      );
    }

    // =====================================
    // ONE PERSONALIZED TRAINING EXERCISE
    // =====================================

    let exercise =
      "Make five throws. Focus on using the same starting position each time and hold your arm naturally towards the target after releasing the dart.";

    if (stats.angleRange > 65) {
      exercise =
        "Make five slow throws. Before each throw, return to the same starting position. Focus on making the movement feel repeatable.";
    } else if (stats.angleRange < 15) {
      exercise =
        "Record five throws from the side. Make sure your full arm movement is visible, from preparation to follow-through.";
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

  displayResults: function() {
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

    // Hide technical movement information.

    const phaseBox =
      document.getElementById("throwPhases");

    if (phaseBox) {
      phaseBox.textContent = "";
      phaseBox.hidden = true;
    }

    // Hide technical measurements.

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
      const element = document.getElementById(id);

      if (element && element.parentElement) {
        element.parentElement.hidden = true;
      }
    });

    // Display coach feedback.

    const feedbackBox =
      document.getElementById("throwFeedback");

    if (feedbackBox) {
      let feedbackText = "";

      feedbackText +=
        "THROWIT AI COACH\n\n";

      feedbackText +=
        "YOUR STRENGTHS\n\n";

      feedback.strengths.forEach(item => {
        feedbackText += "✓ " + item + "\n\n";
      });

      feedbackText +=
        "WHAT YOU CAN IMPROVE\n\n";

      feedback.improvements.forEach(item => {
        feedbackText += "• " + item + "\n\n";
      });

      feedbackText +=
        "YOUR TRAINING EXERCISE\n\n";

      feedbackText +=
        feedback.exercise;

      feedbackBox.textContent = feedbackText;
    }

    panel.hidden = false;

    return true;
  }

};

console.log("ThrowIt AI Coach module loaded - NEW FEEDBACK VERSION.");
