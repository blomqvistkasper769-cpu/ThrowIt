
/* =========================================
   THROWIT - ACCOUNT SYSTEM
   SUPABASE AUTHENTICATION
   ========================================= */

console.log("THROWIT AUTH LOADED");

(function () {
  "use strict";

  const REDIRECT_URL =
    "https://blomqvistkasper769-cpu.github.io/ThrowIt/";

  function getSupabase() {
    if (!window.throwItSupabase) {
      throw new Error("Supabase connection is missing.");
    }
    return window.throwItSupabase;
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function setLoginMessage(message, isError = false) {
    const element = getElement("loginMessage");
    if (!element) return;
    element.textContent = message;
    element.style.color = isError ? "#ff7777" : "#20d968";
  }

  function setProfileMessage(message, isError = false) {
    const element = getElement("profileMessage");
    if (!element) return;
    element.textContent = message;
    element.style.color = isError ? "#ff7777" : "#20d968";
  }

  function updateProfile(user) {
    const nameElement = getElement("profilePlayerName");
    const emailElement = getElement("profilePlayerEmail");
    const statusElement = getElement("profileAccountStatus");

    if (!nameElement || !emailElement || !statusElement) return;

    if (!user) {
      nameElement.textContent = "Guest Player";
      emailElement.textContent = "Not logged in";
      statusElement.textContent = "Guest";
      return;
    }

    const playerName =
      user.user_metadata?.player_name ||
      user.email?.split("@")[0] ||
      "Player";

    nameElement.textContent = playerName;
    emailElement.textContent = user.email || "No email";
    statusElement.textContent = "Online account";
  }

  function getLoginValues() {
    return {
      name: getElement("loginName")?.value.trim() || "",
      email: getElement("loginEmail")?.value.trim() || "",
      password: getElement("loginPassword")?.value || ""
    };
  }

  function validateCredentials(email, password) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginMessage("Please enter a valid email address.", true);
      return false;
    }

    if (!password || password.length < 6) {
      setLoginMessage("Password must contain at least 6 characters.", true);
      return false;
    }

    return true;
  }

  /* CREATE ACCOUNT */

  window.throwItRegister = async function () {
    const { name, email, password } = getLoginValues();

    if (!name) {
      setLoginMessage("Please enter your player name.", true);
      return;
    }

    if (!validateCredentials(email, password)) return;

    setLoginMessage("Creating your account...");

    try {
      const supabase = getSupabase();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            player_name: name
          },
          emailRedirectTo: REDIRECT_URL
        }
      });

      if (error) throw error;

      if (data.session) {
        updateProfile(data.user);
        setLoginMessage("Account created successfully!");
        window.showPage("profile");
      } else {
        setLoginMessage(
          "Account created! Check your email to confirm your account."
        );
      }
    } catch (error) {
      console.error("Registration error:", error);
      setLoginMessage(error.message || "Could not create account.", true);
    }
  };

  /* RESEND CONFIRMATION EMAIL */

  window.throwItResendConfirmation = async function () {
    const { email } = getLoginValues();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginMessage("Enter your email address first.", true);
      return;
    }

    setLoginMessage("Sending a new confirmation email...");

    try {
      const supabase = getSupabase();

      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: REDIRECT_URL
        }
      });

      if (error) throw error;

      setLoginMessage(
        "A new confirmation email has been sent. Check your inbox."
      );
    } catch (error) {
      console.error("Resend confirmation error:", error);
      setLoginMessage(
        error.message || "Could not send confirmation email.",
        true
      );
    }
  };

  /* LOG IN */

  window.throwItLogin = async function () {
    const { email, password } = getLoginValues();

    if (!validateCredentials(email, password)) return;

    setLoginMessage("Logging in...");

    try {
      const supabase = getSupabase();

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      updateProfile(data.user);
      setLoginMessage("Login successful!");
      window.showPage("profile");
    } catch (error) {
      console.error("Login error:", error);
      setLoginMessage(error.message || "Could not log in.", true);
    }
  };

  /* LOG OUT */

  window.throwItLogout = async function () {
    setProfileMessage("Logging out...");

    try {
      const supabase = getSupabase();

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      updateProfile(null);
      setProfileMessage("You have been logged out.");
      window.showPage("home");
    } catch (error) {
      console.error("Logout error:", error);
      setProfileMessage(error.message || "Could not log out.", true);
    }
  };

  /* INITIALIZE AUTH */

  window.throwItAuthInit = async function () {
    try {
      const supabase = getSupabase();

      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      updateProfile(data.session?.user || null);

      supabase.auth.onAuthStateChange((_event, session) => {
        updateProfile(session?.user || null);
      });

      console.log("ThrowIt account system ready.");
    } catch (error) {
      console.error("Auth initialization error:", error);
      updateProfile(null);
    }
  };

})();
