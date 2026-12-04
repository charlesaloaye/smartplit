import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SmartSplitLogo from "../components/SmartSplitLogo.jsx";
import GoogleIcon from "../components/GoogleIcon.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { css } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api } from "../lib/api.js";

/* SmartSplit - Create account */
export default class SignUpPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      name: "",
      email: "",
      password: "",
      role: "",
      agree: false,
      loading: false,
      error: null,
    };
  }

  handleSubmit = async (e) => {
    e.preventDefault();
    if (!this.state.agree) {
      this.setState({ error: "Please agree to the Terms of Service and Privacy Policy to continue." });
      return;
    }
    if (!this.state.name || !this.state.email || !this.state.password) {
      this.setState({ error: "Please fill in all required fields." });
      return;
    }
    this.setState({ loading: true, error: null });
    try {
      await api.auth.register({
        name: this.state.name,
        email: this.state.email,
        password: this.state.password,
        agree: this.state.agree,
      });
      window.location.href = "/app/jobs";
    } catch (err) {
      this.setState({
        loading: false,
        error: err.message || "Failed to create account. Please check your details.",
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
              style={{ flex: "1", display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 0" }}
            >
              <div style={{ width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "22px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <h1 style={{ margin: "0", fontWeight: "800", fontSize: "32px", letterSpacing: "-0.02em" }}>
                    {"Create your free account"}
                  </h1>{" "}
                  <p style={{ margin: "0", color: "#4B5563" }}>
                    {"Split videos, track jobs and keep your clip history."}
                  </p>
                </div>{" "}
                <button
                  type="button"
                  onClick={() => {
                    this.setState({
                      error: "Google registration is coming soon. Please enter your name, email, and password below to sign up.",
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
                  {"Sign up with Google"}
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
                <form style={{ display: "flex", flexDirection: "column", gap: "14px" }} onSubmit={this.handleSubmit}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="su-name" style={{ fontSize: "14px", fontWeight: "600" }}>
                      {"Full name"}
                    </label>{" "}
                    <input
                      id="su-name"
                      type="text"
                      autoComplete="name"
                      value={this.state.name}
                      onChange={(e) => this.setState({ name: e.target.value })}
                      placeholder="Ada Okafor"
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
                    <label htmlFor="su-email" style={{ fontSize: "14px", fontWeight: "600" }}>
                      {"Email"}
                    </label>{" "}
                    <input
                      id="su-email"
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
                    <label htmlFor="su-pass" style={{ fontSize: "14px", fontWeight: "600" }}>
                      {"Password"}
                    </label>{" "}
                    <input
                      id="su-pass"
                      type="password"
                      autoComplete="new-password"
                      value={this.state.password}
                      onChange={(e) => this.setState({ password: e.target.value })}
                      required
                      placeholder="At least 8 characters"
                      aria-describedby="su-pass-hint"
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
                    />{" "}
                    <p id="su-pass-hint" style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                      {"Use at least 8 characters with a mix of letters and numbers."}
                    </p>
                  </div>{" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="su-role" style={{ fontSize: "14px", fontWeight: "600" }}>
                      {"What do you mostly make? "}
                      <span style={{ fontWeight: "500", color: "#6B7280" }}>{"(optional)"}</span>
                    </label>{" "}
                    <SearchableSelect
                      id="su-role"
                      placeholder="Choose one"
                      defaultValue=""
                      options={[
                        { value: "", label: "Choose one" },
                        { value: "Creator content", label: "Creator content" },
                        { value: "Church or ministry content", label: "Church or ministry content" },
                        { value: "Lessons and lectures", label: "Lessons and lectures" },
                        { value: "Brand and marketing content", label: "Brand and marketing content" },
                        { value: "Client social media", label: "Client social media" },
                      ]}
                      style={{
                        minHeight: "50px",
                        fontSize: "15px",
                      }}
                    />
                  </div>{" "}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "12px",
                      padding: "14px",
                      borderRadius: "12px",
                      background: "#F7F8F7",
                    }}
                  >
                    <input
                      id="su-terms"
                      type="checkbox"
                      checked={this.state.agree}
                      onChange={(e) => this.setState({ agree: e.target.checked })}
                      required
                      style={{ margin: "2px 0 0", flex: "0 0 auto" }}
                    />
                    <label
                      htmlFor="su-terms"
                      style={{ flex: "1", minWidth: "0", fontSize: "13px", lineHeight: "1.55", color: "#374151" }}
                    >
                      {"I agree to the "}
                      <SmartLink href="/terms" style={{ fontWeight: "700" }}>
                        {"Terms of Service"}
                      </SmartLink>
                      {" and "}
                      <SmartLink href="/privacy" style={{ fontWeight: "700" }}>
                        {"Privacy Policy"}
                      </SmartLink>
                      {", and I will only download media I own or have permission to use."}
                    </label>
                  </div>{" "}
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
                    {this.state.loading ? "Creating account..." : "Create account"}
                  </button>
                </form>{" "}
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563", textAlign: "center" }}>
                  {"Already have an account? "}
                  <SmartLink href="/signin" style={{ fontWeight: "700" }}>
                    {"Sign in"}
                  </SmartLink>
                </p>
              </div>
            </div>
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
              gap: "28px",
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
                {"The Free plan includes"}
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
                {"Everything you need to try the full workflow."}
              </p>
            </div>{" "}
            <ul
              style={{
                maxWidth: "520px",
                margin: "0",
                padding: "0",
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <li
                style={{
                  background: "#FFFFFF",
                  borderRadius: "14px",
                  padding: "16px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontWeight: "600",
                }}
              >
                <span>{"Downloads"}</span>
                <span style={{ color: "#4B5563" }}>{getSetting("daily_download_limit_free", 5) + " per day"}</span>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  borderRadius: "14px",
                  padding: "16px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontWeight: "600",
                }}
              >
                <span>{"Fixed-duration splitting"}</span>
                <span style={{ color: "#4B5563" }}>
                  {"Up to " + getSetting("max_upload_size_free_mb", 500) + " MB per file"}
                </span>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  borderRadius: "14px",
                  padding: "16px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontWeight: "600",
                }}
              >
                <span>{"Smart highlights"}</span>
                <span style={{ color: "#4B5563" }}>{"Limited trial"}</span>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  borderRadius: "14px",
                  padding: "16px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontWeight: "600",
                }}
              >
                <span>{"Clip history"}</span>
                <span style={{ color: "#4B5563" }}>{getSetting("retention_free_clip_days", 7) + " days"}</span>
              </li>
            </ul>{" "}
            <p style={{ margin: "0", fontSize: "14px", color: "#374151" }}>
              {"No card needed. Upgrade to Premium any time."}
            </p>
          </aside>
        </div>
      </>
    );
  }
}
