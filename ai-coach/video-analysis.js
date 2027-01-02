
// =====================================
// THROWIT VIDEO ANALYSIS V2
// Automatic Multi-View Video Analysis
// =====================================

console.log("ThrowIt Video Analysis V2 initialized.");

window.ThrowItVideoAnalysis = {

  sideVideo: null,
  frontVideo: null,

  sideResults: [],
  frontResults: [],

  analysisCancelled: false,
  analysisRunning: false,
  minimumConfidence: 50,

  initialize() {
    this.sideVideo =
      document.getElementById("sidePreview");

    this.frontVideo =
      document.getElementById("frontPreview");

    if (!this.sideVideo && !this.frontVideo) {
      console.error("ThrowIt: No video elements found.");
      return false;
    }

    console.log("Video elements connected.");

    return true;
  },

  getVideoStatus() {
    return {
      sideReady: !!this.sideVideo &&
        this.sideVideo.readyState >= 2 &&
        Number.isFinite(this.sideVideo.duration),

      frontReady: !!this.frontVideo &&
        this.frontVideo.readyState >= 2 &&
        Number.isFinite(this.frontVideo.duration),

      sideDuration: this.sideVideo?.duration || 0,
      frontDuration: this.frontVideo?.duration || 0
    };
  },

  synchronizeVideos() {
    if (!this.sideVideo || !this.frontVideo) {
      return false;
    }

    this.frontVideo.currentTime =
      this.sideVideo.currentTime;

    return true;
  },

  getCurrentTime() {
    return {
      side: this.sideVideo?.currentTime || 0,
      front: this.frontVideo?.currentTime || 0
    };
  },

  analyzeFrame(video, camera, armSide = "right") {
    if (!video || video.readyState < 2) {
      return null;
    }

    const poseDetection =
      window.ThrowItPoseDetection;

    if (
      !poseDetection ||
      !poseDetection.initialized
    ) {
      return null;
    }

    const result =
      poseDetection.analyzePose(
        video,
        armSide
      );

    if (!result || !result.arm) {
      return null;
    }

    const confidence = result.arm.confidence;

    if (
      typeof confidence !== "number" ||
      confidence < this.minimumConfidence
    ) {
      return null;
    }

    return {
      camera: camera,
      time: video.currentTime,
      arm: result.arm,
      confidence: confidence
    };
  },

  analyzeBothViews(armSide = "right") {
    const side = this.analyzeFrame(
      this.sideVideo,
      "side",
      armSide
    );

    const front = this.analyzeFrame(
      this.frontVideo,
      "front",
      armSide
    );

    return {
      side: side,
      front: front,
      timestamp: this.getCurrentTime()
    };
  },

  resetResults() {
    this.sideResults = [];
    this.frontResults = [];

    this.analysisCancelled = false;
  },

  saveFrameResults(results) {
    if (!results) {
      return false;
    }

    if (results.side) {
      this.sideResults.push(results.side);
    }

    if (results.front) {
      this.frontResults.push(results.front);
    }

    return true;
  },

  getAverageConfidence(frames) {
    if (!frames || frames.length === 0) {
      return 0;
    }

    const values = frames
      .map(frame => frame.confidence)
      .filter(value =>
        typeof value === "number" &&
        Number.isFinite(value)
      );

    if (!values.length) {
      return 0;
    }

    return Math.round(
      values.reduce((sum, value) => sum + value, 0) /
      values.length
    );
  },

  async waitForSeek(video, targetTime) {
    if (
      Math.abs(video.currentTime - targetTime) < 0.001
    ) {
      return true;
    }

    return new Promise(resolve => {
      let finished = false;

      const complete = success => {
        if (finished) return;

        finished = true;

        clearTimeout(timeout);

        video.removeEventListener(
          "seeked",
          onSeeked
        );

        resolve(success);
      };

      const onSeeked = () => complete(true);

      const timeout = setTimeout(
        () => complete(false),
        5000
      );

      video.addEventListener(
        "seeked",
        onSeeked,
        { once: true }
      );

      try {
        video.currentTime = targetTime;
      } catch (error) {
        complete(false);
      }
    });
  },

  async analyzeVideo(
    video,
    camera,
    armSide = "right",
    interval = 0.1
  ) {
    if (
      !video ||
      video.readyState < 2
    ) {
      return {
        success: false,
        message: "Video is not ready."
      };
    }

    if (
      !Number.isFinite(video.duration) ||
      video.duration <= 0
    ) {
      return {
        success: false,
        message: "Video duration is unavailable."
      };
    }

    if (
      typeof interval !== "number" ||
      interval <= 0
    ) {
      return {
        success: false,
        message: "Invalid analysis interval."
      };
    }

    const originalTime = video.currentTime;
    const duration = video.duration;

    video.pause();

    const results = [];

    let framesChecked = 0;

    try {
      for (
        let time = 0;
        time < duration;
        time += interval
      ) {
        if (this.analysisCancelled) {
          break;
        }

        const targetTime = Math.min(
          time,
          Math.max(0, duration - 0.001)
        );

        const seeked = await this.waitForSeek(
          video,
          targetTime
        );

        if (!seeked) {
          console.warn("Could not seek to:", time);
          continue;
        }

        framesChecked++;

        const frame = this.analyzeFrame(
          video,
          camera,
          armSide
        );

        if (frame) {
          results.push(frame);
        }
      }

      if (camera === "side") {
        this.sideResults = results;
      } else if (camera === "front") {
        this.frontResults = results;
      }

      return {
        success: !this.analysisCancelled,
        cancelled: this.analysisCancelled,
        camera: camera,
        framesChecked: framesChecked,
        framesAnalyzed: results.length,
        averageConfidence:
          this.getAverageConfidence(results),
        duration: duration
      };

    } catch (error) {
      console.error("Video analysis failed:", error);

      return {
        success: false,
        message: error.message
      };

    } finally {
      try {
        await this.waitForSeek(
          video,
          Math.min(
            originalTime,
            Math.max(0, duration - 0.001)
          )
        );
      } catch (error) {
        console.warn("Could not restore video position.");
      }
    }
  },

  async analyzeUploadedVideos(
    mode = "full",
    armSide = "right"
  ) {
    if (this.analysisRunning) {
      return {
        success: false,
        message: "Analysis is already running."
      };
    }

    this.resetResults();

    this.analysisRunning = true;

    try {
      const status = this.getVideoStatus();

      const videos = [];

      if (status.sideReady) {
        videos.push({
          video: this.sideVideo,
          camera: "side"
        });
      }

      if (status.frontReady) {
        videos.push({
          video: this.frontVideo,
          camera: "front"
        });
      }

      if (!videos.length) {
        return {
          success: false,
          message: "Please upload a video first."
        };
      }

      if (mode !== "full") {
        const preferred = videos.find(
          item => item.camera === mode
        );

        const selected = preferred || videos[0];

        videos.length = 0;
        videos.push(selected);
      }

      const output = {
        success: true,
        side: null,
        front: null
      };

      for (const item of videos) {
        if (this.analysisCancelled) {
          break;
        }

        const result = await this.analyzeVideo(
          item.video,
          item.camera,
          armSide
        );

        output[item.camera] = result;

        if (!result.success) {
          output.success = false;
          break;
        }
      }

      output.cancelled = this.analysisCancelled;

      output.results = this.getAnalysisResults();

      if (
        !output.results.totalSideFrames &&
        !output.results.totalFrontFrames
      ) {
        output.success = false;
        output.message =
          "No reliable body movement was detected. Try improving the camera position and lighting.";
      }

      return output;

    } finally {
      this.analysisRunning = false;
    }
  },

  cancelAnalysis() {
    this.analysisCancelled = true;
  },

  getAnalysisResults() {
    return {
      side: this.sideResults,
      front: this.frontResults,

      totalSideFrames: this.sideResults.length,
      totalFrontFrames: this.frontResults.length,

      sideConfidence:
        this.getAverageConfidence(this.sideResults),

      frontConfidence:
        this.getAverageConfidence(this.frontResults)
    };
  }

};

console.log("ThrowIt Video Analysis V2 loaded.");
