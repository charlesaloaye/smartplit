import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { SCREENS, linkPathFor } from "../routes.js";

const GROUPS = ["Public website", "Account", "App", "Admin"];

/** Every screen in one place, for design review and QA. */
export default function ScreensIndexPage() {
  useEffect(() => {
    document.title = "All screens - SmartSplit";
    document.body.style.background = "#F1F5F2";
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F1F5F2",
        color: "#111827",
        fontFamily: "Manrope, system-ui, sans-serif",
        lineHeight: 1.5,
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "56px 24px 80px",
          display: "flex",
          flexDirection: "column",
          gap: 40,
        }}
      >
        <header style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "#111827",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: 20,
              width: "fit-content",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
              <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857" />
              <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2" />
            </svg>
            SmartSplit
          </Link>
          <h1 style={{ margin: 0, fontWeight: 800, fontSize: 44, letterSpacing: "-0.035em" }}>All screens</h1>
          <p style={{ margin: 0, color: "#4B5563", fontSize: 17 }}>
            {SCREENS.length} screens. Screens with a phone design switch automatically on small screens; use the Phone
            link to preview it here.
          </p>
        </header>

        {GROUPS.map((group) => (
          <section key={group} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontWeight: 800, fontSize: 22, letterSpacing: "-0.02em" }}>{group}</h2>
            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: 12,
              }}
            >
              {SCREENS.filter((s) => s.group === group).map((s) => {
                const to = linkPathFor(s);
                return (
                  <li
                    key={s.path}
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: 16,
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
                    }}
                  >
                    <div>
                      <p style={{ margin: 0, fontWeight: 800 }}>{s.label}</p>
                      <p
                        style={{ margin: 0, fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#4B5563" }}
                      >
                        {to}
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link to={`${to}?view=desktop`} style={pill(true)}>
                        Desktop
                      </Link>
                      {s.mobile ? (
                        <Link to={`${to}?view=mobile`} style={pill(false)}>
                          Phone
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function pill(primary) {
  return {
    minHeight: 36,
    padding: "0 14px",
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    fontSize: 13,
    fontWeight: 700,
    textDecoration: "none",
    background: primary ? "#047857" : "#FFFFFF",
    color: primary ? "#FFFFFF" : "#111827",
    border: primary ? "0" : "1px solid #CBD2DC",
  };
}
