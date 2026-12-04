import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import SmartLink from "./SmartLink.jsx";
import SmartSplitLogo from "./SmartSplitLogo.jsx";
import { api, getUser } from "../lib/api.js";
import { getSetting } from "../lib/settings.js";

const NAV_ITEMS = [
  {
    key: "downloader",
    label: "Downloader",
    href: "Downloader.dc.html",
    path: "/app/downloader",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
      </svg>
    ),
  },
  {
    key: "smartsplit",
    label: "SmartSplit Studio",
    href: "SmartSplit.dc.html",
    path: "/app/smartsplit",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="6" cy="6" r="3"></circle>
        <circle cx="6" cy="18" r="3"></circle>
        <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
      </svg>
    ),
  },
  {
    key: "reaction",
    label: "Reaction Studio",
    href: "ReactionStudio.dc.html",
    path: "/app/reaction",
    altPaths: ["/app/reactions"],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"></path>
      </svg>
    ),
  },
  {
    key: "live",
    label: "Go Live",
    href: "LiveStudio.dc.html",
    path: "/app/live",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="2"></circle>
        <path d="M16.2 7.8a6 6 0 0 1 0 8.5M7.8 16.2a6 6 0 0 1 0-8.5M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"></path>
      </svg>
    ),
  },
  {
    key: "clips",
    label: "Clip Editor",
    href: "ClipEditor.dc.html",
    path: "/app/clips",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2"></rect>
        <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"></path>
      </svg>
    ),
  },
  {
    key: "voice",
    label: "AI Voice Studio",
    badge: "PRO",
    href: "VoiceStudio.dc.html",
    path: "/app/voice",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"></path>
      </svg>
    ),
  },
  {
    key: "publish",
    label: "Publish",
    href: "Publish.dc.html",
    path: "/app/publish",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12l16-8-6 16-3-7z"></path>
      </svg>
    ),
  },
  {
    key: "jobs",
    label: "Jobs",
    href: "Jobs.dc.html",
    path: "/app/jobs",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
      </svg>
    ),
  },
  {
    key: "connections",
    label: "Connections",
    href: "Connections.dc.html",
    path: "/app/connections",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"></path>
      </svg>
    ),
  },
];

