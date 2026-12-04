import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit mobile - Forgot password */
export default class MobileForgotPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
  }

  renderVals() {
    return {};
  }

  render() {
    const v = this.renderVals() || {};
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
          <header style={{ display: "flex", alignItems: "center", marginLeft: "-12px" }}>
            <SmartLink
              href="MobileSignIn.dc.html"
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
                <path d="M15 5l-7 7 7 7"></path>
              </svg>
            </SmartLink>
          </header>{" "}
          <main style={{ flex: "1", display: "flex", flexDirection: "column", gap: "22px", paddingTop: "24px" }}>
            <span
              aria-hidden="true"
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "16px",
                background: "#E7F6EE",
                color: "#047857",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="10" width="16" height="10" rx="2"></rect>
                <path d="M8 10V7a4 4 0 0 1 8 0v3"></path>
              </svg>
            </span>{" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "30px",
                  letterSpacing: "-0.02em",
                  lineHeight: "1.15",
                }}
              >
                {"Reset your password"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>{"Enter your email and we will send you a reset link."}</p>
            </div>{" "}
            <form style={{ display: "flex", flexDirection: "column", gap: "14px" }} onSubmit={preventSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="mf-email" style={{ fontSize: "14px", fontWeight: "700" }}>
                  {"Email"}
                </label>{" "}
                <input
                  id="mf-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  style={{
                    minHeight: "52px",
                    boxSizing: "border-box",
                    padding: "0 14px",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "16px",
                  }}
                />
              </div>{" "}
              <button
                type="submit"
                style={{
                  minHeight: "54px",
                  borderRadius: "12px",
                  border: "0",
                  background: "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  fontWeight: "800",
                }}
              >
                {"Send reset link"}
              </button>
            </form>{" "}
            <div
              role="status"
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "flex-start",
                padding: "14px",
                borderRadius: "12px",
                background: "#E7F6EE",
                color: "#065F46",
                fontSize: "14px",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ flex: "0 0 auto", marginTop: "2px" }}
              >
                <path d="M5 12l5 5 9-10"></path>
              </svg>{" "}
              <span>
                {"If an account exists for that email, the link is on its way. It expires in " +
                  getSetting("password_reset_expiry_minutes", 60) +
                  " minutes."}
              </span>
            </div>
          </main>{" "}
          <SmartLink
            href="MobileSignIn.dc.html"
            style={{
              fontWeight: "800",
              fontSize: "14px",
              textAlign: "center",
              minHeight: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {"Back to sign in"}
          </SmartLink>
        </div>
      </>
    );
  }
}
