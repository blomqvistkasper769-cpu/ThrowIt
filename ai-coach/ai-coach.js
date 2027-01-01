
// THROWIT AI COACH
// Movement Analysis and Feedback System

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

      const velocity =
        angleChange / timeDifference;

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
        angleChange: Math.round(angleChange),
        velocity: Math.round(velocity)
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

        last.maxVelocity = Math.max(
          last.maxVelocity,
          Math.abs(item.velocity)
        );
      } else {
        phases.push({
          movement: item.movement,
          start: item.start,
          end: item.end,
          samples: 1,
          totalAngleChange: item.angleChange,
          maxVelocity: Math.abs(item.velocity)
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
        statistics: null,
        score: null
      };
    }

    const strengths = [];
    const improvements = [];

    function evaluateView(name, stats) {
      if (!stats) {
        improvements.push(
          name + ": No reliable arm measurements were collected."
        );
        return;
      }

      if (stats.samples >= 20) {
        strengths.push(
          name + ": Good amount of movement data collected."
        );
      } else {
        improvements.push(
          name + ": More video frames would improve the analysis."
        );
      }

      if (stats.averageConfidence !== null) {
        if (stats.averageConfidence >= 80) {
          strengths.push(
            name + ": High pose tracking confidence (" +
            stats.averageConfidence + "%)."
          );
        } else if (stats.averageConfidence < 65) {
          improvements.push(
            name + ": Tracking confidence is low. Improve lighting and camera positioning."
          );
        }
      }

      if (stats.angleRange <= 10) {
        strengths.push(
          name + ": Elbow angle remained relatively stable."
        );
      } else if (stats.angleRange >= 45) {
        strengths.push(
          name + ": A noticeable change in elbow angle was detected."
        );
      } else {
        strengths.push(
          name + ": Moderate elbow movement was detected."
        );
      }
    }

    evaluateView("Side view", analysis.side);
    evaluateView("Front view", analysis.front);

    if (
      analysis.phases.side.available ||
      analysis.phases.front.available
    ) {
      strengths.push(
        "Arm movement patterns were detected in the video."
      );
    } else {
      improvements.push(
        "More valid frames are needed to identify arm movement patterns."
      );
    }

    if (!analysis.side && !analysis.front) {
      improvements.push(
        "Try recording with your throwing arm clearly visible."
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

    const panel =
      document.getElementById("throwItResults");

    if (!panel) {
      console.error("Results panel not found.");
      return false;
    }

    function showStatistics(prefix, stats) {
      const average =
        document.getElementById(prefix + "AverageAngle");

      const minimum =
        document.getElementById(prefix + "MinAngle");

      const maximum =
        document.getElementById(prefix + "MaxAngle");

      const frames =
        document.getElementById(prefix + "FrameCount");

      const confidence =
        document.getElementById(prefix + "Confidence");

      if (average) {
        average.textContent =
          stats ? stats.averageAngle + "°" : "--°";
      }

      if (minimum) {
        minimum.textContent =
          stats ? stats.minimumAngle : "--";
      }

      if (maximum) {
        maximum.textContent =
          stats ? stats.maximumAngle : "--";
      }

      if (frames) {
        frames.textContent =
          stats ? stats.samples : "0";
      }

      if (confidence) {
        confidence.textContent =
          stats && stats.averageConfidence !== null
            ? stats.averageConfidence + "%"
            : "--%";
      }
    }

    showStatistics("side", analysis.side);
    showStatistics("front", analysis.front);

    const phaseBox =
      document.getElementById("throwPhases");

    if (phaseBox) {
      let phaseText = "";

      ["side", "front"].forEach(camera => {
        const result = analysis.phases[camera];

        phaseText +=
          camera.toUpperCase() + " CAMERA\n";

        if (!result.available) {
          phaseText +=
            result.message + "\n\n";
          return;
        }

        result.phases.forEach((phase, index) => {
          let movement = "Arm angle stable";

          if (phase.movement === "angle-increasing") {
            movement = "Elbow extending";
          }

          if (phase.movement === "angle-decreasing") {
            movement = "Elbow flexing";
          }

          phaseText +=
            "Movement " + (index + 1) + ": " +
            movement + "\n";

          phaseText +=
            "Time: " +
            phase.start.toFixed(2) +
            "s - " +
            phase.end.toFixed(2) +
            "s\n";

          phaseText +=
            "Angle change: " +
            phase.totalAngleChange +
            " degrees\n";

          phaseText +=
            "Maximum movement speed: " +
            phase.maxVelocity +
            " degrees/second\n\n";
        });
      });

      phaseBox.textContent = phaseText;
    }

    const feedbackBox =
      document.getElementById("throwFeedback");

    if (feedbackBox) {
      let feedbackText =
        "THROWIT COACH ANALYSIS\n\n";

      feedbackText +=
        feedback.message + "\n\n";

      feedbackText += "STRENGTHS\n";

      if (feedback.strengths.length === 0) {
        feedbackText +=
          "No clear strengths identified yet.\n";
      } else {
        feedback.strengths.forEach(item => {
          feedbackText += "✓ " + item + "\n";
        });
      }

      feedbackText += "\nAREAS TO IMPROVE\n";

      if (feedback.improvements.length === 0) {
        feedbackText +=
          "No specific improvements identified.\n";
      } else {
        feedback.improvements.forEach(item => {
          feedbackText += "• " + item + "\n";
        });
      }

      feedbackBox.textContent = feedbackText;
    }

    panel.hidden = false;

    return true;
  }

};

console.log("ThrowIt AI Coach module loaded.");
