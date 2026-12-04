import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { GUIDES, AUTHOR } from "../content/guides.js";
import { PLATFORMS } from "../content/platforms.js";
import { getSetting } from "../lib/settings.js";

/* SmartSplit - Guide */
export default class GuideArticlePage extends React.Component {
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
    var a =
      GUIDES.filter(function (g) {
        return g.slug === params.slug;
      })[0] || GUIDES[0];
    var tone =
      "width: fit-content; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: #E7F6EE; color: #065F46;";
    return {
      author: AUTHOR,
      a: Object.assign({}, a, {
        sections: a.sections.map(function (s) {
          return Object.assign({}, s, {
            anchor: "#" + s.id,
            hasSteps: s.steps.length > 0,
            hasTip: !!s.tip,
            stepList: s.steps.map(function (t, i) {
              return { n: i + 1, text: t };
            }),
          });
        }),
      }),
      related: GUIDES.filter(function (g) {
        return g.slug !== a.slug;
      })
        .slice(0, 3)
        .map(function (g) {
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
                paddingTop: "56px",
                paddingBottom: "48px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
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
                <SmartLink href="Guides.dc.html" style={{ color: "#4B5563" }}>
                  {"Guides"}
                </SmartLink>
                <span aria-hidden="true">{"/"}</span>
                <span style={{ color: "#111827", fontWeight: "600" }}>{v.a.category}</span>
              </nav>{" "}
              <h1
                className="ss-display"
                style={{
                  margin: "0",
                  fontWeight: "800",
                  fontSize: "56px",
                  lineHeight: "1.05",
                  letterSpacing: "-0.04em",
                  maxWidth: "900px",
                }}
              >
                {v.a.title}
              </h1>{" "}
              <p
                className="ss-lead"
                style={{ margin: "0", fontSize: "19px", color: "#4B5563", maxWidth: "640px", maxWidth: "760px" }}
              >
                {v.a.description}
              </p>{" "}
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "4px" }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "22px",
                    background: "#047857",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: "800",
                  }}
                >
                  {v.author.initials}
                </span>{" "}
                <div>
                  <p style={{ margin: "0", fontWeight: "800" }}>{v.author.name}</p>
                  <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                    <time dateTime={v.a.date}>{v.a.dateLabel}</time>
                    {" · "}
                    {v.a.read}
                  </p>
                </div>
              </div>
            </section>
          </div>{" "}
          <div
            style={{
              maxWidth: "1200px",
              margin: "0 auto",
              paddingLeft: "24px",
              paddingRight: "24px",
              paddingTop: "48px",
              paddingBottom: "48px",
              display: "flex",
              flexWrap: "wrap-reverse",
              gap: "48px",
              alignItems: "flex-start",
            }}
          >
            <article
              style={{
                flex: "999 1 560px",
                minWidth: "0",
                maxWidth: "760px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
                fontSize: "18px",
                lineHeight: "1.7",
                color: "#1F2937",
              }}
            >
              <p style={{ margin: "0", fontSize: "20px", lineHeight: "1.6", color: "#111827" }}>{v.a.intro}</p>{" "}
              {(v.a.sections || []).map((s, $index) => (
                <React.Fragment key={$index}>
                  <h2
                    id={s.id}
                    className="ss-h2"
                    style={{
                      margin: "24px 0 0",
                      fontWeight: "800",
                      fontSize: "30px",
                      lineHeight: "1.15",
                      letterSpacing: "-0.03em",
                      color: "#111827",
                      scrollMarginTop: "24px",
                    }}
                  >
                    {s.h}
                  </h2>{" "}
                  {(s.paras || []).map((para, $index) => (
                    <React.Fragment key={$index}>
                      <p style={{ margin: "0" }}>{para}</p>
                    </React.Fragment>
                  ))}{" "}
                  {s.hasSteps ? (
                    <>
                      <ol
                        style={{
                          margin: "0",
                          padding: "0",
                          listStyle: "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        {(s.stepList || []).map((st, $index) => (
                          <React.Fragment key={$index}>
                            <li
                              style={{
                                display: "flex",
                                gap: "14px",
                                alignItems: "flex-start",
                                padding: "14px 16px",
                                borderRadius: "14px",
                                background: "#FFFFFF",
                                border: "1px solid #EBEDF1",
                                fontSize: "17px",
                              }}
                            >
                              <span
                                aria-hidden="true"
                                style={{
                                  flex: "0 0 auto",
                                  width: "28px",
                                  height: "28px",
                                  borderRadius: "14px",
                                  background: "#E7F6EE",
                                  color: "#065F46",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontWeight: "800",
                                  fontSize: "14px",
                                }}
                              >
                                {st.n}
                              </span>
                              <span>{st.text}</span>
                            </li>
                          </React.Fragment>
                        ))}
                      </ol>
                    </>
                  ) : null}{" "}
                  {s.hasTip ? (
                    <>
                      <aside
                        style={{
                          display: "flex",
                          gap: "12px",
                          padding: "16px 18px",
                          borderRadius: "14px",
                          background: "#E7F6EE",
                          color: "#065F46",
                          fontSize: "16px",
                        }}
                      >
                        <strong style={{ flex: "0 0 auto" }}>{"Tip"}</strong>
                        <span>{s.tip}</span>
                      </aside>
                    </>
                  ) : null}
                </React.Fragment>
              ))}{" "}
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "28px",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  marginTop: "16px",
                }}
              >
                <div>
                  <p style={{ margin: "0", fontWeight: "800", fontSize: "20px", color: "#111827" }}>
                    {"Try it on your next video"}
                  </p>
                  <p style={{ margin: "0", fontSize: "15px", color: "#4B5563" }}>{"Free to start. No card needed."}</p>
                </div>{" "}
                <SmartLink
                  href="SignUp.dc.html"
                  style={{
                    background: "#047857",
                    color: "#FFFFFF",
                    boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                    minHeight: "52px",
                    boxSizing: "border-box",
                    padding: "0 22px",
                    borderRadius: "12px",
                    textDecoration: "none",
                    fontWeight: "800",
                    fontSize: "16px",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {"Get started free"}
                </SmartLink>
              </div>{" "}
              <h2
                id="faq"
                className="ss-h2"
                style={{
                  margin: "24px 0 0",
                  fontWeight: "800",
                  fontSize: "30px",
                  lineHeight: "1.15",
                  letterSpacing: "-0.03em",
                  color: "#111827",
                }}
              >
                {"Questions"}
              </h2>{" "}
              <div>
                {(v.a.faq || []).map((f, $index) => (
                  <React.Fragment key={$index}>
                    <details style={{ borderTop: "1px solid #E3E6EC", padding: "18px 0" }}>
                      <summary style={{ cursor: "pointer", fontWeight: "700", fontSize: "17px", color: "#111827" }}>
                        {f.q}
                      </summary>
                      <p style={{ margin: "10px 0 0", fontSize: "16px", color: "#4B5563" }}>{f.a}</p>
                    </details>
                  </React.Fragment>
                ))}
              </div>
            </article>{" "}
            <aside
              aria-label="On this page"
              style={{ flex: "1 1 260px", minWidth: "0", display: "flex", flexDirection: "column", gap: "10px" }}
            >
              <p
                style={{
                  margin: "0",
                  fontSize: "13px",
                  fontWeight: "800",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#6B7280",
                }}
              >
                {"On this page"}
              </p>{" "}
              <ul
                style={{
                  listStyle: "none",
                  margin: "0",
                  padding: "0",
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  borderLeft: "2px solid #CFE7DA",
                }}
              >
                {(v.a.sections || []).map((s, $index) => (
                  <React.Fragment key={$index}>
                    <li>
                      <SmartLink
                        href={s.anchor}
                        style={{
                          display: "block",
                          padding: "6px 0 6px 14px",
                          color: "#374151",
                          textDecoration: "none",
                          fontSize: "15px",
                          fontWeight: "600",
                        }}
                      >
                        {s.h}
                      </SmartLink>
                    </li>
                  </React.Fragment>
                ))}
                <li>
                  <SmartLink
                    href="#faq"
                    style={{
                      display: "block",
                      padding: "6px 0 6px 14px",
                      color: "#374151",
                      textDecoration: "none",
                      fontSize: "15px",
                      fontWeight: "600",
                    }}
                  >
                    {"Questions"}
                  </SmartLink>
                </li>
              </ul>
            </aside>
          </div>{" "}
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
              {"Keep reading"}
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
              {(v.related || []).map((g, $index) => (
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
