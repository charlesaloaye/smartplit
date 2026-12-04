import React from "react";
import SmartLink from "../components/SmartLink.jsx";

const COMPARISONS = {
  "opus-clip": {
    competitor: "Opus Clip",
    competitorPrice: "$29/mo",
    headline: "The Opus Clip Alternative That Also Auto-Posts, Multistreams & Costs 65% Less",
    subhead:
      "Why pay $29/mo just for clipping? SmartSplit gives you AI smart highlights, catchy titles, dual-stream reaction recording, and daily 11-platform scheduling for just $9.99.",
    annualSavings: "$228 / year",
    matrix: [
      { feature: "AI Video Splitting & Smart Highlights", smartsplit: true, competitor: true },
      { feature: "Catchy AI Titles & Viral Hashtags", smartsplit: true, competitor: true },
      { feature: "Monthly Price (Starting Pro)", smartsplit: "$9.99/mo", competitor: "$29.00/mo" },
      { feature: "No Watermark on Exports", smartsplit: true, competitor: true },
      { feature: "Spread Scheduling (1 Clip/Day on 11 Platforms)", smartsplit: true, competitor: false },
      { feature: "Dual-Stream Reaction Studio (PIP & Split)", smartsplit: true, competitor: false },
      { feature: "AI Background Removal (Selfie Segmenter)", smartsplit: true, competitor: false },
      { feature: "Live Multistreaming (YouTube, TikTok, FB, Twitch)", smartsplit: "5 Destinations", competitor: false },
      { feature: "Sync to Personal Google Drive & OneDrive", smartsplit: "Keep Forever", competitor: false },
      { feature: "Server Cloud Retention (Pro)", smartsplit: "5 Days (or sync to Drive)", competitor: "3–7 Days" },
    ],
  },
  "repurpose-io": {
    competitor: "Repurpose.io",
    competitorPrice: "$25/mo",
    headline: "Why Pay $25/mo for a File Mover? SmartSplit Actually Edits and Clips Your Content",
    subhead:
      "Repurpose.io just moves existing files between platforms. SmartSplit downloads, detects scene cuts, splits long podcasts into viral clips, writes catchy titles, and publishes everywhere for $9.99/mo.",
    annualSavings: "$180 / year",
    matrix: [
      { feature: "Automatic Cross-Posting & Scheduling", smartsplit: true, competitor: true },
      { feature: "11 Connected Platforms", smartsplit: true, competitor: "5 Platforms" },
      { feature: "Monthly Price", smartsplit: "$9.99/mo", competitor: "$25.00/mo" },
      { feature: "AI Video Splitting & Scene Cut Detection", smartsplit: true, competitor: false },
      { feature: "AI Virality Titles & Hashtag Generation", smartsplit: true, competitor: false },
      { feature: "Dual-Camera Reaction Studio", smartsplit: true, competitor: false },
      { feature: "RTMP Multistreaming & Unified Live Chat", smartsplit: true, competitor: false },
      { feature: "Direct Google Drive / OneDrive Sync", smartsplit: true, competitor: true },
      { feature: "5-Day Cloud Retention + BYOS Storage", smartsplit: true, competitor: "File relay only" },
    ],
  },
  "restream": {
    competitor: "Restream & StreamYard",
    competitorPrice: "$39/mo",
    headline: "Broadcast Live to 5 Destinations, Then Turn Your Stream Into 20 Viral Clips Instantly",
    subhead:
      "Stop spending 4 hours editing after every live stream. SmartSplit lets you go live across YouTube, TikTok, Facebook, and Twitch, then automatically splits your stream into captioned short clips with AI.",
    annualSavings: "$348 / year",
    matrix: [
      { feature: "Multistreaming (YouTube, TikTok, FB, Twitch)", smartsplit: "5 Destinations", competitor: "3–5 Destinations" },
      { feature: "Unified Live Chat Stream", smartsplit: true, competitor: true },
      { feature: "Monthly Price", smartsplit: "$9.99/mo", competitor: "$39.00/mo" },
      { feature: "Post-Live Auto-Clips & Highlights Generator", smartsplit: true, competitor: false },
      { feature: "AI Short-Form Video Splitter", smartsplit: true, competitor: false },
      { feature: "Direct TikTok, Reels & Shorts Scheduler", smartsplit: true, competitor: false },
      { feature: "Mobile Reaction Studio (PIP & Stacked)", smartsplit: true, competitor: false },
      { feature: "Save Replays Straight to Personal Cloud Drive", smartsplit: true, competitor: "Requires high-tier addon" },
    ],
  },
  "the-creator-stack": {
    competitor: "The 4-App Creator Stack",
    competitorPrice: "$88.99/mo",
    headline: "Stop Paying $89/Month for 4 Different Subscriptions. Get Everything in SmartSplit for $9.99.",
    subhead:
      "Opus Clip ($29) + Restream ($25) + Buffer ($15) + CapCut ($10) = $89/mo ($1,067/yr). SmartSplit combines all 4 tools in one seamless creator workflow for just $9.99/mo.",
    annualSavings: "$948 / year",
    matrix: [
      { feature: "AI Video Splitter & Virality Titles", smartsplit: "Included", competitor: "Opus Clip ($29/mo)" },
      { feature: "Live Multistreaming & Merged Chat", smartsplit: "Included", competitor: "Restream ($25/mo)" },
      { feature: "11-Platform Auto-Scheduler & Drip", smartsplit: "Included", competitor: "Buffer / Repurpose ($25/mo)" },
      { feature: "Reaction Video Studio & BG Removal", smartsplit: "Included", competitor: "CapCut Pro ($10/mo)" },
      { feature: "Total Monthly Cost", smartsplit: "$9.99 / month", competitor: "$88.99 / month" },
      { feature: "Total Annual Cost", smartsplit: "$83.92 / year", competitor: "$1,067.88 / year" },
      { feature: "Logins & Tabs to Juggle", smartsplit: "1 Simple Dashboard", competitor: "4 Different Websites" },
      { feature: "Personal Cloud Sync (Google Drive, OneDrive, iCloud)", smartsplit: "Included (Zero extra storage cost)", competitor: "Separate add-ons" },
      { feature: "Platform Cloud Retention (Pro)", smartsplit: "Up to 5 days on server (keep forever in Drive)", competitor: "Strict 7–14 day caps" },
    ],
  },
  "cloud-storage": {
    competitor: "Standard Cloud Video Platforms",
    competitorPrice: "$20–$50/mo",
    headline: "Bring Your Own Storage: Connect Google Drive & OneDrive for Zero-Expiration Video Archiving",
    subhead:
      "On SmartSplit, your videos stay for up to 5 days on our high-speed cloud. Connect your Google Drive, OneDrive, or iCloud to keep clips permanently with zero extra storage bills.",
    annualSavings: "Priceless (Zero Storage Fees)",
    matrix: [
      { feature: "Platform Video Cloud Retention (Pro)", smartsplit: "5 Days (Clean & Fast)", competitor: "Forces paid cloud upgrades" },
      { feature: "Connect Personal Google Drive", smartsplit: "1-Click Direct Sync", competitor: "Not Supported" },
      { feature: "Connect Microsoft OneDrive", smartsplit: "1-Click Direct Sync", competitor: "Not Supported" },
      { feature: "Save to Apple Photos & iCloud (iOS)", smartsplit: "Native 1-Tap Save", competitor: "Manual download" },
      { feature: "Permanent Retention", smartsplit: "Forever in your own drive", competitor: "Auto-deleted or billed per GB" },
      { feature: "Cloud-to-Cloud Video Import", smartsplit: "Zero device upload needed", competitor: "Must upload GBs from computer" },
      { feature: "Team & Editor Collaboration", smartsplit: "Files appear in shared Drive folder", competitor: "Must send download links" },
    ],
  },
};

