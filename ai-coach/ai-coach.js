
// THROWIT AI COACH
// Main Analysis Controller

console.log("ThrowIt AI Coach initialized.");

window.ThrowItAICoach = {

  initialized: false,
  armSide: "right",
  analysisRunning: false,

  initialize: async function() {
    console.log("Initializing ThrowIt AI Coach...");

    if (!window.ThrowItPoseDetection ||
        !window.ThrowItVideoAnalysis) {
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

    const videoStatus =
      window.ThrowItVideoAnalysis.getVideoStatus();

    return {
      status: "ready",
      videos: videoStatus,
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

  calculateStatistics: function(frames) {
    if (!frames || frames.length === 0) {
      return null;
    }

    const angles = frames
      .map(frame => frame.arm?.elbowAngle)
      .filter(angle =>
        typeof angle === "number" &&
        Number.isFinite(angle)
      );

    if (angles.length === 0) {
      return null;
    }

    const average =
      angles.reduce((sum, angle) => sum + angle, 0) /
      angles.length;

    const minimum = Math.min(...angles);
    const maximum = Math.max(...angles);

    return {
      samples: angles.length,
      averageAngle: Math.round(average),
      minimumAngle: minimum,
      maximumAngle: maximum,
      angleRange: maximum - minimum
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
        improvements: [],
        score: null
      };
    }

    const strengths = [];
    const improvements = [];

    if (analysis.side) {
      strengths.push(
        "Side-view elbow measurements collected."
      );
    }

    if (analysis.front) {
      strengths.push(
        "Front-view elbow measurements collected."
      );
    }

    if (!analysis.side || !analysis.front) {
      improvements.push(
        "More video measurements are needed from both views."
      );
    }

    return {
      message: "Throw measurements collected successfully.",
      strengths: strengths,
      improvements: improvements,
      statistics: analysis,
      score: null
    };
  }

};

