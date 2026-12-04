import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { GUIDES, AUTHOR } from "../content/guides.js";
import { PLATFORMS } from "../content/platforms.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Platform downloader */
export default class PlatformDownloaderPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
  }

  content() {
    return { GUIDES, PLATFORMS, AUTHOR };
  }
  renderVals() {
    var D = this.content(),
      GUIDES = D.GUIDES,
      PLATFORMS = D.PLATFORMS,
      AUTHOR = D.AUTHOR;
    var params = this.props.params || {};
    var p =
      PLATFORMS.filter(function (x) {
        return x.slug === params.platform;
      })[0] || PLATFORMS[0];
    function mark(x, size, font) {
      return (
        "flex: 0 0 auto; width: " +
        size +
        "px; height: " +
        size +
        "px; border-radius: " +
        Math.round(size / 3.5) +
        "px; background: " +
        x.color +
        "; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: " +
        font +
        "px;"
      );
    }
    var tone =
      "width: fit-content; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: #E7F6EE; color: #065F46;";
    var wm = p.watermark
      ? "When " +
        p.name +
        " makes a version without the watermark available, we show it as its own option. We never edit watermarks out."
      : p.name + " downloads come exactly as " + p.name + " provides them. We never add or remove watermarks.";
    return {
      p: Object.assign({}, p, { markLg: mark(p, 52, 20), placeholder: "Paste a " + p.name + " link" }),
      steps: [
        {
          n: "01",
          t: "Copy the " + p.name + " link",
          d: "Open the post on " + p.name + ", tap Share and copy the link.",
        },
        { n: "02", t: "Paste it here", d: "We recognise the " + p.name + " link straight away. No extra buttons." },
        { n: "03", t: "Pick a quality", d: "Choose MP4 in HD or a smaller size, or MP3 for audio only." },
        { n: "04", t: "Download or keep going", d: "Save the file, or send it to SmartSplit to cut into clips." },
      ],
      faq: [
        {
          q: "Is the " + p.name + " downloader free?",
          a: "Yes. The Free plan includes a daily download allowance, and Premium raises it.",
        },
        { q: "What can I download from " + p.name + "?", a: p.note },
        { q: "Do " + p.name + " downloads have a watermark?", a: wm },
        {
          q: "Can I download private " + p.name + " videos?",
          a:
            "No. We only fetch media that " +
            p.name +
            " makes publicly accessible. Only download media you own or have permission to use.",
        },
        {
          q: "Can I post clips back to " + p.name + "?",
          a: "Yes. Connect your " + p.name + " account and post or schedule clips from SmartSplit.",
        },
      ],
      others: PLATFORMS.filter(function (x) {
        return x.slug !== p.slug;
      }).map(function (x) {
        return {
          slug: x.slug,
          name: x.name,
          letter: x.letter,
          href: "PlatformDownloader.dc.html?slug=" + x.slug,
          mark: mark(x, 32, 13),
        };
      }),
      guides: GUIDES.slice(0, 3).map(function (g) {
        return Object.assign({}, g, { href: "GuideArticle.dc.html?slug=" + g.slug, chip: tone });
      }),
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
              className="ss-hero"
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                paddingLeft: "24px",
                paddingRight: "24px",
                paddingTop: "72px",
                paddingBottom: "56px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <nav
                aria-label="Breadcrumb"
                style={{ fontSize: "14px", color: "#4B5563", display: "flex", flexWrap: "wrap", gap: "6px" }}
              >
                <SmartLink href="Main.dc.html" style={{ color: "#4B5563" }}>
                  {"Home"}
                </SmartLink>
                <span aria-hidden="true">{"/"}</span>
                <SmartLink href="PublicPlatforms.dc.html" style={{ color: "#4B5563" }}>
                  {"Platforms"}
                </SmartLink>
                <span aria-hidden="true">{"/"}</span>
                <span style={{ color: "#111827", fontWeight: "600" }}>{v.p.name}</span>
              </nav>{" "}
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <SocialIcon platform={v.p.slug || v.p.name} size={52} />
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
                  {v.p.name}
                  {" downloader"}
                </p>
              </div>{" "}
              <h1
                className="ss-display"
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "64px",
                  lineHeight: "1.02",
                  letterSpacing: "-0.045em",
                  maxWidth: "920px",
                }}
              >
                {v.p.name}
                {" video downloader. Paste a link, get the file."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {"Download "}
                {v.p.content}
                {" from "}
                {v.p.name}
                {" in HD, free. SmartSplit recognises "}
                {v.p.name}
                {" links as you paste, then lets you split, react and post in the same place."}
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
                  htmlFor="lp-url"
                  style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                  }}
                >
                  {v.p.name}
                  {" link"}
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
                    id="lp-url"
                    type="url"
                    placeholder={v.p.placeholder}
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
                    {v.p.name}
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
                  <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                    {"Only download media you own or have permission to use."}
                  </p>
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
              paddingTop: "48px",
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
              {"How to download from "}
              {v.p.name}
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
              {(v.steps || []).map((st, $index) => (
                <React.Fragment key={$index}>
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
                      {st.n}
                    </span>
                    <h3 style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                      {st.t}
                    </h3>
                    <p style={{ margin: "0", color: "#4B5563", fontSize: "15px" }}>{st.d}</p>
                  </li>
                </React.Fragment>
              ))}
            </ol>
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
              {"Then do more with it"}
            </h2>{" "}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
              <SmartLink
                href="PublicSmartSplit.dc.html"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  color: "#111827",
                  textDecoration: "none",
                }}
              >
                <span style={{ fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Split it into clips"}
                </span>
                <span style={{ color: "#4B5563" }}>
                  {"Cut long "}
                  {v.p.name}
                  {" videos into short clips by length or by natural pauses."}
                </span>
              </SmartLink>{" "}
              <SmartLink
                href="PublicSmartSplit.dc.html"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  color: "#111827",
                  textDecoration: "none",
                }}
              >
                <span style={{ fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Make a reaction"}
                </span>
                <span style={{ color: "#4B5563" }}>
                  {"Record yourself once. We handle the layout, timing and audio."}
                </span>
              </SmartLink>{" "}
              <SmartLink
                href="PublicSmartSplit.dc.html"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  color: "#111827",
                  textDecoration: "none",
                }}
              >
                <span style={{ fontWeight: "800", fontSize: "22px", letterSpacing: "-0.02em" }}>
                  {"Post to "}
                  {v.p.post}
                </span>
                <span style={{ color: "#4B5563" }}>
                  {"Connect your account and post or schedule clips with titles written for you."}
                </span>
              </SmartLink>
            </div>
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
              gap: "40px",
            }}
          >
            <h2
              className="ss-h2"
              style={{ flex: "1 1 280px", margin: "0", fontWeight: "800", fontSize: "32px", letterSpacing: "-0.03em" }}
            >
              {v.p.name}
              {" downloader questions"}
            </h2>{" "}
            <div style={{ flex: "999 1 560px", minWidth: "0" }}>
              {(v.faq || []).map((f, $index) => (
                <React.Fragment key={$index}>
                  <details style={{ borderTop: "1px solid #E3E6EC", padding: "20px 0" }}>
                    <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px" }}>{f.q}</summary>
                    <p style={{ margin: "12px 0 0", color: "#4B5563" }}>{f.a}</p>
                  </details>
                </React.Fragment>
              ))}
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
              gap: "20px",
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
              {"Other downloaders"}
            </h2>{" "}
            <ul
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: "12px",
              }}
            >
              {(v.others || []).map((o, $index) => (
                <React.Fragment key={$index}>
                  <li>
                    <SmartLink
                      href={o.href}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "14px 16px",
                        borderRadius: "16px",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        color: "#111827",
                        textDecoration: "none",
                        fontWeight: "700",
                      }}
                    >
                      <SocialIcon platform={o.slug || o.name} size={32} />
                      {o.name}
                      {" downloader"}
                    </SmartLink>
                  </li>
                </React.Fragment>
              ))}
            </ul>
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
              gap: "20px",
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
              {"Guides"}
            </h2>{" "}
            <ul
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: "20px",
              }}
            >
              {(v.guides || []).map((g, $index) => (
                <React.Fragment key={$index}>
                  <li
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "24px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <SmartLink
                      href={g.href}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                        padding: "24px",
                        color: "#111827",
                        textDecoration: "none",
                        height: "100%",
                        boxSizing: "border-box",
                      }}
                    >
                      <span style={css(g.chip)}>{g.category}</span>{" "}
                      <span
                        style={{ fontWeight: "800", fontSize: "20px", lineHeight: "1.25", letterSpacing: "-0.02em" }}
                      >
                        {g.title}
                      </span>{" "}
                      <span style={{ fontSize: "15px", color: "#4B5563" }}>{g.description}</span>{" "}
                      <span style={{ marginTop: "auto", fontSize: "13px", fontWeight: "600", color: "#6B7280" }}>
                        {g.dateLabel}
                        {" · "}
                        {g.read}
                      </span>
                    </SmartLink>
                  </li>
                </React.Fragment>
              ))}
            </ul>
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
