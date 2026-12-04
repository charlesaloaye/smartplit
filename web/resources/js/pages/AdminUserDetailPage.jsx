import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - User */
export default class AdminUserDetailPage extends React.Component {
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
          <AdminSidebar current="users" />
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
                      {"User details"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>
                      <SmartLink href="AdminUsers.dc.html" style={{ fontWeight: "700" }}>
                        {"Users"}
                      </SmartLink>
                      {" / Adaeze Obi"}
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
                        color: "#B42318",
                        border: "1px solid #F5C7C2",
                        fontSize: "13px",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {"Delete account"}
                    </button>
                  </div>
                </div>{" "}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "22px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "18px",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 auto",
                      width: "64px",
                      height: "64px",
                      borderRadius: "32px",
                      background: "#E7F6EE",
                      color: "#065F46",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "800",
                      fontSize: "13px",
                    }}
                  >
                    {"AO"}
                  </span>{" "}
                  <div style={{ flex: "1 1 260px", minWidth: "0" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontWeight: "800", fontSize: "24px", letterSpacing: "-0.02em" }}>
                        {"Adaeze Obi"}
                      </h2>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          fontSize: "12px",
                          fontWeight: "700",
                          padding: "3px 10px",
                          borderRadius: "999px",
                          whiteSpace: "nowrap",
                          background: "#E7F6EE",
                          color: "#065F46",
                        }}
                      >
                        {"Premium"}
                      </span>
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
                        {"Active"}
                      </span>
                    </div>
                    <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                      {"adaeze@example.com · joined Jan 2026 · user ID "}
                      <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"usr_4c19e2"}</span>
                    </p>
                  </div>{" "}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <button
                      type="button"
                      style={{
                        minHeight: "36px",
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
                      {"Sign in as user"}
                    </button>
                    <button
                      type="button"
                      style={{
                        minHeight: "36px",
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
                      {"Change plan"}
                    </button>
                    <button
                      type="button"
                      style={{
                        minHeight: "36px",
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
                      {"Reset quota"}
                    </button>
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
                      {"Suspend"}
                    </button>
                  </div>
                </section>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
                  <div
                    style={{
                      flex: "999 1 560px",
                      minWidth: "0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "20px",
                    }}
                  >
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
                          {"Usage this period"}
                        </h2>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "0 20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                          <span style={{ fontWeight: "700" }}>{"Downloads today"}</span>
                          <span style={{ color: "#4B5563" }}>{`2 of ${getSetting("daily_download_limit_free", 5)}`}</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                          <div
                            style={{ width: "40%", height: "6px", borderRadius: "3px", background: "#047857" }}
                          ></div>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "0 20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                          <span style={{ fontWeight: "700" }}>{"Processing minutes"}</span>
                          <span style={{ color: "#4B5563" }}>{`412 of ${getSetting("pro_tier_processing_minutes", 600)} this month`}</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                          <div
                            style={{ width: "68%", height: "6px", borderRadius: "3px", background: "#047857" }}
                          ></div>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "0 20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                          <span style={{ fontWeight: "700" }}>{"Storage"}</span>
                          <span style={{ color: "#4B5563" }}>{`6.1 GB of ${getSetting("storage_limit_pro_gb", 10)} GB`}</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                          <div
                            style={{ width: "61%", height: "6px", borderRadius: "3px", background: "#047857" }}
                          ></div>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", padding: "0 20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                          <span style={{ fontWeight: "700" }}>{"AI minutes"}</span>
                          <span style={{ color: "#4B5563" }}>{"38 of 180"}</span>
                        </div>
                        <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                          <div
                            style={{ width: "22%", height: "6px", borderRadius: "3px", background: "#047857" }}
                          ></div>
                        </div>
                      </div>
                      <div style={{ height: "6px" }}></div>
                    </section>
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
                          {"Recent jobs"}
                        </h2>
                        <SmartLink href="AdminJobs.dc.html" style={{ fontSize: "13px", fontWeight: "700" }}>
                          {"All jobs"}
                        </SmartLink>
                      </div>
                      <div style={{ overflowX: "auto" }}>
                        <table
                          style={{ width: "100%", minWidth: "640px", borderCollapse: "collapse", fontSize: "14px" }}
                        >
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
                                {"Job"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Type"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Source"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Status"}
                              </th>
                              <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}>
                                {"When"}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                                  {"job_8f2a91"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Split"}</td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"podcast-interview-ep12.mp4"}</td>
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
                                  {"Completed"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                {"Today, 11:20"}
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                                  {"job_8f2a77"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Download"}</td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"tiktok.com/@..."}</td>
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
                                  {"Completed"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                {"Today, 10:02"}
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                                  {"job_8f29c3"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"Publish"}</td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"3 clips to YouTube"}</td>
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
                                    background: "#FDE8E6",
                                    color: "#B42318",
                                  }}
                                >
                                  {"Failed: token expired"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                {"Yesterday"}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                  <div
                    style={{ flex: "1 1 340px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}
                  >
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
                          {"Connected accounts"}
                        </h2>
                      </div>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0 0 6px" }}>
                        <li
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <SocialIcon platform="tiktok" size={32} />
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"TikTok"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>{"@adaeze.creates"}</p>
                          </div>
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
                            {"Posting and live"}
                          </span>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <SocialIcon platform="instagram" size={32} />
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"Instagram"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>{"@adaeze.obi"}</p>
                          </div>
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
                            {"Posting only"}
                          </span>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <SocialIcon platform="youtube" size={32} />
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"YouTube"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>{"Adaeze Obi"}</p>
                          </div>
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
                            {"Token expired"}
                          </span>
                        </li>
                      </ul>
                    </section>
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
                          {"Activity"}
                        </h2>
                      </div>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0 0 6px" }}>
                        <li
                          style={{
                            display: "flex",
                            gap: "12px",
                            padding: "10px 20px",
                            borderTop: "1px solid #F0F2F4",
                            fontSize: "13px",
                          }}
                        >
                          <span style={{ flex: "0 0 96px", color: "#6B7280" }}>{"Today, 11:21"}</span>
                          <span>{"Published 3 clips to TikTok"}</span>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            gap: "12px",
                            padding: "10px 20px",
                            borderTop: "1px solid #F0F2F4",
                            fontSize: "13px",
                          }}
                        >
                          <span style={{ flex: "0 0 96px", color: "#6B7280" }}>{"Today, 09:40"}</span>
                          <span>{"Signed in from Lagos, Chrome"}</span>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            gap: "12px",
                            padding: "10px 20px",
                            borderTop: "1px solid #F0F2F4",
                            fontSize: "13px",
                          }}
                        >
                          <span style={{ flex: "0 0 96px", color: "#6B7280" }}>{"21 Oct"}</span>
                          <span>{"Upgraded to Premium"}</span>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            gap: "12px",
                            padding: "10px 20px",
                            borderTop: "1px solid #F0F2F4",
                            fontSize: "13px",
                          }}
                        >
                          <span style={{ flex: "0 0 96px", color: "#6B7280" }}>{"14 Oct"}</span>
                          <span>{"Connected YouTube"}</span>
                        </li>
                      </ul>
                    </section>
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
                          {"Staff note"}
                        </h2>
                      </div>
                      <div style={{ padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: "10px" }}>
                        <label
                          htmlFor="note"
                          style={{
                            position: "absolute",
                            width: "1px",
                            height: "1px",
                            overflow: "hidden",
                            clip: "rect(0 0 0 0)",
                          }}
                        >
                          {"Staff note"}
                        </label>
                        <textarea
                          id="note"
                          rows="3"
                          placeholder="Only staff can see this"
                          style={{
                            boxSizing: "border-box",
                            padding: "12px",
                            borderRadius: "10px",
                            border: "1px solid #CBD2DC",
                            resize: "vertical",
                            color: "#111827",
                          }}
                        ></textarea>
                        <button
                          type="button"
                          style={{
                            minHeight: "36px",
                            padding: "0 14px",
                            borderRadius: "10px",
                            background: "#111827",
                            color: "#FFFFFF",
                            border: "0",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {"Save note"}
                        </button>
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }
}
