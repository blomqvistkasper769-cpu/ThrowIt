
// THROWIT VIDEO ANALYSIS
// Improved Automatic Video Frame Analysis

console.log("ThrowIt Video Analysis initialized.");

window.ThrowItVideoAnalysis = {

  sideVideo: null,
  frontVideo: null,

  sideResults: [],
  frontResults: [],

  analysisCancelled: false,
  minimumConfidence: 50,

  initialize() {
    this.sideVideo = document.getElementById("sidePreview");
    this.frontVideo = document.getElementById("frontPreview");

    if (!this.sideVideo || !this.frontVideo) {
      console.error("ThrowIt: Videos not found.");
      return false;
    }

    console.log("Both video elements connected.");
    return true;
  },

  getVideoStatus() {
    return {
      sideReady: !!this.sideVideo &&
        this.sideVideo.readyState >= 2,

      frontReady: !!this.frontVideo &&
        this.frontVideo.readyState >= 2,

      sideDuration: this.sideVideo?.duration || 0,
      frontDuration: this.frontVideo?.duration || 0
    };
  },

  synchronizeVideos() {
    if (!this.sideVideo || !this.frontVideo) {
      return false;
    }

    this.frontVideo.currentTime = this.sideVideo.currentTime;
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

    const poseDetection = window.ThrowItPoseDetection;

    if (!poseDetection || !poseDetection.initialized) {
      console.error("Pose Detection is not ready.");
      return null;
    }

    const result = poseDetection.analyzePose(video, armSide);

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

    if (values.length === 0) {
      return 0;
    }

    const average =
      values.reduce((sum, value) => sum + value, 0) /
      values.length;

    return Math.round(average);
  },

  async waitForSeek(video, targetTime) {
    if (
      Math.abs(video.currentTime - targetTime) < 0.001
    ) {
      return true;
    }

    return new Promise((resolve) => {
      let finished = false;

      const complete = (success) => {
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
    if (!video || video.readyState < 2) {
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
          duration - 0.001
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
        success: true,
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
          Math.min(originalTime, duration - 0.001)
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
    this.resetResults();

    const status = this.getVideoStatus();

    if (mode === "full") {
      if (!status.sideReady || !status.frontReady) {
        return {
          success: false,
          message: "Both videos are required."
        };
      }

      const side = await this.analyzeVideo(
        this.sideVideo,
        "side",
        armSide
      );

      if (!side.success || side.cancelled) {
        return {
          success: false,
          side: side
        };
      }

      const front = await this.analyzeVideo(
        this.frontVideo,
        "front",
        armSide
      );

      return {
        success: front.success,
        side: side,
        front: front
      };
    }

    const video = status.sideReady
      ? this.sideVideo
      : this.frontVideo;

    const camera = status.sideReady
      ? "side"
      : "front";

    if (!video || video.readyState < 2) {
      return {
        success: false,
        message: "Please upload a video."
      };
    }

    const result = await this.analyzeVideo(
      video,
      camera,
      armSide
    );

    return {
      success: result.success,
      [camera]: result
    };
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
