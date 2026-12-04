import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Pricing */
export default class PublicPricingPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      isAnnual: false,
    };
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
                {"Pricing"}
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
                {"Start free. Upgrade when it pays for itself."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {
                  "Every limit is shown in your dashboard: file size, processing minutes and storage. AI features are counted separately from ordinary processing."
                }
              </p>{" "}
              <div
                role="group"
                aria-label="Billing period"
                style={{
                  display: "inline-flex",
                  padding: "4px",
                  borderRadius: "999px",
                  background: "#FFFFFF",
                  border: "1px solid #E3E6EC",
                  width: "fit-content",
                }}
              >
                <button
                  type="button"
                  aria-pressed={!this.state.isAnnual}
                  onClick={() => this.setState({ isAnnual: false })}
                  style={{
                    minHeight: "40px",
                    padding: "0 18px",
                    borderRadius: "999px",
                    border: "0",
                    background: !this.state.isAnnual ? "#111827" : "transparent",
                    color: !this.state.isAnnual ? "#FFFFFF" : "#374151",
                    fontWeight: "700",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {"Monthly"}
                </button>
                <button
                  type="button"
                  aria-pressed={this.state.isAnnual}
                  onClick={() => this.setState({ isAnnual: true })}
                  style={{
                    minHeight: "40px",
                    padding: "0 18px",
                    borderRadius: "999px",
                    border: "0",
                    background: this.state.isAnnual ? "#111827" : "transparent",
                    color: this.state.isAnnual ? "#FFFFFF" : "#374151",
                    fontWeight: "700",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {"Yearly "}
                  <span style={{ color: "#047857" }}>
                    {"save " + getSetting("annual_discount_percent", 30) + "%"}
                  </span>
                </button>
              </div>

              {/* Comparison Links Banner */}
              <div style={{ marginTop: "24px", display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "#6B7280" }}>Compare SmartSplit:</span>
                <SmartLink href="/vs/opus-clip" style={{ fontSize: "13px", fontWeight: "700", color: "#047857", textDecoration: "none", background: "#FFFFFF", padding: "4px 12px", borderRadius: "999px", border: "1px solid #D1FAE5" }}>
                  vs. Opus Clip ($29/mo)
                </SmartLink>
                <SmartLink href="/vs/the-creator-stack" style={{ fontSize: "13px", fontWeight: "700", color: "#047857", textDecoration: "none", background: "#FFFFFF", padding: "4px 12px", borderRadius: "999px", border: "1px solid #D1FAE5" }}>
                  vs. The $89/mo 4-App Stack
                </SmartLink>
                <SmartLink href="/vs/repurpose-io" style={{ fontSize: "13px", fontWeight: "700", color: "#047857", textDecoration: "none", background: "#FFFFFF", padding: "4px 12px", borderRadius: "999px", border: "1px solid #D1FAE5" }}>
                  vs. Repurpose.io
                </SmartLink>
                <SmartLink href="/vs/restream" style={{ fontSize: "13px", fontWeight: "700", color: "#047857", textDecoration: "none", background: "#FFFFFF", padding: "4px 12px", borderRadius: "999px", border: "1px solid #D1FAE5" }}>
                  vs. Restream
                </SmartLink>
              </div>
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
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: "20px",
            }}
          >
            <div
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "28px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "32px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: "0", fontWeight: "800", fontSize: "24px", letterSpacing: "-0.02em" }}>{"Free"}</h2>
              </div>{" "}
              <p
                className="ss-price"
                style={{ margin: "0", fontWeight: "800", fontSize: "52px", letterSpacing: "-0.04em", lineHeight: "1" }}
              >
                {"$0"}
                <span style={{ fontSize: "16px", fontWeight: "600", letterSpacing: "0", color: "#4B5563" }}></span>
              </p>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>{"Try the full workflow with daily limits."}</p>{" "}
              <SmartLink
                href="SignUp.dc.html"
                style={{
                  background: "#FFFFFF",
                  color: "#111827",
                  border: "1px solid #CBD2DC",
                  minHeight: "52px",
                  boxSizing: "border-box",
                  borderRadius: "12px",
                  textDecoration: "none",
                  fontWeight: "800",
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
                borderRadius: "28px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                padding: "32px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: "0", fontWeight: "800", fontSize: "24px", letterSpacing: "-0.02em" }}>
                  {"Premium"}
                </h2>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "800",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    background: "#047857",
                    color: "#FFFFFF",
                  }}
                >
                  {"Most popular"}
                </span>
              </div>{" "}
              <p
                className="ss-price"
                style={{ margin: "0", fontWeight: "800", fontSize: "52px", letterSpacing: "-0.04em", lineHeight: "1" }}
              >
                {this.state.isAnnual
                  ? "$" + Math.round(Number(getSetting("price_pro_monthly", 19)) * (1 - Number(getSetting("annual_discount_percent", 20)) / 100))
                  : "$" + getSetting("price_pro_monthly", 19)}
                <span style={{ fontSize: "16px", fontWeight: "600", letterSpacing: "0", color: "#4B5563" }}>
                  {this.state.isAnnual ? " / month, billed annually" : " / month"}
                </span>
              </p>{" "}
              <p style={{ margin: "0", color: "#4B5563" }}>{"For creators and teams publishing every week."}</p>{" "}
              <SmartLink
                href="SignUp.dc.html"
                style={{
                  background: "#047857",
                  color: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                  border: "0",
                  minHeight: "52px",
                  boxSizing: "border-box",
                  borderRadius: "12px",
                  textDecoration: "none",
                  fontWeight: "800",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {"Go Premium"}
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
              paddingBottom: "48px",
            }}
          >
            <div
              style={{
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                borderRadius: "24px",
                boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                overflow: "hidden",
              }}
            >
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "640px", borderCollapse: "collapse", fontSize: "15px" }}>
                  <caption
                    style={{
                      textAlign: "left",
                      padding: "24px 22px 12px",
                      fontWeight: "800",
                      fontSize: "22px",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {"Compare plans"}
                  </caption>
                  <thead>
                    <tr
                      style={{
                        fontSize: "12px",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "#6B7280",
                      }}
                    >
                      <th scope="col" style={{ textAlign: "left", padding: "12px 22px" }}>
                        {"Feature"}
                      </th>
                      <th scope="col" style={{ textAlign: "left", padding: "12px" }}>
                        {"Free"}
                      </th>
                      <th scope="col" style={{ textAlign: "left", padding: "12px 22px", color: "#047857" }}>
                        {"Premium"}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Downloads"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>
                        {getSetting("daily_download_limit_free", 5) + " per day"}
                      </td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>
                        {getSetting("daily_download_limit_pro", 100) + " per day"}
                      </td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Fixed-duration splitting"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>
                        {"Up to " + getSetting("max_upload_size_free_mb", 500) + " MB per file"}
                      </td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>{"Larger files and batches"}</td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Smart highlights"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Limited trial"}</td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>
                        {getSetting("monthly_processing_mins_pro", 300) + " processing minutes"}
                      </td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Titles written for each clip"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"15 per month"}</td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>{"Unlimited"}</td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Reaction Studio"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Watermarked export"}</td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>{"Full quality, background removal"}</td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Auto-post to connected accounts"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"1 account"}</td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>{"All platforms, scheduling"}</td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"Clip history"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>
                        {getSetting("retention_free_clip_days", 7) + " days"}
                      </td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>
                        {getSetting("retention_premium_clip_days", 30) + " days"}
                      </td>
                    </tr>
                    <tr style={{ borderTop: "1px solid #F0F2F4" }}>
                      <th scope="row" style={{ textAlign: "left", padding: "16px 22px", fontWeight: "700" }}>
                        {"AI transcription"}
                      </th>
                      <td style={{ padding: "16px 12px", color: "#4B5563" }}>{"Limited trial"}</td>
                      <td style={{ padding: "16px 22px", fontWeight: "700" }}>{"Pay as you go"}</td>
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
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"Can I cancel any time?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {"Yes. Premium stays active until the end of the period you paid for, then you move back to Free."}
                </p>
              </details>
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"How do processing minutes work?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "Splitting and analysing video uses processing minutes based on the length of the video. Your balance is always shown in your dashboard."
                  }
                </p>
              </details>
              <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"Which payment methods do you accept?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {getSetting("payment_methods", "Visa, Mastercard, Verve, Paystack, Bank Transfer, USSD, Mobile Money, Apple Pay, Google Pay")}
                </p>
              </details>
              <details style={{ borderTop: "1px solid #E3E6EC", borderBottom: "1px solid #E3E6EC", padding: "20px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>
                  {"How does payment work for international and African subscribers?"}
                </summary>
                <p style={{ margin: "12px 0 0", color: "#4B5563" }}>
                  {
                    "SmartSplit automatically routes checkout based on your location: subscribers in Africa checkout seamlessly via Paystack (supporting local debit cards, bank transfers, USSD, and mobile money), while subscribers outside Africa checkout via Stripe (credit/debit cards, Apple Pay, and Google Pay)."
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
              {getSetting("company_copyright_notice", "SmartSplit Technologies Inc. Only download media you own or have permission to use.")}
            </div>
          </footer>
        </div>
      </>
    );
  }
}
