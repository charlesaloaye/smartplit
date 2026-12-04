import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import GoogleIcon from "../components/GoogleIcon.jsx";
import { css } from "../lib/dom.js";
import { api } from "../lib/api.js";

/* SmartSplit Admin - Sign in */
export default class AdminSignInPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      email: "",
      password: "",
      loading: false,
      error: null,
    };
  }

  handleSubmit = async (e) => {
    e.preventDefault();
    if (!this.state.email || !this.state.password) {
      this.setState({ error: "Please enter your staff email and password." });
      return;
    }
    this.setState({ loading: true, error: null });
    try {
      const res = await api.auth.login({
        email: this.state.email,
        password: this.state.password,
      });
      if (!res.user || !res.user.is_admin) {
        api.auth.logout();
        this.setState({
          loading: false,
          error: "Access denied. Only authorized staff and administrators may access this portal.",
        });
        return;
      }
      if (res.two_factor || res.user?.two_factor_pending) {
        window.location.href = "/admin/verify";
      } else {
        window.location.href = "/admin";
      }
    } catch (err) {
      this.setState({
        loading: false,
        error: err.message || "Invalid staff credentials.",
      });
    }
  };

  renderVals() {
    return {};
  }

  render() {
    const v = this.renderVals() || {};
    return (
      <>
        <div
          style={{
            minHeight: "100vh",
            boxSizing: "border-box",
            background: "#111827",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
            padding: "40px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              color: "#FFFFFF",
              fontWeight: "800",
              fontSize: "20px",
              letterSpacing: "-0.02em",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
              <rect x="2" y="5" width="10" height="16" rx="2" fill="#34D399"></rect>
              <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#34D399" strokeWidth="2"></rect>
            </svg>
            {" SmartSplit"}
            <span
              style={{
                fontSize: "10px",
                fontWeight: "800",
                letterSpacing: "0.08em",
                padding: "3px 7px",
                borderRadius: "6px",
                background: "#34D399",
                color: "#0F1A15",
              }}
            >
              {"ADMIN"}
            </span>
          </div>{" "}
          <main
            style={{
              width: "100%",
              maxWidth: "440px",
              boxSizing: "border-box",
              background: "#FFFFFF",
              borderRadius: "24px",
              padding: "36px",
              boxShadow: "0 30px 60px -20px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1 style={{ margin: "0", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.03em" }}>
                {"Admin sign in"}
              </h1>
              <p style={{ margin: "0", color: "#4B5563" }}>{"Use your staff account."}</p>
            </div>{" "}
            <button
              type="button"
              style={{
                minHeight: "52px",
                borderRadius: "12px",
                background: "#FFFFFF",
                color: "#111827",
                border: "1px solid #CBD2DC",
                fontWeight: "700",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
              }}
            >
              <GoogleIcon size={18} />
              {"Continue with company Google account"}
            </button>{" "}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "#6B7280", fontSize: "13px" }}>
              <span style={{ flex: "1", height: "1px", background: "#E3E6EC" }}></span>
              {"or"}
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
            <form style={{ display: "flex", flexDirection: "column", gap: "14px" }} onSubmit={this.handleSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="as-email" style={{ fontSize: "14px", fontWeight: "700" }}>
                  {"Work email"}
                </label>
                <input
                  id="as-email"
                  type="email"
                  autoComplete="username"
                  placeholder="you@company.com"
                  value={this.state.email}
                  onChange={(e) => this.setState({ email: e.target.value })}
                  required
                  style={{
                    minHeight: "50px",
                    boxSizing: "border-box",
                    padding: "0 12px",
                    borderRadius: "10px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "15px",
                  }}
                />
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="as-pass" style={{ fontSize: "14px", fontWeight: "700" }}>
                  {"Password"}
                </label>
                <input
                  id="as-pass"
                  type="password"
                  autoComplete="current-password"
                  value={this.state.password}
                  onChange={(e) => this.setState({ password: e.target.value })}
                  required
                  style={{
                    minHeight: "50px",
                    boxSizing: "border-box",
                    padding: "0 12px",
                    borderRadius: "10px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "15px",
                  }}
                />
              </div>{" "}
              <button
                type="submit"
                disabled={this.state.loading}
                style={{
                  background: this.state.loading ? "#065F46" : "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  minHeight: "52px",
                  boxSizing: "border-box",
                  borderRadius: "12px",
                  border: "0",
                  fontSize: "15px",
                  fontWeight: "800",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: this.state.loading ? "not-allowed" : "pointer",
                  opacity: this.state.loading ? 0.8 : 1,
                }}
              >
                {this.state.loading ? "Verifying..." : "Continue"}
              </button>
            </form>{" "}
            <p style={{ margin: "0", fontSize: "13px", color: "#4B5563", textAlign: "center" }}>
              {"Locked out? Ask an owner to reset your access."}
            </p>
          </main>{" "}
          <p
            style={{
              margin: "0",
              fontSize: "13px",
              color: "#9CA3AF",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="10" width="16" height="10" rx="2"></rect>
              <path d="M8 10V7a4 4 0 0 1 8 0v3"></path>
            </svg>
            {"Staff only. Every sign-in is recorded."}
          </p>
        </div>
      </>
    );
  }
}
