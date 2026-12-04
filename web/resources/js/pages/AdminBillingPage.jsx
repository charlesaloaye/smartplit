import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Plans and billing */
export default class AdminBillingPage extends React.Component {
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
          <AdminSidebar current="billing" />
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
                      {"Plans and billing"}
                    </h1>
                    <p style={{ margin: "0", color: "#4B5563" }}>{"Plans, limits, revenue and running costs."}</p>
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
                      {"Payment provider"}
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
                      {"Monthly recurring revenue"}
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
                      {"$14,820"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>
                      {"Up 9% on last month"}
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
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#4B5563" }}>
                      {"Churn 2.1% this month"}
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
                      {"Trials converting"}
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
                      {"18%"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#15803D" }}>
                      {"Free to Premium, 30 days"}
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
                      {"Failed payments"}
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
                      {"9"}
                    </p>
                    <p style={{ margin: "0", fontSize: "12px", fontWeight: "600", color: "#9A4A0B" }}>
                      {"Retrying automatically"}
                    </p>
                  </div>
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
                          {"Plan limits"}
                        </h2>
                        <span style={{ fontSize: "13px", color: "#4B5563" }}>
                          {"Enforced on the server for every job"}
                        </span>
                      </div>
                      <div style={{ overflowX: "auto" }}>
                        <table
                          style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", fontSize: "14px" }}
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
                                {"Limit"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Free"}
                              </th>
                              <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}>
                                {"Premium"}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"Downloads per day"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f0"
                                >
                                  {"Downloads per day on Free"}
                                </label>
                                <input
                                  id="f0"
                                  type="text"
                                  defaultValue={String(getSetting("daily_download_limit_free", 5))}
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p0"
                                >
                                  {"Downloads per day on Premium"}
                                </label>
                                <input
                                  id="p0"
                                  type="text"
                                  defaultValue="100"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"Max file size"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f1"
                                >
                                  {"Max file size on Free"}
                                </label>
                                <input
                                  id="f1"
                                  type="text"
                                  defaultValue={getSetting("free_tier_max_upload_size_label", "500MB")}
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p1"
                                >
                                  {"Max file size on Premium"}
                                </label>
                                <input
                                  id="p1"
                                  type="text"
                                  defaultValue="4 GB"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"Processing minutes per month"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f2"
                                >
                                  {"Processing minutes per month on Free"}
                                </label>
                                <input
                                  id="f2"
                                  type="text"
                                  defaultValue="30"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p2"
                                >
                                  {"Processing minutes per month on Premium"}
                                </label>
                                <input
                                  id="p2"
                                  type="text"
                                  defaultValue={String(getSetting("pro_tier_processing_minutes", 600))}
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"AI minutes per month"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f3"
                                >
                                  {"AI minutes per month on Free"}
                                </label>
                                <input
                                  id="f3"
                                  type="text"
                                  defaultValue="10"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p3"
                                >
                                  {"AI minutes per month on Premium"}
                                </label>
                                <input
                                  id="p3"
                                  type="text"
                                  defaultValue="180"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"Clip history (days)"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f4"
                                >
                                  {"Clip history (days) on Free"}
                                </label>
                                <input
                                  id="f4"
                                  type="text"
                                  defaultValue={String(getSetting("retention_period_days_free", 7))}
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p4"
                                >
                                  {"Clip history (days) on Premium"}
                                </label>
                                <input
                                  id="p4"
                                  type="text"
                                  defaultValue="90"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                                <strong>{"Connected accounts"}</strong>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="f5"
                                >
                                  {"Connected accounts on Free"}
                                </label>
                                <input
                                  id="f5"
                                  type="text"
                                  defaultValue="1"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                <label
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                  htmlFor="p5"
                                >
                                  {"Connected accounts on Premium"}
                                </label>
                                <input
                                  id="p5"
                                  type="text"
                                  defaultValue="Unlimited"
                                  style={{
                                    minHeight: "44px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    color: "#111827",
                                    width: "140px",
                                    minHeight: "38px",
                                  }}
                                />
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", padding: "0 20px 18px" }}>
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
                          {"Discard"}
                        </button>
                        <button
                          type="button"
                          style={{
                            minHeight: "36px",
                            padding: "0 14px",
                            borderRadius: "10px",
                            background: "#047857",
                            color: "#FFFFFF",
                            boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                            border: "0",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {"Save limits"}
                        </button>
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
                          {"Recent payments"}
                        </h2>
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
                                {"Customer"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Plan"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Amount"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>
                                {"Status"}
                              </th>
                              <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}>
                                {"Date"}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>{"Grace Chapel Lagos"}</td>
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
                                    background: "#E7F6EE",
                                    color: "#065F46",
                                  }}
                                >
                                  {"Premium · yearly"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <strong>{"$190.00"}</strong>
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
                                  {"Paid"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                {"Today"}
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>{"Adaeze Obi"}</td>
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
                                    background: "#E7F6EE",
                                    color: "#065F46",
                                  }}
                                >
                                  {"Premium · monthly"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <strong>{"$19.00"}</strong>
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
                                  {"Paid"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle" }}>
                                {"Today"}
                              </td>
                            </tr>
                            <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                              <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>{"Esther Nwosu"}</td>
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
                                    background: "#E7F6EE",
                                    color: "#065F46",
                                  }}
                                >
                                  {"Premium · monthly"}
                                </span>
                              </td>
                              <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                                <strong>{"$19.00"}</strong>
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
                                    background: "#FDE8E6",
                                    color: "#B42318",
                                  }}
                                >
                                  {"Card declined"}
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
                          {"Costs this month"}
                        </h2>
                      </div>
                      <div style={{ padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700" }}>{"AI (titles, transcription)"}</span>
                            <span style={{ color: "#4B5563" }}>{"$820 of $1,000 · 82%"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "82%", height: "6px", borderRadius: "3px", background: "#D97706" }}
                            ></div>
                          </div>
                        </div>{" "}
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700" }}>{"Video processing (FFmpeg)"}</span>
                            <span style={{ color: "#4B5563" }}>{"$540 of $1,000 · 54%"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "54%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </div>{" "}
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                            <span style={{ fontWeight: "700" }}>{"Live streaming"}</span>
                            <span style={{ color: "#4B5563" }}>{"$155 of $500 · 31%"}</span>
                          </div>
                          <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                            <div
                              style={{ width: "31%", height: "6px", borderRadius: "3px", background: "#047857" }}
                            ></div>
                          </div>
                        </div>{" "}
                        <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                          {"AI costs are tracked apart from ordinary processing so you can price them separately."}
                        </p>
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
