import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { getSetting, subscribeToSettings, fetchSystemSettings } from "../lib/settings.js";

/* SmartSplit - Terms of Service */
export default class TermsPage extends React.Component {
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
    const copyrightEmail = getSetting("copyright_email") || contactEmail;
    const retentionTempHours = getSetting("retention_temporary_hours", 24);
    const retentionFreeDays = getSetting("retention_free_clip_days", 7);
    const retentionPremiumDays = getSetting("retention_premium_clip_days", 30);
    const maxUploadFree = getSetting("max_upload_size_free_mb", 500);
    const maxUploadPro = getSetting("max_upload_size_pro_mb", 2048);
    const maxLivestreamHours = getSetting("max_livestream_hours", 4);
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
                <span>{"Legal Agreement"}</span>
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
                {"Terms of Service"}
              </h1>
              <p style={{ margin: "0", fontSize: "17px", color: "#4B5563", maxWidth: "720px" }}>
                {"Please review these Terms carefully before using SmartSplit. By creating an account or accessing our tools, you agree to be bound by these terms."}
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
              {/* Document Body */}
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
                    {"1. Acceptance of Terms"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {`These Terms of Service ("Terms") constitute a legally binding agreement between you ("User", "you") and ${companyName} ("SmartSplit", "we", "us", or "our"), governing your access to and use of the SmartSplit platform, website, video downloader, SmartSplit Studio clip generator, Reaction Studio, Live Studio, API services, and related applications.`}
                  </p>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"By accessing our website, creating an account, or using any of our tools, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy. If you do not agree, you must discontinue use immediately."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"2. Description of Service"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"SmartSplit provides an all-in-one suite of workflow tools for digital creators, including:"}
                  </p>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>
                      <strong>{"Social Video Downloader: "}</strong>
                      {"A tool enabling users to inspect, format, and download publicly accessible media links in HD MP4 or MP3 audio."}
                    </li>
                    <li>
                      <strong>{"SmartSplit Studio & Clip Editor: "}</strong>
                      {"Automated segmentation of long-form videos into short clips, scene and pause detection, AI highlights, transcriptions, and caption formatting."}
                    </li>
                    <li>
                      <strong>{"Reaction Studio: "}</strong>
                      {"Picture-in-picture, split-screen, and reaction video recording and rendering workflows."}
                    </li>
                    <li>
                      <strong>{"Live Studio: "}</strong>
                      {"Multi-destination RTMP live video broadcasting to simultaneous social media channels."}
                    </li>
                    <li>
                      <strong>{"Auto-Publishing & Scheduler: "}</strong>
                      {"Queueing, title generation, and scheduled publishing across connected social media accounts."}
                    </li>
                  </ul>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"3. Authorized Use & Copyright Compliance"}
                  </h2>
                  <div
                    style={{
                      padding: "16px 20px",
                      borderRadius: "12px",
                      background: "#ECFDF5",
                      border: "1px solid #A7F3D0",
                      color: "#065F46",
                      fontWeight: "600",
                      fontSize: "15px",
                    }}
                  >
                    {"CRITICAL REQUIREMENT: You must only download, split, or publish media that you own, create, or have explicit written permission or legal rights to use."}
                  </div>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"You expressly agree not to use SmartSplit to:"}
                  </p>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>{"Infringe upon copyrights, trademarks, privacy rights, or intellectual property of third parties."}</li>
                    <li>{"Bypass digital rights management (DRM), paywalls, or protected authentication mechanisms."}</li>
                    <li>{"Download private, non-public, or confidential videos without authorization."}</li>
                    <li>{"Distribute unlawful, defamatory, abusive, fraudulent, or harassing content."}</li>
                    <li>{"Circumvent platform rate limits, quotas, or automated abuse detection systems."}</li>
                  </ul>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"SmartSplit does not alter or strip watermarks unless the source platform explicitly delivers an author-intended clean stream. We actively comply with international copyright laws, including the Digital Millennium Copyright Act (DMCA)."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"4. User Accounts & Security"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"When you register for an account, you must provide accurate, complete, and current information. You are solely responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account."}
                  </p>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"You must notify us immediately at "}
                    <a href={`mailto:${supportEmail}`} style={{ color: "#047857", fontWeight: "700", textDecoration: "none" }}>
                      {supportEmail}
                    </a>
                    {" of any unauthorized use or suspected breach of your account."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"5. Storage, Quotas & File Retention"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"To maintain optimal server performance and protect creator privacy, file storage is subject to automated lifecycle management:"}
                  </p>
                  <ul style={{ margin: "0", paddingLeft: "24px", display: "flex", flexDirection: "column", gap: "8px", color: "#374151" }}>
                    <li>
                      <strong>{"Temporary Processing Files: "}</strong>
                      {`Automatically purged from our processing cache after ${retentionTempHours} hours.`}
                    </li>
                    <li>
                      <strong>{"Free Plan Clip Retention: "}</strong>
                      {`Generated clips and job records remain available for ${retentionFreeDays} days, after which they are permanently deleted.`}
                    </li>
                    <li>
                      <strong>{"Premium Plan Clip Retention: "}</strong>
                      {`Subscribers enjoy extended storage with clip retention for ${retentionPremiumDays} days.`}
                    </li>
                    <li>
                      <strong>{"Upload Size Limits: "}</strong>
                      {`Free tier allows files up to ${maxUploadFree} MB per upload. Pro tier permits files up to ${maxUploadPro} MB.`}
                    </li>
                    <li>
                      <strong>{"Live Studio Duration: "}</strong>
                      {`Livestream sessions may run continuously for up to ${maxLivestreamHours} hours per broadcast.`}
                    </li>
                  </ul>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"Users may permanently delete their source media and rendered clips from the dashboard at any time prior to automated expiration."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"6. Subscriptions, Fees & Cancellation"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"SmartSplit offers both free quota-based access and paid subscription plans (Pro and Team). Subscriptions are billed in advance on a recurring monthly or annual basis. You may cancel your subscription at any time via your account settings; cancellation takes effect at the conclusion of the current prepaid billing period."}
                  </p>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"All fees are non-refundable except where required by applicable consumer law. We reserve the right to modify subscription pricing with prior notice to active subscribers."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"7. DMCA & Copyright Infringement Notice"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"If you believe your copyrighted work has been accessed or used through our service without authorization, please submit a formal takedown notice to our designated copyright agent:"}
                  </p>
                  <div
                    style={{
                      background: "#F9FAFB",
                      borderRadius: "12px",
                      padding: "16px 20px",
                      border: "1px solid #E5E7EB",
                      fontSize: "14px",
                      lineHeight: "1.7",
                      color: "#374151",
                    }}
                  >
                    <div><strong>{"Copyright Agent:"}</strong> {companyName}</div>
                    <div><strong>{"Email:"}</strong> <a href={`mailto:${copyrightEmail}`} style={{ color: "#047857", textDecoration: "none" }}>{copyrightEmail}</a></div>
                    <div><strong>{"Address:"}</strong> {companyAddress}, {companyCityCountry}</div>
                  </div>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"8. Disclaimer of Warranties & Limitation of Liability"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"SmartSplit is provided on an \"AS IS\" and \"AS AVAILABLE\" basis without warranties of any kind, either express or implied, including warranties of merchantability, fitness for a particular purpose, or uninterrupted availability. We do not control and are not liable for third-party platform API changes, rate limits, or video takedowns by third-party services."}
                  </p>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"To the maximum extent permitted by law, SmartSplit shall not be liable for any indirect, incidental, punitive, or consequential damages resulting from your use of or inability to use the service."}
                  </p>
                </section>

                <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: "#111827" }}>
                    {"9. Contact Information"}
                  </h2>
                  <p style={{ margin: "0", color: "#374151" }}>
                    {"For legal inquiries, terms questions, or official notices, please reach out to us at:"}
                  </p>
                  <div style={{ color: "#374151", fontSize: "15px" }}>
                    <div><strong>{companyName}</strong></div>
                    <div>{companyAddress}</div>
                    <div>{companyCityCountry}</div>
                    <div>
                      {"Email: "}
                      <a href={`mailto:${contactEmail}`} style={{ color: "#047857", fontWeight: "700", textDecoration: "none" }}>
                        {contactEmail}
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
                <SmartLink href="/terms" style={{ color: "#34D399", fontWeight: "700", textDecoration: "none" }}>
                  {"Terms of Service"}
                </SmartLink>
                <SmartLink href="/privacy" style={{ color: "#C9D3CE", textDecoration: "none" }}>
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
