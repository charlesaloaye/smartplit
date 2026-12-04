import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Forgot password */
export default class ForgotPasswordPage extends React.Component {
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
            minHeight: "100vh",
            boxSizing: "border-box",
            background: "#F7F8F7",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
            padding: "32px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "48px",
          }}
        >
          <SmartLink
            href="Main.dc.html"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              color: "#111827",
              textDecoration: "none",
              fontWeight: "800",
              fontSize: "19px",
              minHeight: "44px",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden="true">
              <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857"></rect>
              <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2"></rect>
            </svg>
            {" SmartSplit"}
          </SmartLink>{" "}
          <main
            style={{
              width: "100%",
              maxWidth: "440px",
              boxSizing: "border-box",
              background: "#FFFFFF",
              border: "1px solid #EBEDF1",
              borderRadius: "24px",
              boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
              padding: "36px",
              display: "flex",
              flexDirection: "column",
              gap: "22px",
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
                <rect x="4" y="10" width="16" height="10" rx="2"></rect>
                <path d="M8 10V7a4 4 0 0 1 8 0v3"></path>
              </svg>
            </span>{" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1 style={{ margin: "0", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.02em" }}>
                {"Reset your password"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Enter the email you signed up with. We will send you a link to set a new password."}
              </p>
            </div>{" "}
            <form style={{ display: "flex", flexDirection: "column", gap: "16px" }} onSubmit={preventSubmit}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label htmlFor="fp-email" style={{ fontSize: "14px", fontWeight: "600" }}>
                  {"Email"}
                </label>{" "}
                <input
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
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
              <button
                type="submit"
                style={{
                  minHeight: "52px",
                  borderRadius: "10px",
                  border: "0",
                  background: "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                {"Send reset link"}
              </button>
            </form>{" "}
            <div
              role="status"
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "flex-start",
                padding: "14px 16px",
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
                {"If an account exists for that email, a reset link is on its way. It expires in " +
                  getSetting("password_reset_expiry_minutes", 60) +
                  " minutes."}
              </span>
            </div>{" "}
            <SmartLink
              href="SignIn.dc.html"
              style={{
                fontWeight: "700",
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                minHeight: "44px",
                width: "fit-content",
              }}
            >
              <svg
                width="16"
                height="16"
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
              {"Back to sign in"}
            </SmartLink>
          </main>
        </div>
      </>
    );
  }
}
