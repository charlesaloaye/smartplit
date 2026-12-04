import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { Skeleton, SkeletonStat, SkeletonCard, SkeletonTable } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Overview */
export default class AdminOverviewPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      overview: null,
      loading: true,
      timeRange: "week",
    };
  }

  async componentDidMount() {
    const user = requireAdmin();
    if (!user) return;
    try {
      const data = await api.admin.overview();
      this.setState({ overview: data, loading: false });
    } catch {
      this.setState({ loading: false });
    }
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
          <AdminSidebar current="overview" />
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
                      {"Overview"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>{"Thursday, 22 October · all times Africa/Lagos"}</p>
                  </div>{" "}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => window.print()}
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
                      {"Export report"}
                    </button>
                  </div>
                </div>{" "}
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}
                >
                  {this.state.loading ? (
                    <>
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
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", fontWeight: "600", color: "#4B5563" }}>
                      {"Active users today"}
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
                      {"3,412"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>
                      {"Up 8% on yesterday"}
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
                      {"New sign-ups, 7 days"}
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
                      {"1,208"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>{"Up 15%"}</p>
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
                      {"Premium subscribers"}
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
                      {"642"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>
                      {"11 new this week"}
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
                      {"Failed jobs, 24 hours"}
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
                      {"1.8%"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#9A4A0B" }}>
                      {"Above the 1% target"}
                    </p>
                  </div>
                  </>
                  )}
                </div>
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
                          {"Jobs per day"}
                        </h2>
                        <button
                          type="button"
                          onClick={() =>
                            this.setState((prev) => ({
                              timeRange: prev.timeRange === "month" ? "week" : "month",
                            }))
                          }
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
                          {this.state.timeRange === "month" ? "This month" : "This week"}
                        </button>
                      </div>
                      <div style={{ padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div style={{ display: "flex", gap: "20px", fontSize: "13px", color: "#4B5563" }}>
                          <span>
                            <strong style={{ fontSize: "22px", color: "#111827", letterSpacing: "-0.02em" }}>
                              {"48,210"}
                            </strong>
                            {" jobs this week"}
                          </span>
                          <span style={{ color: "#15803D", fontWeight: "700" }}>{"Up 12% on last week"}</span>
                        </div>{" "}
                        <div
                          role="img"
                          aria-label="Jobs per day this week, highest on Sunday"
                          style={{
                            height: "200px",
                            display: "flex",
                            gap: "14px",
                            alignItems: "flex-end",
                            paddingTop: "8px",
                            borderBottom: "1px solid #F0F2F4",
                          }}
                        >
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "62%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Mon"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "70%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Tue"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "66%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Wed"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "81%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Thu"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "74%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Fri"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "52%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#9DDCBD",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Sat"}</span>
                          </div>
                          <div
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              height: "100%",
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                maxWidth: "44px",
                                height: "95%",
                                borderRadius: "8px 8px 3px 3px",
                                background: "#047857",
                              }}
                            ></div>
                            <span style={{ fontSize: "12px", color: "#4B5563", fontWeight: "600" }}>{"Sun"}</span>
                          </div>
                        </div>{" "}
                        <div
                          style={{ display: "flex", flexWrap: "wrap", gap: "16px", fontSize: "12px", color: "#4B5563" }}
                        >
                          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span
                              style={{ width: "10px", height: "10px", borderRadius: "3px", background: "#9DDCBD" }}
                            ></span>
                            {"Downloads, splits, reactions and posts"}
                          </span>
                          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span
                              style={{ width: "10px", height: "10px", borderRadius: "3px", background: "#047857" }}
                            ></span>
                            {"Today"}
                          </span>
                        </div>
                      </div>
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
                          {"Needs your attention"}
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
                          <span
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "4px",
                              background: "#B42318",
                              flex: "0 0 auto",
                            }}
                          ></span>
                          <p style={{ flex: "1", margin: "0", fontSize: "14px" }}>
                            <strong>{"X downloads failing."}</strong>{" "}
                            <span style={{ color: "#4B5563" }}>{"29% errors in the last hour."}</span>
                          </p>
                          <SmartLink
                            href="AdminPlatforms.dc.html"
                            style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap" }}
                          >
                            {"Check platform"}
                          </SmartLink>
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
                          <span
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "4px",
                              background: "#9A4A0B",
                              flex: "0 0 auto",
                            }}
                          ></span>
                          <p style={{ flex: "1", margin: "0", fontSize: "14px" }}>
                            <strong>{"4 copyright reports open."}</strong>{" "}
                            <span style={{ color: "#4B5563" }}>{"Oldest is 2 days old."}</span>
                          </p>
                          <SmartLink
                            href="AdminReports.dc.html"
                            style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap" }}
                          >
                            {"Review"}
                          </SmartLink>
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
                          <span
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "4px",
                              background: "#9A4A0B",
                              flex: "0 0 auto",
                            }}
                          ></span>
                          <p style={{ flex: "1", margin: "0", fontSize: "14px" }}>
                            <strong>{"ffmpeg-split queue is busy."}</strong>{" "}
                            <span style={{ color: "#4B5563" }}>{"11 jobs waiting."}</span>
                          </p>
                          <SmartLink
                            href="AdminJobs.dc.html"
                            style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap" }}
                          >
                            {"Open queue"}
                          </SmartLink>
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
                          <span
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "4px",
                              background: "#4B5563",
                              flex: "0 0 auto",
                            }}
                          ></span>
                          <p style={{ flex: "1", margin: "0", fontSize: "14px" }}>
                            <strong>{"AI spend at 82% of budget."}</strong>{" "}
                            <span style={{ color: "#4B5563" }}>
                              {(() => {
                                const now = new Date();
                                const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                                const left = Math.max(1, total - now.getDate());
                                return `${left} days left in the month.`;
                              })()}
                            </span>
                          </p>
                          <SmartLink
                            href="AdminBilling.dc.html"
                            style={{ fontSize: "13px", fontWeight: "700", whiteSpace: "nowrap" }}
                          >
                            {"See costs"}
                          </SmartLink>
                        </li>
                      </ul>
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
                          {"Platform health"}
                        </h2>
                        <SmartLink href="AdminPlatforms.dc.html" style={{ fontSize: "13px", fontWeight: "700" }}>
                          {"All platforms"}
                        </SmartLink>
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
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"TikTok · Downloads"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                              {"99.4% success, last hour"}
                            </p>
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
                            {"Healthy"}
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
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"Instagram · Posting"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                              {"92.1% success, last hour"}
                            </p>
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
                            {"Slow responses"}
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
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"YouTube · Live"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                              {"100% success, last hour"}
                            </p>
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
                            {"Healthy"}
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
                          <SocialIcon platform="facebook" size={32} />
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"Facebook · Posting"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                              {"98.8% success, last hour"}
                            </p>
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
                            {"Healthy"}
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
                          <SocialIcon platform="x" size={32} />
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>{"X · Downloads"}</p>
                            <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                              {"71.0% success, last hour"}
                            </p>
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
                            {"Errors rising"}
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
                          {"Queues"}
                        </h2>
                        <SmartLink href="AdminJobs.dc.html" style={{ fontSize: "13px", fontWeight: "700" }}>
                          {"Open"}
                        </SmartLink>
                      </div>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0 0 6px" }}>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"downloads"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"8 waiting · 4 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "40%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"ffmpeg-split"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"11 waiting · 3 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "70%", height: "6px", borderRadius: "3px", background: "#F5B94A" }}
                            ></div>
                          </div>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"scene-analysis"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"3 waiting · 2 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "30%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"ai-titles"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"2 waiting · 1 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "15%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"publish"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"0 waiting · 1 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "5%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </li>
                        <li
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            padding: "12px 20px",
                            borderTop: "1px solid #F0F2F4",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: "500" }}>
                              {"live-recording"}
                            </span>
                            <span style={{ color: "#4B5563" }}>{"0 waiting · 2 running"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "20%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </li>
                      </ul>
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
