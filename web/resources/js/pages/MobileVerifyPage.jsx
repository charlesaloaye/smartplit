import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";

/* SmartSplit mobile - Verify email */
export default class MobileVerifyPage extends React.Component {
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
              href="MobileSignUp.dc.html"
              aria-label="Back"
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
                <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                <path d="M3 7l9 6 9-6"></path>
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
                {"Check your email"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Enter the 6-digit code we sent to "}
                <strong style={{ color: "#111827" }}>{"ada@example.com"}</strong>
                {"."}
              </p>
            </div>{" "}
            <fieldset style={{ border: "0", margin: "0", padding: "0" }}>
              <legend style={{ fontSize: "14px", fontWeight: "700", padding: "0", marginBottom: "10px" }}>
                {"Verification code"}
              </legend>{" "}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "8px" }}>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  defaultValue="4"
                  aria-label="Digit 1"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />{" "}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  defaultValue="8"
                  aria-label="Digit 2"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />{" "}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  defaultValue="2"
                  aria-label="Digit 3"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />{" "}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  aria-label="Digit 4"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "2px solid #047857",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />{" "}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  aria-label="Digit 5"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />{" "}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  aria-label="Digit 6"
                  style={{
                    minHeight: "56px",
                    minWidth: "0",
                    boxSizing: "border-box",
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                    fontSize: "22px",
                    fontWeight: "800",
                  }}
                />
              </div>
            </fieldset>{" "}
            <SmartLink
              href="MobileDownloader.dc.html"
              style={{
                minHeight: "54px",
                boxSizing: "border-box",
                borderRadius: "12px",
                background: "#047857",
                color: "#FFFFFF",
                boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                textDecoration: "none",
                fontWeight: "800",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {"Verify and continue"}
            </SmartLink>{" "}
            <p style={{ margin: "0", fontSize: "14px", color: "#4B5563", textAlign: "center" }}>
              {"Did not get it? "}
              <button
                type="button"
                style={{
                  border: "0",
                  background: "transparent",
                  padding: "0 4px",
                  color: "#047857",
                  fontWeight: "800",
                  minHeight: "44px",
                }}
              >
                {"Resend"}
              </button>
              <span style={{ color: "#6B7280" }}>{"in 0:42"}</span>
            </p>
          </main>{" "}
          <SmartLink
            href="MobileSignUp.dc.html"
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
            {"Use a different email"}
          </SmartLink>
        </div>
      </>
    );
  }
}