export default function ComparisonPage({ competitorSlug = "opus-clip", params }) {
  const slug = params?.competitor || competitorSlug;
  const comparison = COMPARISONS[slug] || COMPARISONS["opus-clip"];

  return (
    <div
      style={{
        background: "#F1F5F2",
        color: "#111827",
        fontFamily: "Manrope, system-ui, sans-serif",
        fontSize: "16px",
        lineHeight: "1.55",
        minHeight: "100vh",
      }}
    >
      {/* Header */}
      <div style={{ background: "#E3F3EA", borderBottom: "1px solid #CFE7DA" }}>
        <header
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <SmartLink
            href="/"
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
            SmartSplit
          </SmartLink>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <SmartLink href="/pricing" style={{ color: "#374151", fontWeight: "600", textDecoration: "none" }}>
              Pricing
            </SmartLink>
            <SmartLink
              href="/signup"
              style={{
                background: "#047857",
                color: "#FFFFFF",
                padding: "8px 18px",
                borderRadius: "8px",
                fontWeight: "700",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Start Free
            </SmartLink>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main style={{ maxWidth: "1100px", margin: "0 auto", padding: "48px 24px 80px" }}>
        {/* Competitor Selector Pills */}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginBottom: "36px" }}>
          {[
            { slug: "opus-clip", label: "vs Opus Clip" },
            { slug: "the-creator-stack", label: "vs The 4-App Stack ($89/mo)" },
            { slug: "repurpose-io", label: "vs Repurpose.io" },
            { slug: "restream", label: "vs Restream / StreamYard" },
            { slug: "cloud-storage", label: "Google Drive & Cloud Storage" },
          ].map((item) => {
            const active = (competitorSlug || "opus-clip") === item.slug;
            return (
              <SmartLink
                key={item.slug}
                href={`/vs/${item.slug}`}
                style={{
                  padding: "8px 18px",
                  borderRadius: "999px",
                  fontSize: "14px",
                  fontWeight: "700",
                  textDecoration: "none",
                  background: active ? "#047857" : "#FFFFFF",
                  color: active ? "#FFFFFF" : "#4B5563",
                  border: active ? "1px solid #047857" : "1px solid #D1D5DB",
                  boxShadow: active ? "0 2px 6px rgba(4,120,87,0.2)" : "none",
                }}
              >
                {item.label}
              </SmartLink>
            );
          })}
        </div>

        {/* Hero Section */}
        <div style={{ textAlign: "center", maxWidth: "850px", margin: "0 auto 48px" }}>
          <div
            style={{
              display: "inline-block",
              background: "#D1FAE5",
              color: "#065F46",
              padding: "4px 14px",
              borderRadius: "999px",
              fontSize: "13px",
              fontWeight: "700",
              marginBottom: "16px",
            }}
          >
            SmartSplit vs. {comparison.competitor}
          </div>
          <h1
            style={{
              fontSize: "clamp(28px, 4vw, 44px)",
              fontWeight: "800",
              lineHeight: "1.2",
              letterSpacing: "-0.03em",
              color: "#111827",
              marginBottom: "20px",
            }}
          >
            {comparison.headline}
          </h1>
          <p style={{ fontSize: "18px", color: "#4B5563", lineHeight: "1.6", marginBottom: "28px" }}>
            {comparison.subhead}
          </p>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "16px" }}>
            <SmartLink
              href="/signup"
              style={{
                background: "#047857",
                color: "#FFFFFF",
                padding: "14px 28px",
                borderRadius: "10px",
                fontWeight: "800",
                fontSize: "16px",
                textDecoration: "none",
                boxShadow: "0 4px 12px rgba(4,120,87,0.25)",
              }}
            >
              Get Started for $9.99/mo
            </SmartLink>
            <div style={{ fontSize: "14px", color: "#6B7280", fontWeight: "600" }}>
              Annual Savings: <strong style={{ color: "#047857" }}>{comparison.annualSavings}</strong>
            </div>
          </div>
        </div>

        {/* Comparison Matrix Table */}
        <div
          style={{
            background: "#FFFFFF",
            borderRadius: "16px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            border: "1px solid #E5E7EB",
            overflow: "hidden",
            marginBottom: "56px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 1fr 1fr",
              padding: "20px 28px",
              background: "#F9FAFB",
              borderBottom: "1px solid #E5E7EB",
              fontWeight: "800",
              fontSize: "15px",
            }}
          >
            <div>Capability & Feature</div>
            <div style={{ color: "#047857", display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#047857" }} />
              SmartSplit ($9.99/mo)
            </div>
            <div style={{ color: "#6B7280" }}>{comparison.competitor} ({comparison.competitorPrice})</div>
          </div>

          <div>
            {comparison.matrix.map((row, idx) => (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.4fr 1fr 1fr",
                  padding: "18px 28px",
                  borderBottom: idx === comparison.matrix.length - 1 ? "none" : "1px solid #F3F4F6",
                  background: idx % 2 === 0 ? "#FFFFFF" : "#FCFDFD",
                  alignItems: "center",
                  fontSize: "15px",
                }}
              >
                <div style={{ fontWeight: "600", color: "#1F2937" }}>{row.feature}</div>
                <div style={{ fontWeight: "700", color: "#047857" }}>
                  {row.smartsplit === true ? (
                    <span style={{ color: "#047857", fontSize: "18px" }}>✓ Included</span>
                  ) : (
                    <span>{row.smartsplit}</span>
                  )}
                </div>
                <div style={{ color: "#6B7280", fontWeight: "500" }}>
                  {row.competitor === true ? (
                    <span>✓ Included</span>
                  ) : row.competitor === false ? (
                    <span style={{ color: "#9CA3AF" }}>✕ Not available</span>
                  ) : (
                    <span>{row.competitor}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 5-Day Storage & Google Drive / OneDrive Feature Card */}
        <div
          style={{
            background: "linear-gradient(135deg, #064E3B 0%, #047857 100%)",
            color: "#FFFFFF",
            borderRadius: "16px",
            padding: "40px 36px",
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: "24px",
            marginBottom: "56px",
            boxShadow: "0 12px 28px rgba(4,120,87,0.25)",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-block",
                background: "rgba(255,255,255,0.2)",
                padding: "4px 12px",
                borderRadius: "999px",
                fontSize: "12px",
                fontWeight: "700",
                marginBottom: "12px",
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              Zero Storage Hassle & Infinite Retention
            </div>
            <h2 style={{ fontSize: "28px", fontWeight: "800", marginBottom: "12px", color: "#FFFFFF" }}>
              Videos Stay Up to 5 Days — Or Keep Them Forever with Google Drive
            </h2>
            <p style={{ fontSize: "16px", color: "#D1FAE5", lineHeight: "1.6", maxWidth: "800px" }}>
              On SmartSplit Pro accounts, rendered clips and reaction videos are stored on our high-speed cloud for <strong>up to 5 days</strong>. Want permanent, unlimited archives? Simply connect your <strong>Google Drive</strong>, <strong>Microsoft OneDrive</strong>, or <strong>iCloud</strong> with 1 click. Your clips sync automatically to your personal drive, ready for your editor or team, with <strong>zero expiration and zero extra storage fees</strong>.
            </p>
          </div>
        </div>

        {/* Bottom CTA Banner */}
        <div
          style={{
            textAlign: "center",
            background: "#FFFFFF",
            padding: "44px 32px",
            borderRadius: "16px",
            border: "1px solid #E5E7EB",
          }}
        >
          <h3 style={{ fontSize: "26px", fontWeight: "800", color: "#111827", marginBottom: "12px" }}>
            Ready to Replace 4 Subscriptions for $9.99/mo?
          </h3>
          <p style={{ fontSize: "16px", color: "#6B7280", marginBottom: "24px" }}>
            Join creators, churches, podcasters, and agencies scaling their short-form content.
          </p>
          <SmartLink
            href="/signup"
            style={{
              background: "#047857",
              color: "#FFFFFF",
              padding: "14px 36px",
              borderRadius: "10px",
              fontWeight: "800",
              fontSize: "16px",
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            Start Free Today
          </SmartLink>
        </div>
      </main>
    </div>
  );
}
