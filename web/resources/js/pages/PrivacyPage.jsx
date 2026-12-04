import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { getSetting, subscribeToSettings, fetchSystemSettings } from "../lib/settings.js";

/* SmartSplit - Privacy Policy */
export default class PrivacyPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
  }

  componentDidMount() {
    fetchSystemSettings();
    this.unsubscribe = subscribeToSettings(() => {
      this.forceUpdate();
    });
  }

  componentWillUnmount() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }

  render() {
    const companyName = getSetting("company_name", "SmartSplit Technologies Inc.");
    const companyAddress = getSetting("company_registered_address", "100 Innovation Way, Suite 400");
    const companyCityCountry = getSetting("company_city_country", "San Francisco, CA 94105, USA");
    const contactEmail = getSetting("contact_email", "hello@domain.com");
    const supportEmail = getSetting("support_email") || contactEmail;
    const retentionTempHours = getSetting("retention_temporary_hours", 24);
    const retentionFreeDays = getSetting("retention_free_clip_days", 7);
    const retentionPremiumDays = getSetting("retention_premium_clip_days", 30);
    const copyrightNotice = getSetting(
      "company_copyright_notice",
      `${companyName}. Only download media you own or have permission to use.`
    );

    return (
      <>
        <div
          style={{
            background: "#F1F5F2",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "16px",
            lineHeight: "1.6",
          }}
        >
          {/* Header */}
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
                    <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857" />
                    <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2" />
                  </svg>
                  {" SmartSplit"}
                </SmartLink>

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
                  </SmartLink>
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
                  </SmartLink>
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
                  </SmartLink>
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
                  </SmartLink>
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
                  </SmartLink>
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
                  </SmartLink>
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
                </nav>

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
                  </SmartLink>
                  <SmartLink
                    href="SignUp.dc.html"
                    style={{
                      minHeight: "44px",
                      boxSizing: "border-box",
                      padding: "0 18px",
                      borderRadius: "10px",
                      background: "#047857",
                      color: "#FFFFFF",
                      textDecoration: "none",
                      fontWeight: "700",
                      fontSize: "15px",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {"Get started"}
                  </SmartLink>
                </div>
              </div>
            </header>

            {/* Hero / Page Header */}
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "64px 24px 56px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "6px 14px",
                  borderRadius: "999px",
                  background: "#D1EBE0",
                  color: "#065F46",
                  fontSize: "13px",
                  fontWeight: "700",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  width: "fit-content",
                }}
              >
                <span>{"Privacy & Security"}</span>
              </div>
              <h1
                style={{
                  margin: "0",
                  fontSize: "42px",
                  fontWeight: "800",
                  letterSpacing: "-0.03em",
                  color: "#0F1A15",
                }}
              >
                {"Privacy Policy"}
              </h1>
              <p style={{ margin: "0", fontSize: "17px", color: "#4B5563", maxWidth: "720px" }}>
                {"We are dedicated to safeguarding your personal information, respecting your intellectual property, and providing complete transparency into our data practices."}
              </p>
              <div style={{ fontSize: "14px", color: "#6B7280", marginTop: "4px" }}>
                {"Last updated: October 2026"}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "56px 24px 80px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                gap: "36px",
                alignItems: "start",
              }}
            >
              <div
                style={{
                  gridColumn: "1 / -1",
                  background: "#FFFFFF",
                  borderRadius: "24px",
                  padding: "48px 40px",
                  border: "1px solid #E5E7EB",
                  boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "36px",
                }}
              >
                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"1. Overview"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {`${companyName} ("we", "us", or "our") respects your privacy. This Privacy Policy describes how we collect, process, store, and safeguard your data when you use the SmartSplit video downloader, clipping studio, reaction studio, live streaming workflows, and related applications.`}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"2. Information We Collect"}
                  </h2>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>
                      <strong>{"Account Details: "}</strong>
                      {"When you register, we collect your name, email address, password hash, and creator role preferences."}
                    </li>
                    <li>
                      <strong>{"Media & Processing Data: "}</strong>
                      {"URLs submitted for inspection or download, uploaded source videos, clip segments, subtitles, and exported media files."}
                    </li>
                    <li>
                      <strong>{"Connected Accounts: "}</strong>
                      {"OAuth tokens and account IDs for social platforms you link to enable direct publishing or live restreaming."}
                    </li>
                    <li>
                      <strong>{"Billing & Transaction Data: "}</strong>
                      {"Subscription status, billing email, and payment history. Complete payment details are processed directly and securely by our PCI-compliant payment gateway."}
                    </li>
                    <li>
                      <strong>{"Technical Logs: "}</strong>
                      {"IP address, device type, browser information, and operational logs to diagnose issues and secure the platform."}
                    </li>
                  </ul>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"3. How We Use Your Information"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"We use collected information solely to provide, operate, and enhance our services:"}
                  </p>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>{"Downloading, segmenting, rendering, and delivering your requested media files."}</li>
                    <li>{"Transcribing video audio and generating automatic captions and titles."}</li>
                    <li>{"Broadcasting live video streams to your configured social media destinations."}</li>
                    <li>{"Enforcing account plan quotas, rate limits, and abuse prevention."}</li>
                    <li>{"Communicating important account notices, job progress, and customer support responses."}</li>
                  </ul>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"4. Data Retention & Automatic File Purging"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"We do not store your media indefinitely. We employ strict automated data lifecycle policies:"}
                  </p>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>
                      <strong>{"Temporary Processing Files: "}</strong>
                      {`Automatically and permanently deleted within ${retentionTempHours} hours of processing.`}
                    </li>
                    <li>
                      <strong>{"Free Plan Clips: "}</strong>
                      {`Retained in your clip history for ${retentionFreeDays} days, then automatically purged.`}
                    </li>
                    <li>
                      <strong>{"Premium Plan Clips: "}</strong>
                      {`Retained in your clip history for ${retentionPremiumDays} days.`}
                    </li>
                    <li>
                      <strong>{"Manual Deletion: "}</strong>
                      {"You may manually delete any downloaded file, generated clip, or job from your dashboard at any time."}
                    </li>
                  </ul>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"5. Data Sharing & Third Parties"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"We do not sell, rent, or monetize your personal data or uploaded media. We only share data with verified service providers necessary for infrastructure and operations (e.g. cloud hosting, transcode workers, payment processors, and connected social APIs when you initiate publishing)."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"6. Your Rights & Choices"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"Under applicable privacy regulations (such as GDPR and CCPA), you have the right to request access to your personal data, request correction of inaccurate data, request full account and media deletion, or withdraw OAuth permissions for connected social accounts at any time."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"7. Contact Us"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"If you have questions about this Privacy Policy or wish to exercise your data rights, please contact our privacy team:"}
                  </p>
                  <div style={{ color: "#374151", fontSize: "15px" }}>
                    <div><strong>{companyName}</strong></div>
                    <div>{companyAddress}</div>
                    <div>{companyCityCountry}</div>
                    <div>
                      {"Email: "}
                      <a href={`mailto:${supportEmail}`} style={{ color: "#047857", fontWeight: "700", textDecoration: "none" }}>
                        {supportEmail}
                      </a>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </main>

          {/* Footer */}
          <footer style={{ background: "#0F1A15", color: "#FFFFFF", paddingTop: "56px" }}>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                paddingLeft: "24px",
                paddingRight: "24px",
                display: "flex",
                flexWrap: "wrap",
                gap: "40px",
                paddingBottom: "48px",
              }}
            >
              <div style={{ flex: "2 1 300px", display: "flex", flexDirection: "column", gap: "16px" }}>
                <SmartLink
                  href="Main.dc.html"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    color: "#FFFFFF",
                    textDecoration: "none",
                    fontWeight: "800",
                    fontSize: "20px",
                    letterSpacing: "-0.02em",
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                    <rect x="2" y="5" width="10" height="16" rx="2" fill="#34D399" />
                    <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#34D399" strokeWidth="2" />
                  </svg>
                  {" SmartSplit"}
                </SmartLink>
                <p style={{ margin: "0", color: "#9FB0A8", fontSize: "14px", maxWidth: "340px" }}>
                  {"Social video downloader, clip maker and live studio. Turn long videos into clips and post everywhere."}
                </p>
                <p style={{ margin: "0", color: "#6B7C75", fontSize: "13px" }}>
                  {companyAddress} • {companyCityCountry}
                </p>
              </div>

              <nav
                aria-label="Tools"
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
                  {"Tools"}
                </p>
                <SmartLink href="PublicDownloader.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Video Downloader"}
                </SmartLink>
                <SmartLink href="PublicSmartSplit.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"SmartSplit Studio"}
                </SmartLink>
                <SmartLink href="PublicPlatforms.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Platforms"}
                </SmartLink>
                <SmartLink href="PublicPricing.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Pricing"}
                </SmartLink>
              </nav>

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
                </p>
                <SmartLink href="About.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"About"}
                </SmartLink>
                <SmartLink href="Guides.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Guides"}
                </SmartLink>
                <SmartLink href="Contact.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Contact"}
                </SmartLink>
              </nav>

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
                </p>
                <SmartLink href="/terms" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Terms of Service"}
                </SmartLink>
                <SmartLink href="/privacy" style={{ color: "#34D399", fontWeight: "700", textDecoration: "none" }}>
                  {"Privacy Policy"}
                </SmartLink>
                <SmartLink href="Contact.dc.html" style={{ color: "#C9D3CE", textDecoration: "none" }}>
                  {"Copyright requests"}
                </SmartLink>
              </nav>
            </div>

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
              {copyrightNotice}
            </div>
          </footer>
        </div>
      </>
    );
  }
}
