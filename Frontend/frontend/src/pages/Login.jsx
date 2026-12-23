"use strict";
import { useState } from "react";

const DEMO_USER = "admin";
const DEMO_PASS = "taskforge";
const KEY = "taskforge-signed-in";

export default function Login({ children }) {
  const [signedIn, setSignedIn] = useState(
    () => sessionStorage.getItem(KEY) === "yes"
  );
  const [mode, setMode] = useState("signin");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);

  if (signedIn) return <>{children}</>;

  const signIn = (e) => {
    e.preventDefault();
    if (user.trim() !== DEMO_USER || pass !== DEMO_PASS) {
      setError("Incorrect username or password.");
      return;
    }
    sessionStorage.setItem(KEY, "yes");
    setSignedIn(true);
  };

  const signUp = (e) => {
    e.preventDefault();
    if (pass.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }
    if (pass !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setError("Account registration is not connected yet. Please use Sign in for the demo.");
  };

  const changeMode = (next) => {
    setMode(next);
    setError("");
    setForgot(false);
  };

  return (
    <div className="login login-layout">
      <section className="login-welcome">
        <div className="welcome-content">
          <div className="welcome-logo">
            <span className="welcome-symbol">✦</span>
            TASKFORGE
          </div>

          <div className="welcome-copy">
            <span className="eyebrow">AUTONOMOUS AI WORKFORCE</span>
            <h1>Welcome to<br /><span>TaskForge.</span></h1>
            <p>
              Your intelligent command center for autonomous agents,
              automated workflows and reliable task execution.
            </p>
            <div className="welcome-points">
              <span>✦ Intelligent automation</span>
              <span>✦ Real-time monitoring</span>
              <span>✦ Reliable recovery</span>
            </div>
          </div>

          <div className="welcome-footer">
            BUILT FOR THE FUTURE OF WORK
          </div>
        </div>
        <div className="glow-orb orb-one" />
        <div className="glow-orb orb-two" />
        <div className="glow-orb orb-three" />
      </section>

      <section className="login-panel">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-icon">✦</span>
            <div>
              <h2>{forgot ? "Reset password" : mode === "signin" ? "Welcome back" : "Create account"}</h2>
              <p>
                {forgot
                  ? "Get help accessing your account."
                  : mode === "signin"
                  ? "Sign in to continue to your workspace."
                  : "Join your team on TaskForge."}
              </p>
            </div>
          </div>

          {!forgot && (
            <div className="auth-tabs">
              <button
                type="button"
                className={mode === "signin" ? "active" : ""}
                onClick={() => changeMode("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                className={mode === "signup" ? "active" : ""}
                onClick={() => changeMode("signup")}
              >
                Sign up
              </button>
            </div>
          )}

          {forgot ? (
            <div className="auth-form">
              <p className="auth-message">
                Password reset by email is not configured yet.
                Please contact your team administrator.
              </p>
              <button className="auth-submit" onClick={() => setForgot(false)}>
                Back to sign in →
              </button>
            </div>
          ) : mode === "signin" ? (
            <form className="auth-form" onSubmit={signIn}>
              <label>
                Username
                <input
                  value={user}
                  onChange={e => setUser(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={pass}
                  onChange={e => setPass(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <div className="forgot-row">
                <button type="button" className="auth-link" onClick={() => setForgot(true)}>
                  Forgot password?
                </button>
              </div>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit">
                Sign in <span>→</span>
              </button>
              <p className="auth-switch">
                Don't have an account?{" "}
                <button type="button" onClick={() => changeMode("signup")}>Create account</button>
              </p>
            </form>
          ) : (
            <form className="auth-form" onSubmit={signUp}>
              <label>
                Full name
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={pass}
                  onChange={e => setPass(e.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                Confirm password
                <input
                  type="password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Enter password again"
                  autoComplete="new-password"
                  required
                />
              </label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit">
                Create account <span>→</span>
              </button>
              <p className="auth-switch">
                Already have an account?{" "}
                <button type="button" onClick={() => changeMode("signin")}>Sign in</button>
              </p>
            </form>
          )}

          <div className="auth-bottom">
            TASKFORGE · SECURE WORKSPACE
          </div>
        </div>
      </section>
    </div>
  );
}
