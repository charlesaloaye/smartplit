import React, { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { resolveHref } from "../routes.js";

export default function NotFoundPage() {
  const location = useLocation();
  const full = location.pathname + location.search + location.hash;
  const resolved = resolveHref(full);

  // If a mock or legacy .dc.html URL was opened, redirect immediately to the active route
  if (resolved && resolved !== full && !resolved.includes(".dc.html")) {
    return <Navigate to={resolved} replace />;
  }

  useEffect(() => {
    document.title = "Page not found - SmartSplit";
    document.body.style.background = "#E3F3EA";
    let robots = document.head.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex");
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        boxSizing: "border-box",
        padding: "48px 24px",
        background: "#E3F3EA",
        color: "#111827",
        fontFamily: "Manrope, system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        textAlign: "center",
      }}
    >
      <p
        style={{
          margin: 0,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 13,
          letterSpacing: "0.08em",
          color: "#047857",
        }}
      >
        404
      </p>
      <h1 style={{ margin: 0, fontWeight: 800, fontSize: 48, letterSpacing: "-0.04em" }}>This page does not exist</h1>
      <p style={{ margin: 0, color: "#4B5563", fontSize: 17, maxWidth: 460 }}>
        The link may be old or mistyped. Head back home and pick up where you left off.
      </p>
      <Link
        to="/"
        style={{
          minHeight: 52,
          boxSizing: "border-box",
          padding: "0 24px",
          borderRadius: 12,
          background: "#047857",
          color: "#FFFFFF",
          textDecoration: "none",
          fontWeight: 800,
          display: "flex",
          alignItems: "center",
          marginTop: 8,
        }}
      >
        Back to SmartSplit
      </Link>
    </main>
  );
}