export default function AppSidebar({ current, user: initialUser, usage }) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState(initialUser || getUser());

  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
      return;
    }
    const unsub = api.auth.subscribe(({ user: updatedUser }) => {
      if (updatedUser) setUser(updatedUser);
    });
    api.auth.me().then((u) => { if (u) setUser(u); }).catch(() => {});
    return unsub;
  }, [initialUser]);

  // Close drawer on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Handle escape key and lock body scroll on mobile when open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleSignOut = async (e) => {
    e?.preventDefault?.();
    try {
      await api.auth.logout();
    } finally {
      window.location.href = "/login";
    }
  };

  const name = user?.name || "Creator";
  const role = user?.role || "Creator";
  const planName = user?.plan?.name || (role ? `${role.charAt(0).toUpperCase() + role.slice(1)} · Pro Plan` : "Pro Plan");
  const initial = (name[0] || "C").toUpperCase();

  const isItemActive = (item) => {
    if (current) return current === item.key;
    if (location.pathname === item.path) return true;
    if (item.altPaths && item.altPaths.includes(location.pathname)) return true;
    return false;
  };

  const renderNavLinks = (onItemClick) => (
    <ul
      className="ss-sidebar-list"
      style={{
        listStyle: "none",
        margin: "0",
        padding: "0",
        display: "flex",
        flexDirection: "column",
        gap: "4px",
      }}
    >
      {NAV_ITEMS.map((item) => {
        const active = isItemActive(item);
        return (
          <li key={item.key}>
            <SmartLink
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                if (onItemClick) onItemClick();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                minHeight: "44px",
                padding: "0 12px",
                borderRadius: "10px",
                background: active ? "#1F3A2D" : "transparent",
                color: active ? "#FFFFFF" : "#A7B8AF",
                textDecoration: "none",
                fontWeight: active ? "700" : "600",
                fontSize: "14px",
                whiteSpace: "nowrap",
                transition: "background 0.15s ease, color 0.15s ease",
              }}
            >
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: active ? "#34D399" : "currentColor",
                }}
              >
                {item.icon}
              </span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && (
                <span
                  style={{
                    fontSize: "9.5px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "999px",
                    background: "rgba(52, 211, 153, 0.18)",
                    color: "#34D399",
                    letterSpacing: "0.06em",
                  }}
                >
                  {item.badge}
                </span>
              )}
            </SmartLink>
          </li>
        );
      })}
    </ul>
  );

  const renderProfile = () => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            background: "#047857",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "700",
            fontSize: "14px",
            flexShrink: 0,
          }}
        >
          {initial}
        </div>
        <div style={{ overflow: "hidden", minWidth: 0, flex: 1 }}>
          <p
            style={{
              margin: "0",
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: "600",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
              overflow: "hidden",
            }}
          >
            {name}
          </p>
          <p
            style={{
              margin: "0",
              color: "#6EE7B7",
              fontSize: "11px",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
              overflow: "hidden",
            }}
          >
            {planName}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        style={{
          minHeight: "36px",
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: "8px",
          color: "#D1D5DB",
          fontSize: "12px",
          fontWeight: "600",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          transition: "background 0.15s ease, border-color 0.15s ease, color 0.15s ease",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path>
        </svg>
        Sign out
      </button>
    </div>
  );

  return (
    <>
      {/* ---------- MOBILE TOPBAR (phones <= 640px) ---------- */}
      <header
        className="ss-mobile-topbar"
        style={{
          position: "sticky",
          top: 0,
          left: 0,
          right: 0,
          width: "100%",
          maxWidth: "100%",
          flexShrink: 0,
          height: "56px",
          background: "#0F1A15",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          display: "none", // overridden in global.css on mobile
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          zIndex: 90,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {/* Hamburger button on left */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Open sidebar"
            className="ss-hamburger-btn"
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              cursor: "pointer",
              padding: 0,
            }}
          >
            <span style={{ width: "18px", height: "2px", background: "#FFFFFF", borderRadius: "2px" }} />
            <span style={{ width: "18px", height: "2px", background: "#FFFFFF", borderRadius: "2px" }} />
            <span style={{ width: "18px", height: "2px", background: "#FFFFFF", borderRadius: "2px" }} />
          </button>

          <SmartLink
            href="Main.dc.html"
            style={{
              display: "flex",
              alignItems: "center",
              textDecoration: "none",
            }}
          >
            <SmartSplitLogo size={30} variant="full" textColor="#FFFFFF" />
          </SmartLink>
        </div>

        {/* User Initial Avatar on right */}
        <div
          onClick={() => setIsOpen(true)}
          role="button"
          tabIndex={0}
          aria-label="Open profile menu"
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "50%",
            background: "#047857",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "700",
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          {initial}
        </div>
      </header>

      {/* ---------- MOBILE BACKDROP OVERLAY ---------- */}
      {isOpen && (
        <div
          className="ss-mobile-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            zIndex: 998,
            animation: "ssFadeIn 0.2s ease forwards",
          }}
        />
      )}

      {/* ---------- MOBILE SLIDE-OUT SIDEBAR DRAWER (from Left) ---------- */}
      {isOpen && (
        <aside
          className="ss-mobile-sidebar-drawer"
          aria-label="Mobile Navigation Sidebar"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: "285px",
            maxWidth: "85vw",
            height: "100vh",
            background: "#0F1A15",
            borderRight: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "10px 0 35px rgba(0, 0, 0, 0.7)",
            display: "flex",
            flexDirection: "column",
            zIndex: 1000,
            boxSizing: "border-box",
            animation: "ssSlideInLeft 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          {/* Sidebar Drawer Header with Logo and Close '✕' Button */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 16px 14px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            }}
          >
            <SmartLink
              href="Main.dc.html"
              onClick={() => setIsOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
              }}
            >
              <SmartSplitLogo size={30} variant="full" textColor="#FFFFFF" />
            </SmartLink>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close sidebar"
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "8px",
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                color: "#D1D5DB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          {/* Sidebar Drawer Scrollable Body */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div>
              <p style={{ margin: "0 0 8px 10px", fontSize: "11px", fontWeight: "700", letterSpacing: "0.08em", color: "#6EE7B7", textTransform: "uppercase" }}>
                Navigation
              </p>
              {renderNavLinks(() => setIsOpen(false))}
            </div>

            {/* Usage Info Card if available */}
            {usage && (
              <div
                style={{
                  background: "#17271F",
                  border: "1px solid #22352B",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#A7B8AF" }}>
                  <span>Downloads today</span>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#FFFFFF" }}>
                    {`${usage.downloads_today ?? 0} / ${getSetting("daily_download_limit_free", 5)}`}
                  </span>
                </div>
                <div style={{ height: "4px", borderRadius: "2px", background: "#2A3F33" }}>
                  <div
                    style={{
                      width: `${Math.min(100, Math.round(((usage.downloads_today ?? 0) / (getSetting("daily_download_limit_free", 5) || 1)) * 100))}%`,
                      height: "4px",
                      borderRadius: "2px",
                      background: "#34D399",
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Drawer Footer with Profile */}
          <div
            style={{
              padding: "16px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0B1410",
              marginTop: "auto",
            }}
          >
            {renderProfile()}
          </div>
        </aside>
      )}

      {/* ---------- DESKTOP SIDEBAR (shown on screens > 640px) ---------- */}
      <nav
        className="ss-sidebar ss-desktop-sidebar"
        aria-label="Primary"
        style={{
          flex: "1 1 232px",
          boxSizing: "border-box",
          padding: "24px 16px",
          background: "#0F1A15",
          borderRight: "0",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
      >
        <SmartLink
          href="Main.dc.html"
          style={{
            display: "flex",
            alignItems: "center",
            padding: "0 8px",
            textDecoration: "none",
          }}
        >
          <SmartSplitLogo size={34} variant="full" textColor="#FFFFFF" />
        </SmartLink>

        {renderNavLinks()}

        {/* Optional usage info card */}
        {usage && (
          <div
            className="ss-sidebar-foot"
            style={{
              marginTop: "auto",
              background: "#17271F",
              border: "1px solid #22352B",
              borderRadius: "14px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <p style={{ margin: "0", fontSize: "13px", fontWeight: "700", color: "#FFFFFF" }}>
              {user?.plan?.name || "Free plan"}
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#A7B8AF" }}>
              <span>{"Downloads today"}</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                {`${usage.downloads_today ?? 0} / ${getSetting("daily_download_limit_free", 5)}`}
              </span>
            </div>
            <div style={{ height: "6px", borderRadius: "3px", background: "#2A3F33" }}>
              <div
                style={{
                  width: `${Math.min(100, Math.round(((usage.downloads_today ?? 0) / (getSetting("daily_download_limit_free", 5) || 1)) * 100))}%`,
                  height: "6px",
                  borderRadius: "3px",
                  background: "#34D399",
                }}
              />
            </div>
            <SmartLink href="/pricing" style={{ fontSize: "13px", fontWeight: "700", color: "#6EE7B7" }}>
              {"Upgrade to Premium"}
            </SmartLink>
          </div>
        )}

        <div style={{ marginTop: "auto", paddingTop: "16px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          {renderProfile()}
        </div>
      </nav>
    </>
  );
}
