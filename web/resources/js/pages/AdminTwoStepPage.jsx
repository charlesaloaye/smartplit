import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css } from "../lib/dom.js";
import { api } from "../lib/api.js";

/* SmartSplit Admin - Two-step verification */
export default class AdminTwoStepPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      digits: ["", "", "", "", "", ""],
      backupMode: false,
      backupCode: "",
      trustComputer: true,
      loading: false,
      error: null,
    };
  }

  componentDidMount() {
    const user = api.auth.getUser();
    const token = api.auth.getToken();
    if (!token || !user || !user.is_admin) {
      window.location.href = "/admin/signin";
    }
  }

  handleDigitChange = (index, val) => {
    const clean = val.replace(/[^0-9]/g, "").slice(-1);
    const newDigits = [...this.state.digits];
    newDigits[index] = clean;
    this.setState({ digits: newDigits, error: null });

    // Auto-focus next input
    if (clean && index < 5) {
      const nextInput = document.getElementById(`digit-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, 6);
    if (!pasteData) return;
    const newDigits = [...this.state.digits];
    for (let i = 0; i < pasteData.length; i++) {
      newDigits[i] = pasteData[i];
    }
    this.setState({ digits: newDigits, error: null });
  };

  handleVerify = async (e) => {
    if (e) e.preventDefault();
    const code = this.state.backupMode ? this.state.backupCode.trim() : this.state.digits.join("");
    if (!code || (!this.state.backupMode && code.length < 6)) {
      this.setState({ error: "Please enter the complete 6-digit verification code." });
      return;
    }
    this.setState({ loading: true, error: null });
    try {
      if (this.state.backupMode) {
        await api.auth.verifyTwoFactor({ recovery_code: code });
      } else {
        await api.auth.verifyTwoFactor({ code });
      }
      window.location.href = "/admin";
    } catch (err) {
      this.setState({
        loading: false,
        error: err.message || "Verification failed. Please check your code and try again.",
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
            <span
              aria-hidden="true"
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "14px",
                background: "#E7F6EE",
                color: "#047857",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="2" width="12" height="20" rx="2"></rect>
                <path d="M11 18h2"></path>
              </svg>
            </span>{" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1 style={{ margin: "0", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.03em" }}>
                {"Two-step verification"}
              </h1>
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Enter the 6-digit code from your authenticator app. It is required for every admin."}
              </p>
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
            <form onSubmit={this.handleVerify} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {this.state.backupMode ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <label htmlFor="backup-code" style={{ fontSize: "14px", fontWeight: "700" }}>
                    {"Emergency backup code"}
                  </label>
                  <input
                    id="backup-code"
                    type="text"
                    placeholder="e.g. code1"
                    value={this.state.backupCode}
                    onChange={(e) => this.setState({ backupCode: e.target.value })}
                    required
                    style={{
                      minHeight: "50px",
                      boxSizing: "border-box",
                      padding: "0 14px",
                      borderRadius: "10px",
                      border: "1px solid #CBD2DC",
                      fontSize: "15px",
                    }}
                  />
                </div>
              ) : (
                <fieldset style={{ border: "0", margin: "0", padding: "0" }}>
                  <legend style={{ fontSize: "14px", fontWeight: "700", padding: "0", marginBottom: "10px" }}>
                    {"Code"}
                  </legend>
                  <div
                    onPaste={this.handlePaste}
                    style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "8px" }}
                  >
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <input
                        key={idx}
                        id={`digit-${idx}`}
                        type="text"
                        inputMode="numeric"
                        maxLength="1"
                        value={this.state.digits[idx]}
                        onChange={(e) => this.handleDigitChange(idx, e.target.value)}
                        aria-label={`Digit ${idx + 1}`}
                        style={{
                          minHeight: "58px",
                          minWidth: "0",
                          boxSizing: "border-box",
                          textAlign: "center",
                          borderRadius: "12px",
                          border: this.state.digits[idx] ? "2px solid #047857" : "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                          fontSize: "22px",
                          fontWeight: "800",
                        }}
                      />
                    ))}
                  </div>
                </fieldset>
              )}
              <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px" }}>
                <input
                  type="checkbox"
                  checked={this.state.trustComputer}
                  onChange={(e) => this.setState({ trustComputer: e.target.checked })}
                />
                {"Trust this computer for 30 days"}
              </label>{" "}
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
                  fontWeight: "800",
                  fontSize: "15px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: this.state.loading ? "not-allowed" : "pointer",
                  opacity: this.state.loading ? 0.8 : 1,
                }}
              >
                {this.state.loading ? "Verifying..." : "Verify"}
              </button>
            </form>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
              <button
                type="button"
                onClick={() => this.setState({ backupMode: !this.state.backupMode, error: null })}
                style={{
                  border: "0",
                  background: "transparent",
                  color: "#047857",
                  fontWeight: "700",
                  cursor: "pointer",
                  padding: "0",
                }}
              >
                {this.state.backupMode ? "Use authenticator app" : "Use a backup code"}
              </button>
              <SmartLink href="/admin/signin" style={{ fontWeight: "700" }}>
                {"Back"}
              </SmartLink>
            </div>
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
