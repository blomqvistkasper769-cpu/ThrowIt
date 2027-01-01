// THROWIT AI COACH
// Main Analysis Controller + Throw Phase Detection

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

    return {
      samples: angles.length,
      averageAngle: Math.round(average),
      minimumAngle: Math.min(...angles),
      maximumAngle: Math.max(...angles),
      angleRange: Math.max(...angles) - Math.min(...angles)
    };
  },

  detectThrowPhases: function(frames) {
    if (!frames || frames.length < 3) {
      return {
        available: false,
        message: "More video frames are needed.",
        phases: []
      };
    }

    const samples = frames
      .filter(frame =>
        typeof frame.arm?.elbowAngle === "number"
      )
      .sort((a, b) => a.time - b.time);

    if (samples.length < 3) {
      return {
        available: false,
        message: "Not enough valid arm measurements.",
        phases: []
      };
    }

    const movements = [];

    for (let i = 1; i < samples.length; i++) {
      const previous = samples[i - 1];
      const current = samples[i];

      const change =
        current.arm.elbowAngle -
        previous.arm.elbowAngle;

      let movement = "stable";

      if (change > 3) {
        movement = "angle-increasing";
      } else if (change < -3) {
        movement = "angle-decreasing";
      }

      movements.push({
        start: previous.time,
        end: current.time,
        movement: movement,
        angleChange: Math.round(change)
      });
    }

    const phases = [];

    movements.forEach(item => {
      const last = phases[phases.length - 1];

      if (last && last.movement === item.movement) {
        last.end = item.end;
        last.samples++;
      } else {
        phases.push({
          movement: item.movement,
          start: item.start,
          end: item.end,
          samples: 1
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

    if (
      !analysis.phases.side.available &&
      !analysis.phases.front.available
    ) {
      improvements.push(
        "More valid frames are needed to identify movement patterns."
      );
    }

    return {
      message: "Throw movement analysis completed.",
      strengths: strengths,
      improvements: improvements,
      statistics: analysis,
      score: null
    };
  },

  displayResults: function() {
    const feedback = this.getFeedback();

    if (!feedback.statistics) {
      return false;
    }

    const analysis = feedback.statistics;

    const panel = document.getElementById("throwItResults");

    if (!panel) {
      console.error("Results panel not found.");
      return false;
    }

    function showStatistics(prefix, stats) {
      const average = document.getElementById(prefix + "AverageAngle");
      const minimum = document.getElementById(prefix + "MinAngle");
      const maximum = document.getElementById(prefix + "MaxAngle");
      const frames = document.getElementById(prefix + "FrameCount");

      if (average) {
        average.textContent = stats ? stats.averageAngle + "°" : "--°";
      }

      if (minimum) {
        minimum.textContent = stats ? stats.minimumAngle : "--";
      }

      if (maximum) {
        maximum.textContent = stats ? stats.maximumAngle : "--";
      }

      if (frames) {
        frames.textContent = stats ? stats.samples : "0";
      }
    }

    showStatistics("side", analysis.side);
    showStatistics("front", analysis.front);

    const phaseBox = document.getElementById("throwPhases");

    if (phaseBox) {
      let phaseText = "";

      ["side", "front"].forEach(camera => {
        const result = analysis.phases[camera];

        phaseText += camera.toUpperCase() + " VIEW\n";

        if (!result.available) {
          phaseText += result.message + "\n\n";
          return;
        }

        result.phases.forEach(phase => {
          const movement = phase.movement
            .replace("angle-increasing", "Arm angle increasing")
            .replace("angle-decreasing", "Arm angle decreasing")
            .replace("stable", "Arm angle stable");

          phaseText +=
            movement +
            " (" + phase.start.toFixed(2) +
            "s - " + phase.end.toFixed(2) + "s)\n";
        });

        phaseText += "\n";
      });

      phaseBox.textContent = phaseText;
    }

    const feedbackBox = document.getElementById("throwFeedback");

    if (feedbackBox) {
      let feedbackText = feedback.message + "\n\n";

      feedback.strengths.forEach(item => {
        feedbackText += "✓ " + item + "\n";
      });

      feedback.improvements.forEach(item => {
        feedbackText += "\nImprovement: " + item;
      });

      feedbackBox.textContent = feedbackText;
    }

    panel.hidden = false;

    return true;
  }

};