
// =====================================
// THROWIT AI COACH
// Movement Analysis and Feedback System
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

    return {
      samples: angles.length,
      averageAngle: Math.round(average),
      minimumAngle: Math.min(...angles),
      maximumAngle: Math.max(...angles),
      angleRange: Math.max(...angles) - Math.min(...angles),
      averageConfidence: averageConfidence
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

    const sidePhases =
      this.detectThrowPhases(results.side);

    const frontPhases =
      this.detectThrowPhases(results.front);

    return {
      side: sideStatistics,
      front: frontStatistics,

      phases: {
        side: sidePhases,
        front: frontPhases
      },

      totalFrames:
        results.totalSideFrames +
        results.totalFrontFrames,

      status: "completed"
    };
  },

  getFeedback: function() {
    const analysis = this.analyzeResults();

    if (!analysis) {
      return {
        message: "Analysis is not available yet.",
        strengths: [],
        improvements: [
          "Complete a video analysis first."
        ],
        statistics: null
      };
    }

    const strengths = [];
    const improvements = [];

    const stats = analysis.side;

    // We focus on side view.
    // Front view is optional.

    if (!stats || stats.samples < 10) {
      improvements.push(
        "Try recording from the side with your throwing arm clearly visible."
      );

      improvements.push(
        "Make sure the lighting is good and your elbow and wrist can be seen."
      );

      return {
        message: "The video did not provide enough reliable movement data.",
        strengths: strengths,
        improvements: improvements,
        statistics: analysis
      };
    }

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence >= 80
    ) {
      strengths.push(
        "Your throwing arm was clearly visible during the analysis."
      );
    }

    if (
      stats.averageConfidence !== null &&
      stats.averageConfidence < 65
    ) {
      improvements.push(
        "Try to make your throwing arm easier to see by improving the camera angle and lighting."
      );
    }

    if (stats.angleRange >= 15 && stats.angleRange <= 65) {
      strengths.push(
        "Your elbow showed a noticeable range of movement during the throw."
      );
    }

    if (stats.angleRange > 65) {
      improvements.push(
        "Your elbow movement varied a lot during the recording. Try to make your throwing motion more consistent."
      );
    }

    if (stats.angleRange < 15) {
      improvements.push(
        "The analysis detected very little elbow movement. Make sure the full throwing motion is visible in the video."
      );
    }

    if (stats.samples >= 100) {
      strengths.push(
        "The video provided plenty of usable movement information."
      );
    }

    if (strengths.length === 0) {
      strengths.push(
        "Your throwing arm could be tracked during the video."
      );
    }

    if (improvements.length === 0) {
      improvements.push(
        "Keep practising and aim for a repeatable throwing movement."
      );
    }

    return {
      message: "Your throwing analysis is complete.",
      strengths: strengths,
      improvements: improvements,
      statistics: analysis
    };
  },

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

    // Hide the technical movement information.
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
      const element = document.getElementById(id);

      if (element) {
        const container = element.parentElement;

        if (container) {
          container.hidden = true;
        }
      }
    });

    const feedbackBox =
      document.getElementById("throwFeedback");

    if (feedbackBox) {
      let feedbackText = "";

      feedbackText += "YOUR THROWING ANALYSIS\n\n";

      feedbackText += "WHAT YOU DID WELL\n\n";

      if (feedback.strengths.length === 0) {
        feedbackText +=
          "Not enough information to identify strengths yet.\n";
      } else {
        feedback.strengths.forEach(item => {
          feedbackText += "✓ " + item + "\n\n";
        });
      }

      feedbackText += "\nWHAT YOU CAN IMPROVE\n\n";

      if (feedback.improvements.length === 0) {
        feedbackText +=
          "Keep practising and working on consistency.\n";
      } else {
        feedback.improvements.forEach(item => {
          feedbackText += "• " + item + "\n\n";
        });
      }

      feedbackBox.textContent = feedbackText;
    }

    panel.hidden = false;

    return true;
  }

};

console.log("ThrowIt AI Coach module loaded.");
