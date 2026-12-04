import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Reports */
export default class AdminReportsPage extends React.Component {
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
          <AdminSidebar current="reports" />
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
                      {"Reports"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>
                      {"Copyright requests and abuse flags that need a decision."}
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
                      {"Export log"}
                    </button>
                  </div>
                </div>{" "}
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}
                >
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", color: "#4B5563" }}>
                      {"Open reports"}
                    </p>
                    <p
                      style={{
                        margin: "0",
                        fontWeight: "800",
                        fontSize: "30px",
                        letterSpacing: "-0.03em",
                        lineHeight: "1.1",
                      }}
                    >
                      {"4"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#9A4A0B" }}>
                      {"Oldest 2 days"}
                    </p>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", color: "#4B5563" }}>
                      {"Resolved, 30 days"}
                    </p>
                    <p
                      style={{
                        margin: "0",
                        fontWeight: "800",
                        fontSize: "30px",
                        letterSpacing: "-0.03em",
                        lineHeight: "1.1",
                      }}
                    >
                      {"57"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>
                      {"Median 19 hours"}
                    </p>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", color: "#4B5563" }}>
                      {"Accounts suspended, 30 days"}
                    </p>
                    <p
                      style={{
                        margin: "0",
                        fontWeight: "800",
                        fontSize: "30px",
                        letterSpacing: "-0.03em",
                        lineHeight: "1.1",
                      }}
                    >
                      {"6"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#4B5563" }}>
                      {"For repeated abuse"}
                    </p>
                  </div>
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
                      {"Report queue"}
                    </h2>
                  </div>
                  {v.reports && v.reports.length === 0 ? (
                    <div style={{ padding: "30px 20px" }}>
                      <EmptyState
                        type="reports"
                        title="No reports in queue"
                        description="All user and copyright reports have been resolved or dismissed. New reports will appear here automatically."
                      />
                    </div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "1080px", borderCollapse: "collapse", fontSize: "14px" }}>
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
                            {"Type"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"From"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Link"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Reason"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Received"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Status"}
                          </th>
                          <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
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
                              {"Copyright"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <strong>{"Lumen Records"}</strong>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>
                              {"tiktok.com/@.../video/741..."}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            {"Clip reposted without permission"}
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"2 days ago"}</td>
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
                              {"New"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Remove content"}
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
                                {"Reject"}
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
                                {"Reply"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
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
                              {"Copyright"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <strong>{"Ade Films Ltd"}</strong>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>
                              {"youtube.com/watch?v=..."}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            {"Full film downloaded and reposted"}
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"1 day ago"}</td>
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
                              {"New"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Remove content"}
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
                                {"Reject"}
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
                                {"Reply"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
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
                              {"Abuse"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <strong>{"Automatic check"}</strong>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>
                              {"User usr_77ab10"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            {"900 downloads in 10 minutes"}
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"5 hours ago"}</td>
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
                              {"New"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Remove content"}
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
                                {"Reject"}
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
                                {"Reply"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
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
                              {"Copyright"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <strong>{"N. Bello"}</strong>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>
                              {"instagram.com/reel/..."}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            {"My reel used in a reaction video"}
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"3 hours ago"}</td>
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
                              {"In review"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Remove content"}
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
                                {"Reject"}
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
                                {"Reply"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  )}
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
                      {"How reports are handled"}
                    </h2>
                  </div>
                  <div
                    style={{
                      padding: "0 20px 20px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      fontSize: "14px",
                      color: "#374151",
                    }}
                  >
                    <p style={{ margin: "0" }}>
                      {`Copyright reports come from the Contact page and the copyright email. Aim to answer within ${getSetting("support_reply_days", 2)} business days.`}
                    </p>
                    <p style={{ margin: "0" }}>
                      {"Removing content deletes the files and clips, stops any scheduled posts and emails both sides."}
                    </p>
                    <SmartLink href="Contact.dc.html" style={{ fontWeight: "700" }}>
                      {"See the public report form"}
                    </SmartLink>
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
