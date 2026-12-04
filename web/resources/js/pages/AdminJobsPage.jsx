import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { SkeletonStat, SkeletonCard, SkeletonTable } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Jobs and queue */
export default class AdminJobsPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      data: null,
    };
  }

  componentDidMount() {
    requireAdmin();
    api.admin.jobs().then((data) => {
      this.setState({ data, loading: false });
    }).catch(() => {
      this.setState({ loading: false });
    });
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
          <AdminSidebar current="jobs" />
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
                      {"Jobs and queue"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>
                      {
                        "Laravel queue workers processing downloads, splits, analysis, titles, posts and live recordings."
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
                        color: "#B42318",
                        border: "1px solid #F5C7C2",
                        fontSize: "13px",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {"Pause all queues"}
                    </button>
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
                      {"Restart workers"}
                    </button>
                  </div>
                </div>{" "}
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}
                >
                  {this.state.loading ? (
                    <>
                      <SkeletonStat />
                      <SkeletonStat />
                      <SkeletonStat />
                      <SkeletonStat />
                      <SkeletonStat />
                      <SkeletonStat />
                    </>
                  ) : (
                    <>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"downloads"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"8"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>{"waiting · 4 running · avg wait 6s"}</span>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"ffmpeg-split"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"11"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>
                      {"waiting · 3 running · avg wait 1m 40s"}
                    </span>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"scene-analysis"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"3"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>{"waiting · 2 running · avg wait 22s"}</span>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"ai-titles"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"2"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>{"waiting · 1 running · avg wait 4s"}</span>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"publish"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"0"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>{"waiting · 1 running · avg wait 1s"}</span>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: "500" }}>
                      {"live-recording"}
                    </span>
                    <span style={{ fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>{"0"}</span>
                    <span style={{ fontSize: "12px", color: "#4B5563" }}>{"waiting · 2 running · avg wait 0s"}</span>
                  </div>
                    </>
                  )}
                </div>
                <h2
                  style={{
                    margin: "0",
                    fontWeight: "800",
                    fontSize: "18px",
                    letterSpacing: "-0.02em",
                    marginTop: "4px",
                  }}
                >
                  {"Workers"}
                </h2>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}
                >
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-01"}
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
                        {"Busy"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"ffmpeg-split · job_8f2b02"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 82%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "82%", height: "6px", borderRadius: "3px", background: "#D97706" }}></div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-02"}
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
                        {"Busy"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"downloads · job_8f2b05"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 45%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "45%", height: "6px", borderRadius: "3px", background: "#047857" }}></div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-03"}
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
                        {"Busy"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"scene-analysis · job_8f2afe"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 64%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "64%", height: "6px", borderRadius: "3px", background: "#047857" }}></div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-04"}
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
                          background: "#EEF0F4",
                          color: "#374151",
                        }}
                      >
                        {"Idle"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Waiting for work"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 4%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "4%", height: "6px", borderRadius: "3px", background: "#047857" }}></div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-05"}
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
                        {"Busy"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"live-recording · stream_219"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 58%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "58%", height: "6px", borderRadius: "3px", background: "#047857" }}></div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                        {"worker-06"}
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
                          background: "#FDE8E6",
                          color: "#B42318",
                        }}
                      >
                        {"Stopped"}
                      </span>
                    </div>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Restarted 3 times in 10 min"}</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280" }}>{"CPU 0%"}</span>
                      <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                        <div style={{ width: "0%", height: "6px", borderRadius: "3px", background: "#047857" }}></div>
                      </div>
                    </div>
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
                      {"Failed jobs"}
                    </h2>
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
                      {"Retry all failed"}
                    </button>
                  </div>
                  {this.state.loading ? (
                    <div style={{ padding: "24px 20px" }}>
                      <SkeletonTable rows={5} cols={5} />
                    </div>
                  ) : v.jobs && v.jobs.length === 0 ? (
                    <div style={{ padding: "36px 20px" }}>
                      <EmptyState
                        type="jobs"
                        title="No failed jobs in queue"
                        description="All background worker jobs are processing smoothly with zero failures."
                      />
                    </div>
                  ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "820px", borderCollapse: "collapse", fontSize: "14px" }}>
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
                            {"Queue"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Source"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Error"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                            {"Tries"}
                          </th>
                          <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                              {"job_8f2a12"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"downloads"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"x.com/..."}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ color: "#B42318" }}>{"Source returned 403"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"3"}</td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Retry"}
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
                                {"Details"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                              {"job_8f29c3"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"publish"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"YouTube · 3 clips"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ color: "#B42318" }}>{"Token expired"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"1"}</td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Retry"}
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
                                {"Details"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                          <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                            <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "13px" }}>
                              {"job_8f2988"}
                            </span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"ffmpeg-split"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"lecture-4.mov · 2.8 GB"}</td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                            <span style={{ color: "#B42318" }}>{"Out of memory"}</span>
                          </td>
                          <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>{"2"}</td>
                          <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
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
                                {"Retry"}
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
                                {"Details"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  )}
                </section>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }
}
