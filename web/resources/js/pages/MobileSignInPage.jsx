import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import GoogleIcon from "../components/GoogleIcon.jsx";
import { api } from "../lib/api.js";

/* SmartSplit mobile - Sign in */
export default class MobileSignInPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      email: "",
      password: "",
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
      });
      if (res && res.user && res.user.is_admin) {
        window.location.href = "/admin";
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

  render() {
    const { email, password, shown, loading, error } = this.state;
    return (
      <>
        <div
          style={{
            width: "100%",
            height: "var(--screen-h, 100dvh)",
            boxSizing: "border-box",
            background: "#FFFFFF",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
            padding: "20px 24px 28px",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <SmartLink
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              color: "#111827",
              textDecoration: "none",
              fontWeight: "800",
              fontSize: "18px",
              minHeight: "44px",
              width: "fit-content",
            }}
          >
            <svg width="22" height="22" viewBox="0 0 26 26" aria-hidden="true">
              <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857"></rect>
              <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2"></rect>
            </svg>
            {" SmartSplit"}
          </SmartLink>{" "}
          <main style={{ flex: "1", display: "flex", flexDirection: "column", justifyContent: "center", gap: "16px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "28px",
                  letterSpacing: "-0.02em",
                  lineHeight: "1.15",
                }}
              >
                {"Welcome back"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>{"Sign in to see your jobs and clips."}</p>
            </div>{" "}

            {error && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  background: "#FEF2F2",
                  border: "1px solid #FCA5A5",
                  color: "#991B1B",
                  fontSize: "13px",
                  lineHeight: "1.4",
                }}
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                this.setState({ email: "creator@example.com", password: "Password123!" });
              }}
              style={{
                minHeight: "44px",
                borderRadius: "12px",
                border: "1px dashed #CBD2DC",
                background: "#F9FAFB",
                color: "#4B5563",
                fontWeight: "600",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              {"Quick fill: creator@example.com"}
            </button>{" "}

            <form style={{ display: "flex", flexDirection: "column", gap: "14px" }} onSubmit={this.handleSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="ms-email" style={{ fontSize: "14px", fontWeight: "700" }}>
                  {"Email"}
                </label>{" "}
                <input
                  id="ms-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => this.setState({ email: e.target.value })}
                  style={{
                    minHeight: "50px",
                    boxSizing: "border-box",
                    padding: "0 14px",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "15px",
                  }}
                />
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <label htmlFor="ms-pass" style={{ fontSize: "14px", fontWeight: "700" }}>
                    {"Password"}
                  </label>
                  <SmartLink href="/forgot-password" style={{ fontSize: "13px", fontWeight: "700" }}>
                    {"Forgot?"}
                  </SmartLink>
                </div>{" "}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: "50px",
                    boxSizing: "border-box",
                    padding: "0 6px 0 14px",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                  }}
                >
                  <input
                    id="ms-pass"
                    type={shown ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => this.setState({ password: e.target.value })}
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
                    onClick={() => this.setState({ shown: !shown })}
                    style={{
                      minHeight: "40px",
                      padding: "0 10px",
                      border: "0",
                      background: "transparent",
                      color: "#047857",
                      fontWeight: "700",
                      fontSize: "13px",
                    }}
                  >
                    {shown ? "Hide" : "Show"}
                  </button>
                </div>
              </div>{" "}
              <button
                type="submit"
                disabled={loading}
                style={{
                  minHeight: "50px",
                  boxSizing: "border-box",
                  borderRadius: "12px",
                  border: "none",
                  background: loading ? "#065F46" : "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  fontWeight: "800",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: "4px",
                  cursor: loading ? "wait" : "pointer",
                }}
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          </main>{" "}
          <p style={{ margin: "0", fontSize: "14px", color: "#4B5563", textAlign: "center" }}>
            {"New here? "}
            <SmartLink href="/signup" style={{ fontWeight: "800" }}>
              {"Create a free account"}
            </SmartLink>
          </p>{" "}
          <p style={{ margin: "12px 0 0", fontSize: "12px", color: "#6B7280", textAlign: "center" }}>
            {"By continuing you agree to the "}
            <SmartLink href="/terms" style={{ fontWeight: "700" }}>{"Terms"}</SmartLink>
            {" and "}
            <SmartLink href="/privacy" style={{ fontWeight: "700" }}>{"Privacy Policy"}</SmartLink>
            {"."}
          </p>
        </div>
      </>
    );
  }
}
