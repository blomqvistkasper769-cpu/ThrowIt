// THROWIT AI COACH
// Main analysis controller

console.log("ThrowIt AI Coach initialized.");

window.ThrowItAICoach = {

  initialized: false,

  initialize() {
    console.log("Initializing ThrowIt AI Coach...");

    const videoReady = window.ThrowItVideoAnalysis?.initialize();

    if (!videoReady) {
      console.error("Video analysis could not initialize.");
      return false;
    }

    this.initialized = true;

    console.log("ThrowIt AI Coach ready.");

    return true;
  },

  analyze() {
    if (!this.initialized) {
      console.error("AI Coach is not initialized.");
      return null;
    }

    const videoStatus =
      window.ThrowItVideoAnalysis.getVideoStatus();

    return {
      status: "preparing",
      videos: videoStatus,
      message: "Ready to collect dart throwing data."
    };
  },

  getFeedback() {
    return {
      strengths: [],
      improvements: [],
      exercises: [],
      score: null
    };
  }

};