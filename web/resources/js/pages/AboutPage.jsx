import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - About */
export default class AboutPage extends React.Component {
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
                {"About us"}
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
                {"We help people turn long videos into posts that get watched."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {
                  "Sermons, lessons, podcasts and livestreams hold dozens of great moments. Finding them, cutting them and posting them takes hours. SmartSplit does it in minutes."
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
              paddingTop: "16px",
              paddingBottom: "48px",
              display: "flex",
              flexWrap: "wrap",
              gap: "40px",
            }}
          >
            <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: "16px" }}>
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
                {"Why we built it"}
              </h2>{" "}
              <p style={{ margin: "0", color: "#374151", fontSize: "17px" }}>
                {
                  "SmartSplit was founded by Charles Aloaye, a senior software engineer who has spent his career building tools that make complex work feel simple."
                }
              </p>{" "}
              <p style={{ margin: "0", color: "#374151", fontSize: "17px" }}>
                {
                  "Charles ran into the problem himself. There was no single place to go live, split long videos into clips, create new content and make quick edits. Every step meant a different app, another upload and more time lost moving files around instead of creating."
                }
              </p>{" "}
              <p style={{ margin: "0", color: "#374151", fontSize: "17px" }}>
                {
                  "So he built the tool he wished existed. SmartSplit brings streaming, downloading, clipping, reactions, editing and posting into one clear workflow, so a single recording can become a week of content in minutes."
                }
              </p>{" "}
              <p style={{ margin: "0", color: "#374151", fontSize: "17px" }}>
                {"Our goal is simple: give creators their time back, so they can focus on the message, not the tools."}
              </p>{" "}
              <div style={{ display: "flex", alignItems: "center", gap: "14px", marginTop: "8px" }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: "52px",
                    height: "52px",
                    borderRadius: "26px",
                    background: "#047857",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "800",
                    fontSize: "17px",
                  }}
                >
                  {"CA"}
                </span>{" "}
                <div>
                  <p style={{ margin: "0", fontWeight: "800", fontSize: "16px" }}>{"Charles Aloaye"}</p>
                  <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                    {"Founder · Senior software engineer"}
                  </p>
                </div>
              </div>
            </div>{" "}
            <div
              style={{
                flex: "1 1 360px",
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "32px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              <p style={{ margin: "0", fontWeight: "800", fontSize: "18px" }}>{"Who it is for"}</p>{" "}
              <ul
                style={{
                  margin: "0",
                  padding: "0",
                  listStyle: "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  fontWeight: "600",
                }}
              >
                <li>{"Content creators growing on short video"}</li>
                <li>{"Pastors and churches sharing messages all week"}</li>
                <li>{"Educators turning lectures into lessons"}</li>
                <li>{"Marketers and social media managers"}</li>
              </ul>
            </div>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "24px",
              paddingBottom: "48px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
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
              {"What we stand for"}
            </h2>{" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
              <article
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Fast by default"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Paste a link and the work starts. No extra clicks, no hunting for buttons."}
                </p>
              </article>
              <article
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Honest about rights"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"We only fetch media sources make accessible, and we never edit watermarks out."}
                </p>
              </article>
              <article
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <h3 style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Private by design"}
                </h3>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Files are deleted automatically. We never see your social media passwords."}
                </p>
              </article>
            </div>
          </section>{" "}
          <section
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "24px",
              paddingBottom: "48px",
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
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <p style={{ margin: "0", fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {getSetting("company_name", "SmartSplit Technologies Inc.")}
                </p>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {getSetting("company_registered_address", "100 Innovation Way, Suite 400") +
                    " · " +
                    getSetting("company_city_country", "San Francisco, CA 94105, USA")}
                </p>
              </div>{" "}
              <SmartLink
                href="Contact.dc.html"
                style={{
                  minHeight: "48px",
                  boxSizing: "border-box",
                  padding: "0 20px",
                  borderRadius: "12px",
                  border: "1px solid #CBD2DC",
                  background: "#FFFFFF",
                  color: "#111827",
                  textDecoration: "none",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {"Get in touch"}
              </SmartLink>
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
              {getSetting("company_copyright_notice", "SmartSplit Technologies Inc. Only download media you own or have permission to use.")}
            </div>
          </footer>
        </div>
      </>
    );
  }
}
