import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";

/* SmartSplit - Verify email */
export default class VerifyEmailPage extends React.Component {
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
              maxWidth: "460px",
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
                <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                <path d="M3 7l9 6 9-6"></path>
              </svg>
            </span>{" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <h1 style={{ margin: "0", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.02em" }}>
                {"Check your email"}
              </h1>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"We sent a 6-digit code to "}
                <strong style={{ color: "#111827" }}>{"ada@example.com"}</strong>
                {". Enter it below to finish setting up your account."}
              </p>
            </div>{" "}
            <form style={{ display: "flex", flexDirection: "column", gap: "18px" }} onSubmit={preventSubmit}>
              <fieldset style={{ border: "0", margin: "0", padding: "0" }}>
                <legend style={{ fontSize: "14px", fontWeight: "600", padding: "0", marginBottom: "10px" }}>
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                      minHeight: "58px",
                      minWidth: "0",
                      boxSizing: "border-box",
                      textAlign: "center",
                      borderRadius: "10px",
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
                href="Downloader.dc.html"
                style={{
                  minHeight: "52px",
                  boxSizing: "border-box",
                  borderRadius: "10px",
                  background: "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  textDecoration: "none",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {"Verify and continue"}
              </SmartLink>
            </form>{" "}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: "8px",
                fontSize: "14px",
                color: "#4B5563",
              }}
            >
              <span>
                {"Did not get it? "}
                <button
                  type="button"
                  style={{
                    border: "0",
                    background: "transparent",
                    padding: "0",
                    color: "#047857",
                    fontWeight: "700",
                    cursor: "pointer",
                    minHeight: "44px",
                  }}
                >
                  {"Resend code"}
                </button>{" "}
                <span style={{ color: "#6B7280" }}>{"in 0:42"}</span>
              </span>{" "}
              <SmartLink
                href="SignUp.dc.html"
                style={{ fontWeight: "700", minHeight: "44px", display: "flex", alignItems: "center" }}
              >
                {"Change email"}
              </SmartLink>
            </div>
          </main>
        </div>
      </>
    );
  }
}
