// THROWIT VIDEO ANALYSIS

console.log("ThrowIt Video Analysis initialized.");

window.ThrowItVideoAnalysis = {

  sideVideo: null,
  frontVideo: null,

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
  }

};