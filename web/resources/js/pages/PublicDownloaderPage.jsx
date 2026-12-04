import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Downloader */
export default class PublicDownloaderPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
  }

  detect(raw) {
    var u = (raw || "").trim().toLowerCase();
    if (!u) return { key: "empty", name: "Multi-Platform" };
    var list = [
      ["youtube", "YouTube", /(^|[\/.])(youtube\.com|youtu\.be)/],
      ["instagram", "Instagram", /(^|[\/.])(instagram\.com|instagr\.am)/],
      ["tiktok", "TikTok", /(^|[\/.])(tiktok\.com|vm\.tiktok\.com)/],
      ["facebook", "Facebook", /(^|[\/.])(facebook\.com|fb\.watch)/],
      ["x", "X (Twitter)", /(^|[\/.])(twitter\.com|x\.com)/],
      ["snapchat", "Snapchat", /(^|[\/.])snapchat\.com/],
      ["pinterest", "Pinterest", /(^|[\/.])(pinterest\.[a-z.]+|pin\.it)/],
      ["linkedin", "LinkedIn", /(^|[\/.])linkedin\.com/],
      ["threads", "Threads", /(^|[\/.])threads\.(net|com)/],
      ["reddit", "Reddit", /(^|[\/.])(reddit\.com|redd\.it)/],
      ["vimeo", "Vimeo", /(^|[\/.])vimeo\.com/],
    ];
    for (var i = 0; i < list.length; i++) {
      if (list[i][2].test(u)) return { key: list[i][0], name: list[i][1] };
    }
    return { key: "unknown", name: "Media Link" };
  }

  renderVals() {
    var url = this.state.url !== undefined ? this.state.url : "";
    var d = this.detect(url);
    var self = this;
    return {
      url: url,
      platformName: d.name,
      statusText: url
        ? `${d.name} link detected. Ready to download.`
        : "Paste any link from YouTube, Instagram, TikTok, Facebook, X, or LinkedIn.",
      onUrlChange: function (e) {
        self.setState({ url: e.target.value });
      },
    };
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
            lineHeight: "1.55",
          }}
        >
          <div style={{ background: "#E3F3EA" }}>
            <header style={{ borderBottom: "1px solid #CFE7DA" }}>
              <div
                style={{
                  maxWidth: "1200px",
                  margin: "0 auto",
                  paddingLeft: "24px",
                  paddingRight: "24px",
                  minHeight: "72px",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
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
                    fontSize: "20px",
                    letterSpacing: "-0.02em",
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                    <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857"></rect>
                    <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2"></rect>
                  </svg>
                  {" SmartSplit"}
                </SmartLink>{" "}
                <nav
                  className="ss-nav"
                  aria-label="Primary"
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px" }}
                >
                  <SmartLink
                    href="PublicDownloader.dc.html"
                    aria-current="page"
                    style={{
                      color: "#111827",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "700",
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
                      fontWeight: "600",
                      padding: "0 14px",
                      minHeight: "44px",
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
                      fontWeight: "700",
                      fontSize: "15px",
                      padding: "0 18px",
                      minHeight: "44px",
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {"Get started free"}
                  </SmartLink>
                </div>
              </div>
            </header>{" "}
            <section
              data-hero="1"
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                paddingLeft: "24px",
                paddingRight: "24px",
                paddingTop: "88px",
                paddingBottom: "56px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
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
                {"Social Downloader"}
              </p>{" "}
              <h1
                className="ss-display"
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "64px",
                  lineHeight: "1.02",
                  letterSpacing: "-0.045em",
                  maxWidth: "900px",
                }}
              >
                {"Paste a link. We handle the rest."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {
                  "No buttons to hunt for. SmartSplit recognises the platform the moment you paste, then shows every format and quality the source makes available."
                }
              </p>{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  maxWidth: "720px",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <label
                  htmlFor="pub-url"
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
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minHeight: "60px",
                    boxSizing: "border-box",
                    padding: "0 10px 0 18px",
                    borderRadius: "14px",
                    border: "2px solid #047857",
                    background: "#FFFFFF",
                  }}
                >
                  <input
                    id="pub-url"
                    type="url"
                    value={v.url}
                    onChange={v.onUrlChange}
                    placeholder="Paste a link from YouTube, Instagram, TikTok, Facebook, X..."
                    style={{
                      flex: "1",
                      minWidth: "0",
                      border: "0",
                      background: "transparent",
                      color: "#111827",
                      fontSize: "16px",
                      outline: "none",
                    }}
                  />{" "}
                  <span
                    style={{
                      flex: "0 0 auto",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "13px",
                      fontWeight: "700",
                      padding: "5px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12l5 5 9-10"></path>
                    </svg>
                    {v.platformName}
                  </span>
                </div>{" "}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "0 6px",
                  }}
                >
                  <p role="status" style={{ margin: "0", fontSize: "14px", fontWeight: "600", color: "#15803D" }}>
                    {v.statusText}
                  </p>{" "}
                  <SmartLink href="Downloader.dc.html" style={{ fontSize: "14px", fontWeight: "700" }}>
                    {"Open the full downloader"}
                  </SmartLink>
                </div>
              </div>
            </section>
          </div>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "32px",
              paddingBottom: "48px",
              display: "flex",
              flexDirection: "column",
              gap: "28px",
            }}
          >
            <h2
              className="ss-h2"
              style={{
                margin: "0",
                fontWeight: "800",
                fontSize: "40px",
                lineHeight: "1.08",
                letterSpacing: "-0.035em",
              }}
            >
              {"How it works"}
            </h2>{" "}
            <ol
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "16px",
              }}
            >
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "#047857",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                >
                  {"01"}
                </span>
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                  {"Paste any supported link"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "15px" }}>
                  {"Copy the share link from the app and paste it here."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "#047857",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                >
                  {"02"}
                </span>
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                  {"We detect the platform"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "15px" }}>
                  {"No Inspect button. The source is recognised as you paste."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "#047857",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                >
                  {"03"}
                </span>
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                  {"Pick a quality"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "15px" }}>
                  {"Choose MP4 in the size you want, or MP3 for audio only."}
                </p>
              </li>
              <li
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    color: "#047857",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                >
                  {"04"}
                </span>
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                  {"Download or keep going"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563", fontSize: "15px" }}>
                  {"Save the file, or send it straight to SmartSplit to cut into clips."}
                </p>
              </li>
            </ol>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "48px",
              paddingBottom: "48px",
              display: "flex",
              flexWrap: "wrap",
              gap: "32px",
              alignItems: "flex-start",
            }}
          >
            <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <h2
                className="ss-h2"
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "40px",
                  lineHeight: "1.08",
                  letterSpacing: "-0.035em",
                }}
              >
                {"Formats you can save"}
              </h2>{" "}
              <p style={{ margin: "0", color: "#4B5563", fontSize: "17px" }}>
                {
                  "The options depend on what the source provides. Watermark-free files are offered only when the platform itself makes them available. We never edit watermarks out."
                }
              </p>{" "}
              <SmartLink href="PublicPlatforms.dc.html" style={{ fontWeight: "700" }}>
                {"See what each platform supports"}
              </SmartLink>
            </div>{" "}
            <div
              style={{
                flex: "999 1 560px",
                minWidth: "0",
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                overflow: "hidden",
              }}
            >
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", fontSize: "15px" }}>
                  <thead>
                    <tr
                      style={{
                        fontSize: "12px",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "#6B7280",
                      }}
                    >
                      <th scope="col" style={{ textAlign: "left", padding: "16px 22px" }}>
                        {"Format"}
                      </th>
                      <th scope="col" style={{ textAlign: "left", padding: "16px 12px" }}>
                        {"Quality"}
                      </th>
                      <th scope="col" style={{ textAlign: "left", padding: "16px 12px" }}>
                        {"Good for"}
                      </th>
                      <th scope="col" style={{ textAlign: "left", padding: "16px 22px" }}>
                        {"Notes"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <td style={{ padding: "16px 22px", fontWeight: "800" }}>{"MP4"}</td>
                      <td style={{ padding: "16px 12px" }}>{"1080p"}</td>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Best for posting"}</td>
                      <td style={{ padding: "16px 22px", color: "#15803D", fontWeight: "600" }}>
                        {"No watermark when offered"}
                      </td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <td style={{ padding: "16px 22px", fontWeight: "800" }}>{"MP4"}</td>
                      <td style={{ padding: "16px 12px" }}>{"720p"}</td>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Smaller file, quick to share"}</td>
                      <td style={{ padding: "16px 22px", color: "#15803D", fontWeight: "600" }}>
                        {"No watermark when offered"}
                      </td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <td style={{ padding: "16px 22px", fontWeight: "800" }}>{"MP3"}</td>
                      <td style={{ padding: "16px 12px" }}>{"128 kbps"}</td>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Audio only"}</td>
                      <td style={{ padding: "16px 22px", color: "#15803D", fontWeight: "600" }}>
                        {"For podcasts and sermons"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "48px",
              paddingBottom: "72px",
              display: "flex",
              flexWrap: "wrap",
              gap: "40px",
            }}
          >
            <h2
              style={{ flex: "1 1 280px", margin: "0", fontWeight: "800", fontSize: "32px", letterSpacing: "-0.03em" }}
            >
              {"Questions"}
            </h2>{" "}
            <div style={{ flex: "999 1 560px", minWidth: "0" }}>
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>{"Is it free?"}</summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {"Yes. The Free plan includes a daily download allowance. Premium raises it."}
                </p>
              </details>
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"Can I download private videos?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "No. Only public media the source makes accessible. Private, sign-in-only or protected media is not supported."
                  }
                </p>
              </details>
              <details style={{ borderTop: "1px solid #E3E6EC", borderBottom: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"Do you keep my files?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "Files are deleted automatically after your plan's retention period. You can remove them sooner from your dashboard."
                  }
                </p>
              </details>
            </div>
          </section>
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "24px",
              paddingBottom: "96px",
            }}
          >
            <div
              className="ss-cta"
              style={{
                borderRadius: "32px",
                background: "#047857",
                color: "#FFFFFF",
                padding: "56px 48px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "24px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxWidth: "560px" }}>
                <h2
                  className="ss-h2"
                  style={{
                    margin: "0",
                    fontWeight: "800",
                    fontSize: "40px",
                    lineHeight: "1.08",
                    letterSpacing: "-0.035em",
                  }}
                >
                  {"Your next week of posts is in one video."}
                </h2>
                <p style={{ margin: "0", fontSize: "17px", color: "#D1F0E1" }}>{"Start free. No card needed."}</p>
              </div>{" "}
              <SmartLink
                href="SignUp.dc.html"
                style={{
                  minHeight: "56px",
                  boxSizing: "border-box",
                  padding: "0 28px",
                  borderRadius: "14px",
                  background: "#FFFFFF",
                  color: "#065F46",
                  textDecoration: "none",
                  fontWeight: "800",
                  fontSize: "16px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {"Get started free"}
              </SmartLink>
            </div>
          </section>{" "}
          <footer style={{ background: "#0F1A15", color: "#C9D3CE" }}>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                paddingLeft: "24px",
                paddingRight: "24px",
                paddingTop: "64px",
                paddingBottom: "40px",
                display: "flex",
                flexWrap: "wrap",
                gap: "48px",
              }}
            >
              <div style={{ flex: "2 1 280px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <p
                  style={{
                    margin: "0",
                    color: "#FFFFFF",
                    fontWeight: "800",
                    fontSize: "22px",
                    letterSpacing: "-0.02em",
                  }}
                >
                  {"SmartSplit"}
                </p>{" "}
                <p style={{ margin: "0", maxWidth: "320px", fontSize: "14px" }}>
                  {"Download, split, react and post. One workflow from link to clip."}
                </p>
              </div>{" "}
              <nav
                aria-label="Product"
                style={{ flex: "1 1 160px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px" }}
              >
                <p
                  style={{
                    margin: "0 0 4px",
                    color: "#FFFFFF",
                    fontWeight: "800",
                    fontSize: "13px",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {"Product"}
                </p>{" "}
                <SmartLink href="PublicDownloader.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Downloader"}
                </SmartLink>
                <SmartLink href="PublicSmartSplit.dc.html" style={{ color: "#C9D3CE" }}>
                  {"SmartSplit Studio"}
                </SmartLink>
                <SmartLink href="PublicPlatforms.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Platforms"}
                </SmartLink>
                <SmartLink href="PublicPricing.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Pricing"}
                </SmartLink>
                <SmartLink href="Guides.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Guides"}
                </SmartLink>
              </nav>{" "}
              <nav
                aria-label="Company"
                style={{ flex: "1 1 160px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px" }}
              >
                <p
                  style={{
                    margin: "0 0 4px",
                    color: "#FFFFFF",
                    fontWeight: "800",
                    fontSize: "13px",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {"Company"}
                </p>{" "}
                <SmartLink href="About.dc.html" style={{ color: "#C9D3CE" }}>
                  {"About"}
                </SmartLink>
                <SmartLink href="Contact.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Contact"}
                </SmartLink>
              </nav>{" "}
              <nav
                aria-label="Legal"
                style={{ flex: "1 1 160px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px" }}
              >
                <p
                  style={{
                    margin: "0 0 4px",
                    color: "#FFFFFF",
                    fontWeight: "800",
                    fontSize: "13px",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {"Legal"}
                </p>{" "}
                <SmartLink href="/terms" style={{ color: "#C9D3CE" }}>
                  {"Terms"}
                </SmartLink>
                <SmartLink href="/privacy" style={{ color: "#C9D3CE" }}>
                  {"Privacy"}
                </SmartLink>
                <SmartLink href="Contact.dc.html" style={{ color: "#C9D3CE" }}>
                  {"Copyright requests"}
                </SmartLink>
              </nav>
            </div>{" "}
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                paddingLeft: "24px",
                paddingRight: "24px",
                paddingTop: "20px",
                paddingBottom: "28px",
                borderTop: "1px solid #22302A",
                fontSize: "13px",
                color: "#9FB0A8",
              }}
            >
              {getSetting("company_copyright_notice", "SmartSplit Inc. Only download media you own or have permission to use.")}
            </div>
          </footer>
        </div>
      </>
    );
  }
}
