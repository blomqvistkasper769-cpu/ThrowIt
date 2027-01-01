
// THROWIT VIDEO ANALYSIS
// Dual Camera Movement Analysis

console.log("ThrowIt Video Analysis initialized.");

window.ThrowItVideoAnalysis = {

  sideVideo: null,
  frontVideo: null,

  sideResults: [],
  frontResults: [],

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

  getAnalysisResults() {
    return {
      side: this.sideResults,
      front: this.frontResults,
      totalSideFrames: this.sideResults.length,
      totalFrontFrames: this.frontResults.length
    };
  }

};
