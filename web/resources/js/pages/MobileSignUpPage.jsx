import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import GoogleIcon from "../components/GoogleIcon.jsx";
import { api } from "../lib/api.js";

/* SmartSplit mobile - Create account */
export default class MobileSignUpPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      name: "",
      email: "",
      password: "",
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

  render() {
    const { name, email, password, agree, loading, error } = this.state;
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
            padding: "12px 24px 28px",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <header style={{ display: "flex", alignItems: "center", gap: "4px", marginLeft: "-12px" }}>
            <SmartLink
              href="/signin"
              aria-label="Back to sign in"
              style={{
                width: "44px",
                height: "44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#111827",
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7"></path>
              </svg>
            </SmartLink>
            <span style={{ fontWeight: "700", fontSize: "14px", color: "#4B5563" }}>{"Sign in"}</span>
          </header>{" "}
          <main style={{ flex: "1", display: "flex", flexDirection: "column", justifyContent: "center", gap: "14px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <h1
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "26px",
                  letterSpacing: "-0.02em",
                  lineHeight: "1.15",
                }}
              >
                {"Create your account"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                {"Free plan includes downloads and splitting."}
              </p>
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

            <form style={{ display: "flex", flexDirection: "column", gap: "12px" }} onSubmit={this.handleSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label htmlFor="mu-name" style={{ fontSize: "13px", fontWeight: "700" }}>
                  {"Full name"}
                </label>{" "}
                <input
                  id="mu-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => this.setState({ name: e.target.value })}
                  style={{
                    minHeight: "48px",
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
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label htmlFor="mu-email" style={{ fontSize: "13px", fontWeight: "700" }}>
                  {"Email"}
                </label>{" "}
                <input
                  id="mu-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => this.setState({ email: e.target.value })}
                  style={{
                    minHeight: "48px",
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
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label htmlFor="mu-pass" style={{ fontSize: "13px", fontWeight: "700" }}>
                  {"Password"}
                </label>{" "}
                <input
                  id="mu-pass"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => this.setState({ password: e.target.value })}
                  style={{
                    minHeight: "48px",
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
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "#F7F8F7",
                }}
              >
                <input
                  id="mu-terms"
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => this.setState({ agree: e.target.checked })}
                  style={{ margin: "3px 0 0", flex: "0 0 auto", cursor: "pointer" }}
                />
                <label
                  htmlFor="mu-terms"
                  style={{ flex: "1", minWidth: "0", fontSize: "12px", lineHeight: "1.4", color: "#374151", cursor: "pointer" }}
                >
                  {"I agree to the "}
                  <SmartLink href="/terms" style={{ fontWeight: "700" }}>
                    {"Terms"}
                  </SmartLink>
                  {" and "}
                  <SmartLink href="/privacy" style={{ fontWeight: "700" }}>
                    {"Privacy Policy"}
                  </SmartLink>
                  {", and will only process media I have rights to."}
                </label>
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
                  cursor: loading ? "wait" : "pointer",
                }}
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          </main>{" "}
          <p style={{ margin: "0", fontSize: "14px", color: "#4B5563", textAlign: "center" }}>
            {"Have an account? "}
            <SmartLink href="/signin" style={{ fontWeight: "800" }}>
              {"Sign in"}
            </SmartLink>
          </p>
        </div>
      </>
    );
  }
}
