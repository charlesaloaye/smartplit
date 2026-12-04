import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Platforms */
export default class AdminPlatformsPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
  }

  componentDidMount() {
    requireAdmin();
  }

  renderVals() {
    return {};
  }

  render() {
    const v = this.renderVals() || {};
    return (
      <>
        <div
          className="ss-app-layout ss-admin-layout"
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: "100vh",
            background: "#F3F4F6",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
          }}
        >
          <AdminSidebar current="platforms" />
          <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column" }}>
            <header
              className="ss-admin-top"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px",
                padding: "14px 32px",
                background: "#FFFFFF",
                borderBottom: "1px solid #E5E7EB",
              }}
            >
              <label
                htmlFor="adm-search"
                style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}
              >
                {"Search"}
              </label>{" "}
              <div
                style={{
                  flex: "1 1 280px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  minHeight: "44px",
                  boxSizing: "border-box",
                  padding: "0 14px",
                  borderRadius: "12px",
                  background: "#F3F4F6",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#6B7280"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7"></circle>
                  <path d="M20 20l-4-4"></path>
                </svg>{" "}
                <input
                  id="adm-search"
                  type="search"
                  placeholder="Search users, emails, job IDs or links"
                  style={{
                    flex: "1",
                    minWidth: "0",
                    border: "0",
                    background: "transparent",
                    color: "#111827",
                    outline: "none",
                    fontSize: "14px",
                  }}
                />
              </div>{" "}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  fontSize: "12px",
                  fontWeight: "700",
                  padding: "3px 10px",
                  borderRadius: "999px",
                  whiteSpace: "nowrap",
                  background: "#E5F5EA",
                  color: "#15803D",
                }}
              >
                {"Production"}
              </span>{" "}
              <SmartLink
                href="Main.dc.html"
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {"View site"}
              </SmartLink>
            </header>{" "}
            <main className="ss-app-main" style={{ flex: "1", boxSizing: "border-box", padding: "28px 32px 56px" }}>
              <div
                style={{ maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <h1 style={{ margin: "0", fontWeight: "800", fontSize: "30px", letterSpacing: "-0.03em" }}>
                      {"Platforms"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>
                      {
                        "Health of every download, posting and live connection. Turn a platform off instantly if it misbehaves."
                      }
                    </p>
                  </div>{" "}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <button
                      type="button"
                      style={{
                        minHeight: "44px",
                        padding: "0 14px",
                        borderRadius: "10px",
                        background: "#FFFFFF",
                        color: "#111827",
                        border: "1px solid #CBD2DC",
                        fontSize: "13px",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {"Status page"}
                    </button>
                  </div>
                </div>{" "}
                <div
                  role="alert"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "14px",
                    padding: "16px 18px",
                    borderRadius: "16px",
                    background: "#FFF5F4",
                    border: "1px solid #F5C7C2",
                  }}
                >
                  <SocialIcon platform="x" size={36} />
                  <div style={{ flex: "1 1 300px" }}>
                    <p style={{ margin: "0", fontWeight: "800", color: "#B42318" }}>
                      {"X downloads are failing for 29% of links."}
                    </p>
                    <p style={{ margin: "0", fontSize: "13px", color: "#374151" }}>
                      {
                        "Started 14:05. Users see a friendly error and can upload the file instead. Turning downloads off hides X from the link detector."
                      }
                    </p>
                  </div>
                  <button
                    type="button"
                    style={{
                      minHeight: "36px",
                      padding: "0 14px",
                      borderRadius: "10px",
                      background: "#FFFFFF",
                      color: "#B42318",
                      border: "1px solid #F5C7C2",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Turn off X downloads"}
                  </button>
                </div>
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      padding: "20px 20px 0",
                    }}
                  >
                    <h2 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                      {"All platforms"}
                    </h2>
                    <span style={{ fontSize: "13px", color: "#4B5563" }}>{"Last hour · updates every minute"}</span>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "900px", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr
                          style={{
                            color: "#6B7280",
                            fontSize: "12px",
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                          }}
                        >
                          <th scope="col" style={{ textAlign: "left", padding: "12px 20px", fontWeight: "700" }}>
                            {"Platform"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Download success"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Posting API"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Live API"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Rate limit used"}
                          </th>
                          <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}>
                            {"Downloads on"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="tiktok" size={32} />
                              <strong>{"TikTok"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"99.4%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"41% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "41%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from TikTok"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="instagram" size={32} />
                              <strong>{"Instagram"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"97.0%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#FDEEDC",
                                color: "#9A4A0B",
                              }}
                            >
                              {"Slow"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"63% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "63%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from Instagram"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="youtube" size={32} />
                              <strong>{"YouTube"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"98.9%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"38% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "38%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from YouTube"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="facebook" size={32} />
                              <strong>{"Facebook"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"98.2%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"29% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "29%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from Facebook"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="x" size={32} />
                              <strong>{"X"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#FDE8E6",
                                  color: "#B42318",
                                }}
                              >
                                {"71.0%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Not used"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"88% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "88%", height: "6px", borderRadius: "3px", background: "#D97706" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="false"
                              aria-label="Allow downloads from X"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#CBD2DC",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "4px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="snapchat" size={32} />
                              <strong>{"Snapchat"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"96.5%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Not used"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"12% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "12%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from Snapchat"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <SocialIcon platform="linkedin" size={32} />
                              <strong>{"LinkedIn"}</strong>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  whiteSpace: "nowrap",
                                  background: "#E5F5EA",
                                  color: "#15803D",
                                }}
                              >
                                {"99.0%"}
                              </span>
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Healthy"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                whiteSpace: "nowrap",
                                background: "#FDEEDC",
                                color: "#9A4A0B",
                              }}
                            >
                              {"Limited"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <div style={{ width: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                              <span style={{ fontSize: "12px", color: "#4B5563" }}>{"9% of limit"}</span>
                              <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                <div
                                  style={{ width: "9%", height: "6px", borderRadius: "3px", background: "#047857" }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked="true"
                              aria-label="Allow downloads from LinkedIn"
                              style={{
                                width: "44px",
                                height: "26px",
                                borderRadius: "13px",
                                border: "0",
                                position: "relative",
                                cursor: "pointer",
                                background: "#047857",
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "22px",
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "9px",
                                  background: "#FFFFFF",
                                }}
                              ></span>
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }
}
