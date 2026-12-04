import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Platforms */
export default class PublicPlatformsPage extends React.Component {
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
                {"Platform guide"}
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
                {"Every platform, and what works on each."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {
                  "Downloads depend on what each source makes accessible. Posting uses each platform's official connection, so you sign in on their page and we never see your password."
                }
              </p>
            </section>
          </div>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "8px",
              paddingBottom: "48px",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "20px",
            }}
          >
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="tiktok" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"TikTok"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Public videos. Watermark-free when the source offers it."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=tiktok"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"TikTok downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="instagram" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Instagram"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Reels and video posts. Posting needs a business or creator account."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=instagram"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Instagram downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="youtube" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"YouTube"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Videos and Shorts. Vertical clips post as Shorts."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=youtube"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"YouTube downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="facebook" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Facebook"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Videos and Reels. Posts to a Page you manage."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=facebook"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Facebook downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="x" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>{"X"}</h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Video posts to your timeline."}</p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=x"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"X downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="snapchat" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Snapchat"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Spotlight and public Stories."}</p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=snapchat"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Snapchat downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="pinterest" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Pinterest"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>{"Video Pins to your boards."}</p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=pinterest"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Pinterest downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="linkedin" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"LinkedIn"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Video posts to your profile or company page."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=linkedin"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"LinkedIn downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="threads" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Threads"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Video posts to your Threads profile."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=threads"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Threads downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="reddit" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Reddit"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Video posts to communities you can post in."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=reddit"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Reddit downloader"}
              </SmartLink>
            </article>
            <article
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform="vimeo" size={52} />
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Vimeo"}
                </h3>
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Download"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>{" "}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "#4B5563", fontWeight: "600" }}>{"Auto-post"}</span>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      whiteSpace: "nowrap",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {"Supported"}
                  </span>
                </div>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Videos where the owner allows downloads."}
              </p>{" "}
              <SmartLink
                href="PlatformDownloader.dc.html?slug=vimeo"
                style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700" }}
              >
                {"Vimeo downloader"}
              </SmartLink>
            </article>{" "}
            <article
              style={{
                background: "transparent",
                border: "2px dashed #CBD2DC",
                borderRadius: "24px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 auto",
                    width: "52px",
                    height: "52px",
                    borderRadius: "14px",
                    background: "#047857",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "800",
                    fontSize: "22px",
                  }}
                >
                  {"+"}
                </span>
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Your own files"}
                </h3>
              </div>{" "}
              <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                {"Upload MP4, MOV or WebM from your device and use every SmartSplit feature."}
              </p>{" "}
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  whiteSpace: "nowrap",
                  background: "#E5F5EA",
                  color: "#15803D",
                }}
              >
                {"Supported"}
              </span>
            </article>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "24px",
              paddingBottom: "72px",
            }}
          >
            <div
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "32px",
                display: "flex",
                flexWrap: "wrap",
                gap: "24px",
                alignItems: "flex-end",
              }}
            >
              <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <h2 style={{ margin: "0", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.03em" }}>
                  {"Missing a platform?"}
                </h2>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Tell us which one you need and we will let you know when it is ready."}
                </p>
              </div>{" "}
              <form
                style={{ flex: "2 1 480px", display: "flex", flexWrap: "wrap", gap: "10px" }}
                onSubmit={preventSubmit}
              >
                <label
                  htmlFor="rq-plat"
                  style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                  }}
                >
                  {"Platform name"}
                </label>
                <input
                  id="rq-plat"
                  type="text"
                  placeholder="Platform name"
                  style={{
                    flex: "1 1 180px",
                    minHeight: "52px",
                    boxSizing: "border-box",
                    padding: "0 14px",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                  }}
                />{" "}
                <label
                  htmlFor="rq-email"
                  style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                  }}
                >
                  {"Email"}
                </label>
                <input
                  id="rq-email"
                  type="email"
                  placeholder="you@example.com"
                  style={{
                    flex: "1 1 200px",
                    minHeight: "52px",
                    boxSizing: "border-box",
                    padding: "0 14px",
                    borderRadius: "12px",
                    border: "1px solid #CBD2DC",
                    background: "#FFFFFF",
                    color: "#111827",
                  }}
                />{" "}
                <button
                  type="submit"
                  style={{
                    background: "#047857",
                    color: "#FFFFFF",
                    boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                    minHeight: "52px",
                    padding: "0 22px",
                    borderRadius: "12px",
                    border: "0",
                    fontWeight: "800",
                    cursor: "pointer",
                  }}
                >
                  {"Request it"}
                </button>
              </form>
            </div>
          </section>{" "}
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
