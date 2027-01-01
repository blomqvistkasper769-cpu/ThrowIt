
// THROWIT VIDEO ANALYSIS
// Automatic Video Frame Analysis

console.log("ThrowIt Video Analysis initialized.");

window.ThrowItVideoAnalysis = {

  sideVideo: null,
  frontVideo: null,

  sideResults: [],
  frontResults: [],

  analysisCancelled: false,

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
      sideReady: this.sideVideo?.readyState >= 2,
      frontReady: this.frontVideo?.readyState >= 2,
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

    return {
      camera: camera,
      time: video.currentTime,
      arm: result.arm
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

  async waitForSeek(video, targetTime) {
    if (Math.abs(video.currentTime - targetTime) < 0.001) {
      return true;
    }

    return new Promise((resolve) => {
      let finished = false;

      const complete = (success) => {
        if (finished) return;
        finished = true;

        clearTimeout(timeout);
        video.removeEventListener("seeked", onSeeked);
        resolve(success);
      };

      const onSeeked = () => complete(true);

      const timeout = setTimeout(
        () => complete(false),
        5000
      );

      video.addEventListener("seeked", onSeeked, {
        once: true
      });

      video.currentTime = targetTime;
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

    if (!Number.isFinite(video.duration) ||
        video.duration <= 0) {
      return {
        success: false,
        message: "Video duration is unavailable."
      };
    }

    const originalTime = video.currentTime;
    video.pause();

    const results = [];
    const duration = video.duration;

    try {
      for (
        let time = 0;
        time < duration;
        time += interval
      ) {
        if (this.analysisCancelled) {
          break;
        }

        const seeked = await this.waitForSeek(
          video,
          Math.min(time, duration - 0.001)
        );

        if (!seeked) {
          console.warn("Could not seek to:", time);
          continue;
        }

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
        framesAnalyzed: results.length,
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
    this.analysisCancelled = false;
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
      totalFrontFrames: this.frontResults.length
    };
  }

};
