import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Homepage */
export default class HomePage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      sourceTab: "link",
    };
  }

  renderVals() {
    var self = this;
    var url = this.state.url || "";
    var u = url.trim().toLowerCase();
    var list = [
      ["TikTok", /(^|[\/.])(tiktok\.com|vm\.tiktok\.com)/, true],
      ["Instagram", /(^|[\/.])(instagram\.com|instagr\.am)/, true],
      ["YouTube", /(^|[\/.])(youtube\.com|youtu\.be)/, true],
      ["Facebook", /(^|[\/.])(facebook\.com|fb\.watch)/, true],
      ["X", /(^|[\/.])(twitter\.com|x\.com)/, true],
      ["Snapchat", /(^|[\/.])snapchat\.com/, true],
      ["Pinterest", /(^|[\/.])(pinterest\.[a-z.]+|pin\.it)/, true],
      ["LinkedIn", /(^|[\/.])linkedin\.com/, true],
      ["Threads", /(^|[\/.])threads\.(net|com)/, true],
      ["Reddit", /(^|[\/.])(reddit\.com|redd\.it)/, true],
      ["Vimeo", /(^|[\/.])vimeo\.com/, true],
    ];
    var hit = null;
    for (var i = 0; i < list.length; i++) {
      if (u && list[i][1].test(u)) {
        hit = list[i];
        break;
      }
    }
    var chip = "flex: 0 0 auto; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; ";
    var sourceTab = this.state.sourceTab || "link";
    var v = {
      sourceTab: sourceTab,
      onTab: function (tab) {
        self.setState({ sourceTab: tab });
      },
      url: url,
      onUrl: function (e) {
        self.setState({ url: e.target.value });
      },
      hasBadge: true,
      canGo: false,
    };
    if (!u) {
      v.hasBadge = false;
      v.fieldBorder = "#E3E6EC";
      v.statusColor = "#6B7280";
      v.statusText = "We detect the platform as soon as you paste.";
    } else if (!hit) {
      v.badgeText = "Unrecognised";
      v.badgeStyle = chip + "background: #FDE8E6; color: #B42318;";
      v.fieldBorder = "#B42318";
      v.statusColor = "#B42318";
      v.statusText = "We could not recognise this link.";
    } else if (!hit[2]) {
      v.badgeText = hit[0];
      v.badgeStyle = chip + "background: #EEF0F4; color: #374151;";
      v.fieldBorder = "#CBD2DC";
      v.statusColor = "#9A4A0B";
      v.statusText = hit[0] + " detected. Support is coming soon.";
    } else {
      v.badgeText = hit[0];
      v.badgeStyle = chip + "background: #E5F5EA; color: #15803D;";
      v.fieldBorder = "#047857";
      v.statusColor = "#15803D";
      v.statusText = hit[0] + " detected. Loading download options...";
      v.canGo = true;
    }
    return v;
  }

  render() {
    const v = this.renderVals() || {};
    return (
      <>
        <div
          style={{
            background: "#F1F5F2",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "16px",
            lineHeight: "1.5",
          }}
        >
          <div style={{ background: "#E3F3EA" }}>
            <header style={{ borderBottom: "1px solid #CFE7DA" }}>
              <div
                style={{
                  maxWidth: "1200px",
                  margin: "0 auto",
                  padding: "0 24px",
                  minHeight: "72px",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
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
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "700",
                    fontSize: "20px",
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                    <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857"></rect>
                    <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2"></rect>
                  </svg>
                  {" SmartSplit "}
                </SmartLink>{" "}
                <nav
                  className="ss-nav"
                  aria-label="Primary"
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px" }}
                >
                  <SmartLink
                    href="PublicDownloader.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Downloader"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="PublicSmartSplit.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"SmartSplit Studio"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="PublicPlatforms.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Platforms"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="PublicPricing.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Pricing"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="Guides.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Guides"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="About.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"About"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="Contact.dc.html"
                    style={{
                      color: "#4B5563",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                      padding: "10px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Contact"}
                  </SmartLink>
                </nav>{" "}
                <details className="ss-menu" style={{ position: "relative" }}>
                  <summary
                    aria-label="Menu"
                    style={{
                      width: "44px",
                      height: "44px",
                      boxSizing: "border-box",
                      borderRadius: "12px",
                      border: "1px solid #CFE7DA",
                      background: "#FFFFFF",
                      color: "#111827",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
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
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M4 12h16M4 17h16"></path>
                    </svg>
                  </summary>
                  <nav
                    aria-label="Menu"
                    style={{
                      position: "absolute",
                      right: "0",
                      top: "52px",
                      zIndex: "30",
                      width: "260px",
                      boxSizing: "border-box",
                      padding: "8px",
                      borderRadius: "16px",
                      background: "#FFFFFF",
                      boxShadow: "0 20px 40px -12px rgba(16,24,40,0.25), 0 0 0 1px #EBEDF1",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <SmartLink
                      href="PublicDownloader.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"Downloader"}
                    </SmartLink>
                    <SmartLink
                      href="PublicSmartSplit.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"SmartSplit Studio"}
                    </SmartLink>
                    <SmartLink
                      href="PublicPlatforms.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"Platforms"}
                    </SmartLink>
                    <SmartLink
                      href="PublicPricing.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"Pricing"}
                    </SmartLink>
                    <SmartLink
                      href="Guides.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"Guides"}
                    </SmartLink>
                    <SmartLink
                      href="About.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"About"}
                    </SmartLink>
                    <SmartLink
                      href="Contact.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        borderRadius: "10px",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      {"Contact"}
                    </SmartLink>
                    <SmartLink
                      href="SignIn.dc.html"
                      style={{
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        marginTop: "4px",
                        borderTop: "1px solid #F0F2F4",
                        color: "#047857",
                        textDecoration: "none",
                        fontWeight: "800",
                      }}
                    >
                      {"Sign in"}
                    </SmartLink>
                  </nav>
                </details>{" "}
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <SmartLink
                    href="SignIn.dc.html"
                    className="ss-hide-phone"
                    style={{
                      color: "#111827",
                      textDecoration: "none",
                      fontSize: "15px",
                      padding: "10px 16px",
                      minHeight: "44px",
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {"Sign in"}
                  </SmartLink>{" "}
                  <SmartLink
                    href="SignUp.dc.html"
                    style={{
                      background: "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      textDecoration: "none",
                      fontWeight: "600",
                      fontSize: "15px",
                      padding: "10px 18px",
                      minHeight: "44px",
                      boxSizing: "border-box",
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {"Get started free"}
                  </SmartLink>
                </div>
              </div>
            </header>{" "}
            <section
              className="ss-hero"
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "88px 24px 72px",
                display: "flex",
                flexWrap: "wrap",
                gap: "56px",
                alignItems: "center",
              }}
            >
              <div style={{ flex: "1 1 460px", minWidth: "0", display: "flex", flexDirection: "column", gap: "24px" }}>
                <p
                  style={{
                    margin: "0",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "13px",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "#047857",
                  }}
                >
                  {"Downloader + clipping studio"}
                </p>{" "}
                <h1
                  className="ss-display-xl"
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    fontSize: "76px",
                    lineHeight: "1.0",
                    letterSpacing: "-0.045em",
                  }}
                >
                  {"Download it."}
                  <br />
                  {"Split it."}
                  <br />
                  {"Post it."}
                </h1>{" "}
                <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "520px" }}>
                  {
                    "Paste a link or upload a long video. SmartSplit cuts it into ready-to-share clips by duration, or suggests cut points from scene changes and pauses."
                  }
                </p>{" "}
                <form
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "14px",
                  }}
                  onSubmit={preventSubmit}
                >
                  <div role="tablist" aria-label="Source" style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={v.sourceTab === "link"}
                      onClick={() => v.onTab("link")}
                      style={{
                        minHeight: "40px",
                        padding: "0 14px",
                        borderRadius: "8px",
                        border: "0",
                        background: v.sourceTab === "link" ? "#EEF0F4" : "transparent",
                        color: v.sourceTab === "link" ? "#111827" : "#4B5563",
                        fontSize: "14px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {"Paste a link"}
                    </button>{" "}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={v.sourceTab === "upload"}
                      onClick={() => v.onTab("upload")}
                      style={{
                        minHeight: "40px",
                        padding: "0 14px",
                        borderRadius: "8px",
                        border: "0",
                        background: v.sourceTab === "upload" ? "#EEF0F4" : "transparent",
                        color: v.sourceTab === "upload" ? "#111827" : "#4B5563",
                        fontSize: "14px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {"Upload a video"}
                    </button>
                  </div>{" "}
                  {v.sourceTab === "upload" ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        minHeight: "56px",
                        boxSizing: "border-box",
                        padding: "10px 14px",
                        borderRadius: "10px",
                        border: "1.5px dashed #047857",
                        background: "#F7FBF9",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", color: "#374151" }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="17 8 12 3 7 8"></polyline>
                          <line x1="12" y1="3" x2="12" y2="15"></line>
                        </svg>
                        <span>{"Ready to split your local video (MP4, MOV, WebM up to 500MB)"}</span>
                      </div>
                      <SmartLink
                        href="/smartsplit"
                        style={{
                          minHeight: "38px",
                          padding: "0 14px",
                          borderRadius: "8px",
                          background: "#047857",
                          color: "#FFFFFF",
                          fontWeight: "700",
                          fontSize: "13px",
                          display: "inline-flex",
                          alignItems: "center",
                          textDecoration: "none",
                        }}
                      >
                        {"Open Studio"}
                      </SmartLink>
                    </div>
                  ) : (
                    <>
                      <label
                        htmlFor="hero-url"
                        style={{
                          position: "absolute",
                          width: "1px",
                          height: "1px",
                          overflow: "hidden",
                          clip: "rect(0 0 0 0)",
                        }}
                      >
                        {"Media link"}
                      </label>{" "}
                      <div
                        style={css(
                          `display: flex; align-items: center; gap: 10px; min-height: 56px; box-sizing: border-box; padding: 0 8px 0 16px; border-radius: 10px; border: 1px solid ${v.fieldBorder}; background: #F7F8F7`,
                        )}
                      >
                        <input
                          id="hero-url"
                          type="url"
                          value={v.url}
                          onChange={v.onUrl}
                          placeholder="Paste a link from any social platform"
                          aria-describedby="hero-status"
                          style={{
                            flex: "1",
                            minWidth: "0",
                            border: "0",
                            background: "transparent",
                            color: "#111827",
                            fontSize: "15px",
                            outline: "none",
                          }}
                        />{" "}
                        {v.hasBadge ? (
                          <>
                            <span style={css(v.badgeStyle)}>{v.badgeText}</span>
                          </>
                        ) : null}
                      </div>
                    </>
                  )}{" "}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      minHeight: "44px",
                    }}
                  >
                    <p
                      id="hero-status"
                      role="status"
                      style={css(`margin: 0; font-size: 14px; font-weight: 500; color: ${v.statusColor}`)}
                    >
                      {v.statusText}
                    </p>{" "}
                    {v.canGo ? (
                      <>
                        <SmartLink
                          href="Downloader.dc.html"
                          style={{
                            minHeight: "44px",
                            boxSizing: "border-box",
                            padding: "0 18px",
                            borderRadius: "10px",
                            background: "#047857",
                            color: "#FFFFFF",
                            boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                            textDecoration: "none",
                            fontWeight: "600",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
                          </svg>
                          {"See download options"}
                        </SmartLink>
                      </>
                    ) : null}
                  </div>
                </form>{" "}
                <p style={{ margin: "0", fontSize: "13px", color: "#6B7280" }}>
                  {
                    "Only download media you own or have permission to use. Watermark-free files are offered only when the source provides them."
                  }
                </p>
              </div>{" "}
              <div
                aria-hidden="true"
                style={{
                  flex: "1 1 440px",
                  minWidth: "0",
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "13px",
                    color: "#4B5563",
                  }}
                >
                  <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"podcast-interview-ep12.mp4"}</span>{" "}
                  <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{"01:12:48"}</span>
                </div>{" "}
                <div
                  style={{
                    height: "120px",
                    borderRadius: "12px",
                    background: "repeating-linear-gradient(90deg, #E6EAF0 0 26px, #EDF0F5 26px 52px)",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: "18%",
                      top: "0",
                      bottom: "0",
                      width: "2px",
                      background: "#047857",
                    }}
                  ></div>{" "}
                  <div
                    style={{
                      position: "absolute",
                      left: "41%",
                      top: "0",
                      bottom: "0",
                      width: "2px",
                      background: "#047857",
                    }}
                  ></div>{" "}
                  <div
                    style={{
                      position: "absolute",
                      left: "63%",
                      top: "0",
                      bottom: "0",
                      width: "2px",
                      background: "#E8731A",
                    }}
                  ></div>{" "}
                  <div
                    style={{
                      position: "absolute",
                      left: "82%",
                      top: "0",
                      bottom: "0",
                      width: "2px",
                      background: "#E8731A",
                    }}
                  ></div>{" "}
                  <div
                    style={{
                      position: "absolute",
                      left: "0",
                      right: "0",
                      bottom: "0",
                      height: "36px",
                      display: "flex",
                      alignItems: "flex-end",
                      gap: "3px",
                      padding: "0 6px 6px",
                    }}
                  >
                    <div style={{ flex: "1", height: "40%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "70%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "55%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "90%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "20%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "10%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "65%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "80%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "45%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "75%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "15%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "60%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "85%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "50%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "30%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "70%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "95%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "40%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "12%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                    <div style={{ flex: "1", height: "66%", background: "#CBD2DC", borderRadius: "1px" }}></div>
                  </div>
                </div>{" "}
                <div style={{ display: "flex", gap: "8px", fontSize: "12px", color: "#4B5563" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#047857" }}></span>
                    {"Scene change"}
                  </span>{" "}
                  <span style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "12px" }}>
                    <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#E8731A" }}></span>
                    {"Pause in speech"}
                  </span>
                </div>{" "}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px" }}>
                  <div
                    style={{
                      aspectRatio: "9 / 16",
                      borderRadius: "10px",
                      background: "#EDF0F5",
                      border: "1px solid #D5DAE2",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      padding: "8px",
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "11px",
                      color: "#374151",
                    }}
                  >
                    {"Clip 01"}
                    <br />
                    {"0:58"}
                  </div>{" "}
                  <div
                    style={{
                      aspectRatio: "9 / 16",
                      borderRadius: "10px",
                      background: "#EDF0F5",
                      border: "1px solid #D5DAE2",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      padding: "8px",
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "11px",
                      color: "#374151",
                    }}
                  >
                    {"Clip 02"}
                    <br />
                    {"1:04"}
                  </div>{" "}
                  <div
                    style={{
                      aspectRatio: "9 / 16",
                      borderRadius: "10px",
                      background: "#EDF0F5",
                      border: "2px solid #047857",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      padding: "8px",
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "11px",
                      color: "#111827",
                    }}
                  >
                    {"Clip 03"}
                    <br />
                    {"0:47"}
                  </div>{" "}
                  <div
                    style={{
                      aspectRatio: "9 / 16",
                      borderRadius: "10px",
                      background: "#EDF0F5",
                      border: "1px solid #D5DAE2",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "flex-end",
                      padding: "8px",
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "11px",
                      color: "#374151",
                    }}
                  >
                    {"Clip 04"}
                    <br />
                    {"1:00"}
                  </div>
                </div>
              </div>
            </section>
          </div>{" "}
          <section style={{ background: "#0F1A15" }}>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "28px 24px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px 24px",
              }}
            >
              <p style={{ margin: "0", fontSize: "14px", color: "#9FB0A8" }}>{"Built for"}</p>{" "}
              <p
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontSize: "20px",
                  fontWeight: "500",
                  color: "#FFFFFF",
                }}
              >
                {"Content creators"}
              </p>{" "}
              <p
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontSize: "20px",
                  fontWeight: "500",
                  color: "#FFFFFF",
                }}
              >
                {"Educators"}
              </p>{" "}
              <p
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontSize: "20px",
                  fontWeight: "500",
                  color: "#FFFFFF",
                }}
              >
                {"Pastors and churches"}
              </p>{" "}
              <p
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontSize: "20px",
                  fontWeight: "500",
                  color: "#FFFFFF",
                }}
              >
                {"Marketers"}
              </p>{" "}
              <p
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontSize: "20px",
                  fontWeight: "500",
                  color: "#FFFFFF",
                }}
              >
                {"Social media managers"}
              </p>
            </div>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "96px 24px 48px",
              display: "flex",
              flexDirection: "column",
              gap: "40px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "640px" }}>
              <h2
                className="ss-h2"
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  fontSize: "44px",
                  lineHeight: "1.05",
                  letterSpacing: "-0.035em",
                  letterSpacing: "-0.01em",
                }}
              >
                {"One workflow, from link to clip"}
              </h2>{" "}
              <p style={{ margin: "0", color: "#4B5563", fontSize: "17px" }}>
                {"No hopping between a downloader, an editor and a converter. Every step happens here."}
              </p>
            </div>{" "}
            <ol
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "16px",
              }}
            >
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#047857", fontSize: "13px" }}>
                  {"01"}
                </span>
                <h3
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    letterSpacing: "-0.02em",
                    fontSize: "19px",
                  }}
                >
                  {"Paste or upload"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                  {"Drop in a supported link or upload a video from your device."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#047857", fontSize: "13px" }}>
                  {"02"}
                </span>
                <h3
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    letterSpacing: "-0.02em",
                    fontSize: "19px",
                  }}
                >
                  {"Pick a path"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                  {"Preview the source, then choose Download, Fixed Split or Smart Highlights."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#047857", fontSize: "13px" }}>
                  {"03"}
                </span>
                <h3
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    letterSpacing: "-0.02em",
                    fontSize: "19px",
                  }}
                >
                  {"Set it up"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                  {"Choose clip length, output format and any analysis options."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#047857", fontSize: "13px" }}>
                  {"04"}
                </span>
                <h3
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    letterSpacing: "-0.02em",
                    fontSize: "19px",
                  }}
                >
                  {"Track progress"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                  {"Watch each job move through the queue. Leave the page and come back later."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#047857", fontSize: "13px" }}>
                  {"05"}
                </span>
                <h3
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    letterSpacing: "-0.02em",
                    fontSize: "19px",
                  }}
                >
                  {"Review and export"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                  {"Preview clips, nudge the cut points, then download one or all."}
                </p>
              </li>
            </ol>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "48px 24px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "20px",
            }}
          >
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "22px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#047857"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
              </svg>{" "}
              <h3
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  letterSpacing: "-0.02em",
                  fontSize: "24px",
                }}
              >
                {"Social Downloader"}
              </h3>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Inspect a link, see every format and resolution the source offers, and save the one you need."}
              </p>{" "}
              <SmartLink href="Downloader.dc.html" style={{ fontWeight: "500", fontSize: "15px", marginTop: "auto" }}>
                {"Open the downloader"}
              </SmartLink>
            </article>{" "}
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "22px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#047857"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="6" cy="6" r="3"></circle>
                <circle cx="6" cy="18" r="3"></circle>
                <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
              </svg>{" "}
              <h3
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  letterSpacing: "-0.02em",
                  fontSize: "24px",
                }}
              >
                {"SmartSplit Studio"}
              </h3>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Split by a fixed length, or let scene and silence detection suggest natural cut points."}
              </p>{" "}
              <SmartLink href="SmartSplit.dc.html" style={{ fontWeight: "500", fontSize: "15px", marginTop: "auto" }}>
                {"Try SmartSplit"}
              </SmartLink>
            </article>{" "}
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "22px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#047857"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"></path>
              </svg>{" "}
              <h3
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  letterSpacing: "-0.02em",
                  fontSize: "24px",
                }}
              >
                {"Clip Editor"}
              </h3>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>
                {"Preview every clip, adjust start and end points, pick a thumbnail and export."}
              </p>{" "}
              <SmartLink href="ClipEditor.dc.html" style={{ fontWeight: "500", fontSize: "15px", marginTop: "auto" }}>
                {"See the editor"}
              </SmartLink>
            </article>
          </section>{" "}
          <section
            id="platforms"
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "72px 24px 48px",
              display: "flex",
              flexDirection: "column",
              gap: "28px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "680px" }}>
              <h2
                className="ss-h2"
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  fontSize: "44px",
                  lineHeight: "1.05",
                  letterSpacing: "-0.035em",
                }}
              >
                {"Supported platforms"}
              </h2>{" "}
              <p style={{ margin: "0", color: "#4B5563", fontSize: "17px" }}>
                {
                  "What you can download depends on what each source makes accessible. Private, sign-in-only or protected media is not supported. "
                }
                <SmartLink href="PublicPlatforms.dc.html" style={{ fontWeight: "700" }}>
                  {"Full platform guide"}
                </SmartLink>
              </p>
            </div>{" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <SocialIcon platform="tiktok" size={36} />
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"TikTok"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                  {"Public videos. Watermark-free when the source offers it."}
                </p>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <SocialIcon platform="instagram" size={36} />
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"Instagram"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Reels and video posts."}</p>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <SocialIcon platform="facebook" size={36} />
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"Facebook"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Videos and Reels."}</p>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <SocialIcon platform="x" size={36} />
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"X"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Video posts."}</p>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <SocialIcon platform="vimeo" size={36} />
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"Vimeo"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                  {"Videos with downloads enabled by the owner."}
                </p>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "10px",
                        background: "#047857",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "800",
                        fontSize: "15px",
                      }}
                    >
                      {"+"}
                    </span>
                    <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800", letterSpacing: "-0.02em" }}>
                      {"Your own files"}
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
                <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                  {"Upload MP4, MOV or WebM directly from your device."}
                </p>
              </div>
            </div>
          </section>{" "}
          <section
            id="pricing"
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "72px 24px",
              display: "flex",
              flexDirection: "column",
              gap: "28px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "680px" }}>
              <h2
                className="ss-h2"
                style={{
                  margin: "0",
                  fontFamily: "Manrope, sans-serif",
                  fontWeight: "800",
                  fontSize: "44px",
                  lineHeight: "1.05",
                  letterSpacing: "-0.035em",
                }}
              >
                {"Start free. Upgrade when you need more."}
              </h2>{" "}
              <p style={{ margin: "0", color: "#4B5563", fontSize: "17px" }}>
                {"Every limit is shown in your dashboard: file size, processing minutes and storage. "}
                <SmartLink href="PublicPricing.dc.html" style={{ fontWeight: "700" }}>
                  {"Compare plans"}
                </SmartLink>
              </p>
            </div>{" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "22px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <h3
                    style={{
                      margin: "0",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: "800",
                      letterSpacing: "-0.02em",
                      fontSize: "24px",
                    }}
                  >
                    {"Free"}
                  </h3>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "40px", fontWeight: "700" }}>
                    {"$0"}
                  </p>
                  <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>{"For trying the full workflow."}</p>
                </div>{" "}
                <ul
                  style={{
                    listStyle: "none",
                    margin: "0",
                    padding: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    fontSize: "15px",
                  }}
                >
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Downloads"}</span>
                    <span>{getSetting("daily_download_limit_free", 5) + " per day"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Fixed-duration splitting"}</span>
                    <span>{"Up to " + getSetting("max_upload_size_free_mb", 500) + " MB per file"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Smart highlights"}</span>
                    <span>{"Limited trial"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Clip history"}</span>
                    <span>{getSetting("retention_free_clip_days", 7) + " days"}</span>
                  </li>
                  <li style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <span style={{ color: "#4B5563" }}>{"AI transcription"}</span>
                    <span>{"Limited trial"}</span>
                  </li>
                </ul>{" "}
                <SmartLink
                  href="Downloader.dc.html"
                  style={{
                    minHeight: "48px",
                    boxSizing: "border-box",
                    borderRadius: "10px",
                    border: "1px solid #CBD2DC",
                    color: "#111827",
                    textDecoration: "none",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {"Start free"}
                </SmartLink>
              </div>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "2px solid #047857",
                  borderRadius: "18px",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3
                      style={{
                        margin: "0",
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: "800",
                        letterSpacing: "-0.02em",
                        fontSize: "24px",
                      }}
                    >
                      {"Premium"}
                    </h3>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        padding: "4px 10px",
                        borderRadius: "999px",
                        background: "#047857",
                        color: "#FFFFFF",
                      }}
                    >
                      {"For regular publishers"}
                    </span>
                  </div>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "40px", fontWeight: "700" }}>
                    {"$" + getSetting("price_pro_monthly", 19)}
                    <span style={{ fontSize: "16px", fontWeight: "500", color: "#4B5563" }}>{" / month"}</span>
                  </p>
                  <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                    {"For teams and creators clipping every week."}
                  </p>
                </div>{" "}
                <ul
                  style={{
                    listStyle: "none",
                    margin: "0",
                    padding: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    fontSize: "15px",
                  }}
                >
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Downloads"}</span>
                    <span>{getSetting("daily_download_limit_pro", 100) + " per day"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Fixed-duration splitting"}</span>
                    <span>{"Larger files and batches"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Smart highlights"}</span>
                    <span>{getSetting("monthly_processing_mins_pro", 300) + " processing minutes"}</span>
                  </li>
                  <li
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      borderBottom: "1px solid #ECEEF2",
                      paddingBottom: "12px",
                    }}
                  >
                    <span style={{ color: "#4B5563" }}>{"Clip history"}</span>
                    <span>{getSetting("retention_premium_clip_days", 30) + " days"}</span>
                  </li>
                  <li style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <span style={{ color: "#4B5563" }}>{"AI transcription"}</span>
                    <span>{"Pay as you go"}</span>
                  </li>
                </ul>{" "}
                <SmartLink
                  href="Jobs.dc.html"
                  style={{
                    minHeight: "48px",
                    boxSizing: "border-box",
                    borderRadius: "10px",
                    background: "#047857",
                    color: "#FFFFFF",
                    boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                    textDecoration: "none",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {"Go Premium"}
                </SmartLink>
              </div>
            </div>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              padding: "24px 24px 96px",
              display: "flex",
              flexWrap: "wrap",
              gap: "40px",
            }}
          >
            <h2
              style={{
                flex: "1 1 280px",
                margin: "0",
                fontFamily: "Manrope, sans-serif",
                fontWeight: "800",
                letterSpacing: "-0.02em",
                fontSize: "32px",
                lineHeight: "1.15",
              }}
            >
              {"Questions"}
            </h2>{" "}
            <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column" }}>
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "600", fontSize: "17px" }}>
                  {"Do I need an account?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {"You can inspect links without one. Sign in to split videos, track jobs and keep your clip history."}
                </p>
              </details>{" "}
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "600", fontSize: "17px" }}>
                  {"Do you remove watermarks?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "No. When a source offers a version without a watermark, we show it as an option. We never edit watermarks out."
                  }
                </p>
              </details>{" "}
              <details style={{ borderTop: "1px solid #E3E6EC", borderBottom: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "600", fontSize: "17px" }}>
                  {"How long are my files kept?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "Temporary files are deleted automatically after your plan's retention period. You can remove them sooner from your dashboard."
                  }
                </p>
              </details>
            </div>
          </section>{" "}
          <footer style={{ borderTop: "1px solid #ECEEF2" }}>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "32px 24px",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                gap: "16px",
                fontSize: "14px",
                color: "#6B7280",
              }}
            >
              <p style={{ margin: "0" }}>{"SmartSplit"}</p>{" "}
              <nav aria-label="Footer" style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
                <SmartLink href="PublicDownloader.dc.html" style={{ color: "#4B5563" }}>
                  {"Downloader"}
                </SmartLink>
                <SmartLink href="PublicSmartSplit.dc.html" style={{ color: "#4B5563" }}>
                  {"SmartSplit Studio"}
                </SmartLink>
                <SmartLink href="PublicPlatforms.dc.html" style={{ color: "#4B5563" }}>
                  {"Platforms"}
                </SmartLink>
                <SmartLink href="PublicPricing.dc.html" style={{ color: "#4B5563" }}>
                  {"Pricing"}
                </SmartLink>
                <SmartLink href="Guides.dc.html" style={{ color: "#4B5563" }}>
                  {"Guides"}
                </SmartLink>
                <SmartLink href="About.dc.html" style={{ color: "#4B5563" }}>
                  {"About"}
                </SmartLink>
                <SmartLink href="Contact.dc.html" style={{ color: "#4B5563" }}>
                  {"Contact"}
                </SmartLink>
                <SmartLink href="/terms" style={{ color: "#4B5563" }}>
                  {"Terms"}
                </SmartLink>
                <SmartLink href="/privacy" style={{ color: "#4B5563" }}>
                  {"Privacy"}
                </SmartLink>
              </nav>
            </div>
          </footer>
        </div>
      </>
    );
  }
}
