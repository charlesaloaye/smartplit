import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { GUIDES, AUTHOR } from "../content/guides.js";
import { PLATFORMS } from "../content/platforms.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Guides */
export default class GuidesPage extends React.Component {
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
    var self = this;
    var cat = this.state.cat || "All";
    var cats = ["All"];
    GUIDES.forEach(function (g) {
      if (cats.indexOf(g.category) === -1) cats.push(g.category);
    });
    var tone =
      "width: fit-content; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: #E7F6EE; color: #065F46;";
    var shown = GUIDES.filter(function (g) {
      return cat === "All" || g.category === cat;
    });
    function card(g) {
      return Object.assign({}, g, { href: "GuideArticle.dc.html?slug=" + g.slug, chip: tone });
    }
    var list = (cat === "All" ? shown.slice(1) : shown).map(card);
    return {
      cats: cats.map(function (c) {
        var on = c === cat;
        return {
          label: c,
          on: on,
          pick: function () {
            self.setState({ cat: c });
          },
          style:
            "min-height: 40px; padding: 0 16px; border-radius: 999px; font-weight: 700; font-size: 14px; cursor: pointer; " +
            (on
              ? "background: #111827; color: #FFFFFF; border: 1px solid #111827;"
              : "background: #FFFFFF; color: #374151; border: 1px solid #CFE7DA;"),
        };
      }),
      showFeatured: cat === "All",
      featured: card(GUIDES[0]),
      list: list,
      platforms: PLATFORMS.map(function (p) {
        return {
          slug: p.slug,
          name: p.name,
          letter: p.letter,
          href: "PlatformDownloader.dc.html?slug=" + p.slug,
          mark:
            "flex: 0 0 auto; width: 32px; height: 32px; border-radius: 9px; background: " +
            p.color +
            "; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 13px;",
        };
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
                {"Guides"}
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
                {"Get more from every video you make."}
              </h1>{" "}
              <p className="ss-lead" style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px" }}>
                {
                  "Practical, step-by-step guides on downloading, clipping, reactions, going live and growing on short video."
                }
              </p>{" "}
              <div
                role="group"
                aria-label="Filter guides by topic"
                style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
              >
                {(v.cats || []).map((c, $index) => (
                  <React.Fragment key={$index}>
                    <button type="button" aria-pressed={c.on} onClick={c.pick} style={css(c.style)}>
                      {c.label}
                    </button>
                  </React.Fragment>
                ))}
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
              paddingBottom: "24px",
            }}
          >
            {v.showFeatured ? (
              <>
                <SmartLink
                  href={v.featured.href}
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "24px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    display: "flex",
                    flexWrap: "wrap",
                    overflow: "hidden",
                    color: "#111827",
                    textDecoration: "none",
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      flex: "1 1 360px",
                      minHeight: "260px",
                      background: "#0F1A15",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: "10%",
                        right: "10%",
                        top: "50%",
                        height: "64px",
                        transform: "translateY(-50%)",
                        borderRadius: "14px",
                        background: "#1F3A2D",
                      }}
                    ></div>{" "}
                    <div
                      style={{
                        position: "absolute",
                        left: "30%",
                        top: "calc(50% - 46px)",
                        width: "4px",
                        height: "92px",
                        background: "#34D399",
                        borderRadius: "2px",
                      }}
                    ></div>{" "}
                    <div
                      style={{
                        position: "absolute",
                        left: "55%",
                        top: "calc(50% - 46px)",
                        width: "4px",
                        height: "92px",
                        background: "#F5B94A",
                        borderRadius: "2px",
                      }}
                    ></div>{" "}
                    <div
                      style={{
                        position: "absolute",
                        left: "75%",
                        top: "calc(50% - 46px)",
                        width: "4px",
                        height: "92px",
                        background: "#34D399",
                        borderRadius: "2px",
                      }}
                    ></div>
                  </div>{" "}
                  <div
                    style={{
                      flex: "1 1 420px",
                      padding: "36px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                      boxSizing: "border-box",
                    }}
                  >
                    <span
                      style={{
                        width: "fit-content",
                        fontSize: "12px",
                        fontWeight: "800",
                        padding: "4px 10px",
                        borderRadius: "999px",
                        background: "#047857",
                        color: "#FFFFFF",
                      }}
                    >
                      {"Featured · "}
                      {v.featured.category}
                    </span>{" "}
                    <span
                      className="ss-h2"
                      style={{ fontWeight: "800", fontSize: "32px", lineHeight: "1.12", letterSpacing: "-0.03em" }}
                    >
                      {v.featured.title}
                    </span>{" "}
                    <span style={{ fontSize: "17px", color: "#4B5563" }}>{v.featured.description}</span>{" "}
                    <span style={{ fontSize: "14px", fontWeight: "700", color: "#047857" }}>{"Read the guide"}</span>
                  </div>
                </SmartLink>
              </>
            ) : null}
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
            <h2
              style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}
            >
              {"All guides"}
            </h2>{" "}
            <ul
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px",
              }}
            >
              {(v.list || []).map((g, $index) => (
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
              {"Downloaders for every platform"}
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
              {(v.platforms || []).map((p, $index) => (
                <React.Fragment key={$index}>
                  <li>
                    <SmartLink
                      href={p.href}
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
                      <SocialIcon platform={p.slug || p.name} size={32} />
                      {p.name}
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
                alignItems: "flex-end",
                gap: "24px",
              }}
            >
              <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <h2 style={{ margin: "0", fontWeight: "800", fontSize: "26px", letterSpacing: "-0.03em" }}>
                  {"New guides in your inbox"}
                </h2>
                <p style={{ margin: "0", color: "#4B5563" }}>{"One short email when a new guide is out. No spam."}</p>
              </div>{" "}
              <form
                style={{ flex: "1 1 420px", display: "flex", flexWrap: "wrap", gap: "10px" }}
                onSubmit={preventSubmit}
              >
                <label
                  htmlFor="nl-email"
                  style={{
                    position: "absolute",
                    width: "1px",
                    height: "1px",
                    overflow: "hidden",
                    clip: "rect(0 0 0 0)",
                  }}
                >
                  {"Email"}
                </label>{" "}
                <input
                  id="nl-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  style={{
                    flex: "1 1 220px",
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
                  {"Subscribe"}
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
