import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SmartSplitLogo from "../components/SmartSplitLogo.jsx";
import GoogleIcon from "../components/GoogleIcon.jsx";
import { css } from "../lib/dom.js";
import { api } from "../lib/api.js";

/* SmartSplit - Sign in */
export default class SignInPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      email: "",
      password: "",
      remember: true,
      shown: false,
      loading: false,
      error: null,
    };
  }

  handleSubmit = async (e) => {
    e.preventDefault();
    if (!this.state.email || !this.state.password) {
      this.setState({ error: "Please enter both email and password." });
      return;
    }
    this.setState({ loading: true, error: null });
    try {
      const res = await api.auth.login({
        email: this.state.email,
        password: this.state.password,
        remember: this.state.remember,
      });
      if (res && res.user && res.user.is_admin) {
        window.location.href = "/admin/overview";
      } else {
        window.location.href = "/app/jobs";
      }
    } catch (err) {
      this.setState({
        loading: false,
        error: err.message || "Failed to sign in. Please verify your credentials.",
      });
    }
  };

  renderVals() {
    var self = this;
    var shown = !!this.state.shown;
    return {
      shown: shown,
      passType: shown ? "text" : "password",
      toggleText: shown ? "Hide" : "Show",
      toggle: function () {
        self.setState({ shown: !shown });
      },
    };
  }

  render() {
    const v = this.renderVals() || {};
    return (
      <>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: "100vh",
            background: "#FFFFFF",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
          }}
        >
          <main
            style={{
              flex: "1 1 480px",
              minWidth: "0",
              boxSizing: "border-box",
              padding: "32px 24px 48px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <SmartLink
              href="Main.dc.html"
              style={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
                width: "fit-content",
                minHeight: "44px",
              }}
            >
              <SmartSplitLogo size={34} variant="full" textColor="#111827" />
            </SmartLink>{" "}
            <div
              style={{ flex: "1", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 0" }}
            >
              <div style={{ width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "24px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <h1 style={{ margin: "0", fontWeight: "800", fontSize: "32px", letterSpacing: "-0.02em" }}>
                    {"Welcome back"}
                  </h1>{" "}
                  <p style={{ margin: "0", color: "#4B5563" }}>{"Sign in to see your jobs and clips."}</p>
                </div>{" "}
                <button
                  type="button"
                  onClick={() => {
                    this.setState({
                      error: "Google sign-in is coming soon. Please sign in with your email and password below.",
                    });
                  }}
                  style={{
                    minHeight: "52px",
                    borderRadius: "10px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                  }}
                >
                  <GoogleIcon size={18} />
                  {"Continue with Google"}
                </button>{" "}
                <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "#6B7280", fontSize: "13px" }}>
                  <span style={{ flex: "1", height: "1px", background: "#E3E6EC" }}></span>
                  {"or use email"}
                  <span style={{ flex: "1", height: "1px", background: "#E3E6EC" }}></span>
                </div>{" "}
                {this.state.error && (
                  <div
                    role="alert"
                    style={{
                      padding: "12px 14px",
                      borderRadius: "8px",
                      background: "#FEE2E2",
                      color: "#991B1B",
                      fontSize: "14px",
                      lineHeight: "1.4",
                      border: "1px solid #F87171",
                    }}
                  >
                    {this.state.error}
                  </div>
                )}
                <form style={{ display: "flex", flexDirection: "column", gap: "16px" }} onSubmit={this.handleSubmit}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="si-email" style={{ fontSize: "14px", fontWeight: "600" }}>
                      {"Email"}
                    </label>{" "}
                    <input
                      id="si-email"
                      type="email"
                      autoComplete="email"
                      value={this.state.email}
                      onChange={(e) => this.setState({ email: e.target.value })}
                      placeholder="you@example.com"
                      required
                      style={{
                        minHeight: "50px",
                        boxSizing: "border-box",
                        padding: "0 14px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "15px",
                      }}
                    />
                  </div>{" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                      <label htmlFor="si-pass" style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Password"}
                      </label>{" "}
                      <SmartLink href="/forgot-password" style={{ fontSize: "13px", fontWeight: "600" }}>
                        {"Forgot password?"}
                      </SmartLink>
                    </div>{" "}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        minHeight: "50px",
                        boxSizing: "border-box",
                        padding: "0 6px 0 14px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                      }}
                    >
                      <input
                        id="si-pass"
                        type={v.passType}
                        autoComplete="current-password"
                        value={this.state.password}
                        onChange={(e) => this.setState({ password: e.target.value })}
                        required
                        style={{
                          flex: "1",
                          minWidth: "0",
                          border: "0",
                          background: "transparent",
                          color: "#111827",
                          fontSize: "15px",
                          outline: "none",
                        }}
                      />{" "}
                      <button
                        type="button"
                        onClick={v.toggle}
                        aria-pressed={v.shown}
                        style={{
                          minHeight: "40px",
                          padding: "0 12px",
                          borderRadius: "8px",
                          border: "0",
                          background: "transparent",
                          color: "#047857",
                          fontWeight: "600",
                          fontSize: "13px",
                          cursor: "pointer",
                        }}
                      >
                        {v.toggleText}
                      </button>
                    </div>
                  </div>{" "}
                  <label
                    style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", minHeight: "32px" }}
                  >
                    <input
                      type="checkbox"
                      checked={this.state.remember}
                      onChange={(e) => this.setState({ remember: e.target.checked })}
                    />
                    {"Keep me signed in"}
                  </label>{" "}
                  <button
                    type="submit"
                    disabled={this.state.loading}
                    style={{
                      minHeight: "52px",
                      boxSizing: "border-box",
                      borderRadius: "10px",
                      border: "0",
                      background: this.state.loading ? "#065F46" : "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      fontSize: "15px",
                      fontWeight: "700",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: this.state.loading ? "not-allowed" : "pointer",
                      opacity: this.state.loading ? 0.8 : 1,
                    }}
                  >
                    {this.state.loading ? "Signing in..." : "Sign in"}
                  </button>
                </form>{" "}
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563", textAlign: "center" }}>
                  {"New to SmartSplit? "}
                  <SmartLink href="/signup" style={{ fontWeight: "700" }}>
                    {"Create a free account"}
                  </SmartLink>
                </p>
              </div>
            </div>{" "}
            <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
              {"By continuing you agree to the "}
              <SmartLink href="/terms" style={{ fontWeight: "700" }}>{"Terms"}</SmartLink>
              {" and "}
              <SmartLink href="/privacy" style={{ fontWeight: "700" }}>{"Privacy Policy"}</SmartLink>
              {"."}
            </p>
          </main>{" "}
          <aside
            aria-hidden="true"
            style={{
              flex: "1 1 480px",
              minWidth: "0",
              boxSizing: "border-box",
              background: "#E7F6EE",
              padding: "56px 48px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: "32px",
            }}
          >
            <div style={{ maxWidth: "520px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <p
                style={{
                  margin: "0",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "12px",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#047857",
                }}
              >
                {"Downloader + clipping studio"}
              </p>{" "}
              <p
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "36px",
                  lineHeight: "1.1",
                  letterSpacing: "-0.02em",
                }}
              >
                {"One long video in. A week of posts out."}
              </p>
            </div>{" "}
            <div
              style={{
                maxWidth: "520px",
                background: "#FFFFFF",
                borderRadius: "18px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                boxShadow: "0 12px 32px rgba(4,120,87,0.12)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "12px",
                  color: "#4B5563",
                }}
              >
                <span>{"podcast-interview-ep12.mp4"}</span>
                <span>{"01:12:48"}</span>
              </div>{" "}
              <div
                style={{
                  height: "56px",
                  borderRadius: "10px",
                  background: "#EEF0F4",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "22%",
                    top: "0",
                    bottom: "0",
                    width: "3px",
                    background: "#047857",
                  }}
                ></div>{" "}
                <div
                  style={{
                    position: "absolute",
                    left: "47%",
                    top: "0",
                    bottom: "0",
                    width: "3px",
                    background: "#E8731A",
                  }}
                ></div>{" "}
                <div
                  style={{
                    position: "absolute",
                    left: "71%",
                    top: "0",
                    bottom: "0",
                    width: "3px",
                    background: "#047857",
                  }}
                ></div>
              </div>{" "}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px" }}>
                <div style={{ aspectRatio: "9 / 16", borderRadius: "10px", background: "#E6EAF0" }}></div>{" "}
                <div
                  style={{
                    aspectRatio: "9 / 16",
                    borderRadius: "10px",
                    background: "#E6EAF0",
                    border: "2px solid #047857",
                  }}
                ></div>{" "}
                <div style={{ aspectRatio: "9 / 16", borderRadius: "10px", background: "#E6EAF0" }}></div>{" "}
                <div style={{ aspectRatio: "9 / 16", borderRadius: "10px", background: "#E6EAF0" }}></div>
              </div>
            </div>{" "}
            <ul
              style={{
                margin: "0",
                padding: "0",
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                fontWeight: "600",
                color: "#374151",
              }}
            >
              <li style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12l5 5 9-10"></path>
                </svg>
                {"Platform detected as soon as you paste"}
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12l5 5 9-10"></path>
                </svg>
                {"Fixed-length or scene and pause splits"}
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#047857"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12l5 5 9-10"></path>
                </svg>
                {"Your files are deleted automatically"}
              </li>
            </ul>
          </aside>
        </div>
      </>
    );
  }
}
