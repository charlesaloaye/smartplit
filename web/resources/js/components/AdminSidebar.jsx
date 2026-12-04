import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import SmartLink from "./SmartLink.jsx";
import SmartSplitLogo from "./SmartSplitLogo.jsx";
import AdminSidebarProfile from "./AdminSidebarProfile.jsx";

const ADMIN_NAV_ITEMS = [
  {
    key: "overview",
    label: "Overview",
    href: "AdminOverview.dc.html",
    path: "/admin",
    altPaths: ["/admin/overview"],
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="9" rx="1.5"></rect>
        <rect x="14" y="3" width="7" height="5" rx="1.5"></rect>
        <rect x="14" y="12" width="7" height="9" rx="1.5"></rect>
        <rect x="3" y="16" width="7" height="5" rx="1.5"></rect>
      </svg>
    ),
  },
  {
    key: "users",
    label: "Users",
    href: "AdminUsers.dc.html",
    path: "/admin/users",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="8" r="3.5"></circle>
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6 6 0 0 1 3.5 5.5"></path>
      </svg>
    ),
  },
  {
    key: "jobs",
    label: "Jobs",
    href: "AdminJobs.dc.html",
    path: "/admin/jobs",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
      </svg>
    ),
  },
  {
    key: "platforms",
    label: "Platforms",
    href: "AdminPlatforms.dc.html",
    path: "/admin/platforms",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"></path>
      </svg>
    ),
  },
  {
    key: "billing",
    label: "Billing",
    href: "AdminBilling.dc.html",
    path: "/admin/billing",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2"></rect>
        <path d="M2 10h20M6 15h3"></path>
      </svg>
    ),
  },
  {
    key: "reports",
    label: "Reports",
    href: "AdminReports.dc.html",
    path: "/admin/reports",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 20V10M12 20V4M6 20v-6"></path>
      </svg>
    ),
  },
  {
    key: "settings",
    label: "Settings",
    href: "AdminSettings.dc.html",
    path: "/admin/settings",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
      </svg>
    ),
  },
];

export default function AdminSidebar({ current }) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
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
      {ADMIN_NAV_ITEMS.map((item) => {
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
                background: active ? "#1F2937" : "transparent",
                color: active ? "#FFFFFF" : "#9CA3AF",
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
              <span>{item.label}</span>
            </SmartLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* ---------- MOBILE TOP HEADER (shown on phones <= 640px) ---------- */}
      <header
        className="ss-mobile-topbar ss-admin-mobile-topbar"
        style={{
          position: "sticky",
          top: 0,
          left: 0,
          right: 0,
          width: "100%",
          maxWidth: "100%",
          flexShrink: 0,
          height: "60px",
          background: "#111827",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
          display: "none",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          zIndex: 90,
          boxSizing: "border-box",
        }}
      >
        <SmartLink
          href="AdminOverview.dc.html"
          onClick={() => setIsOpen(false)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "#FFFFFF",
            textDecoration: "none",
            fontWeight: "800",
            fontSize: "18px",
            letterSpacing: "-0.02em",
          }}
        >
          <SmartSplitLogo size={32} variant="full" textColor="#FFFFFF" />
          <span
            style={{
              fontSize: "10px",
              fontWeight: "800",
              letterSpacing: "0.08em",
              padding: "2px 6px",
              borderRadius: "4px",
              background: "#34D399",
              color: "#0F1A15",
            }}
          >
            ADMIN
          </span>
        </SmartLink>

        {/* Hamburger Button */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open admin sidebar"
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
          className="ss-mobile-sidebar-drawer ss-admin-mobile-sidebar-drawer"
          aria-label="Admin Navigation Sidebar"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: "285px",
            maxWidth: "85vw",
            height: "100vh",
            background: "#111827",
            borderRight: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "10px 0 35px rgba(0, 0, 0, 0.7)",
            display: "flex",
            flexDirection: "column",
            zIndex: 1000,
            boxSizing: "border-box",
            animation: "ssSlideInLeft 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        >
          {/* Header with Admin Logo and Close '✕' Button */}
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
              href="AdminOverview.dc.html"
              onClick={() => setIsOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#FFFFFF",
                textDecoration: "none",
                fontWeight: "800",
                fontSize: "17px",
                letterSpacing: "-0.02em",
              }}
            >
              <SmartSplitLogo size={28} variant="full" textColor="#FFFFFF" />
              <span
                style={{
                  fontSize: "9px",
                  fontWeight: "800",
                  letterSpacing: "0.08em",
                  padding: "2px 5px",
                  borderRadius: "4px",
                  background: "#34D399",
                  color: "#0F1A15",
                }}
              >
                ADMIN
              </span>
            </SmartLink>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close admin sidebar"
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

          {/* Scrollable Navigation List */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <p style={{ margin: "0 0 8px 10px", fontSize: "11px", fontWeight: "700", letterSpacing: "0.08em", color: "#34D399", textTransform: "uppercase" }}>
              Admin Panel
            </p>
            {renderNavLinks(() => setIsOpen(false))}
          </div>

          {/* Footer Profile & Sign Out */}
          <div
            style={{
              padding: "16px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)",
              background: "#0B0F17",
            }}
          >
            <AdminSidebarProfile />
          </div>
        </aside>
      )}

      {/* ---------- DESKTOP SIDEBAR (shown on screens > 640px) ---------- */}
      <nav
        className="ss-sidebar ss-desktop-sidebar"
        aria-label="Admin"
        style={{
          flex: "1 1 240px",
          boxSizing: "border-box",
          padding: "24px 16px",
          background: "#111827",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
      >
        <SmartLink
          href="AdminOverview.dc.html"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "0 8px",
            color: "#FFFFFF",
            textDecoration: "none",
            fontWeight: "800",
            fontSize: "19px",
            letterSpacing: "-0.02em",
          }}
        >
          <SmartSplitLogo size={32} variant="full" textColor="#FFFFFF" />
          <span
            style={{
              fontSize: "10px",
              fontWeight: "800",
              letterSpacing: "0.08em",
              padding: "3px 7px",
              borderRadius: "6px",
              background: "#34D399",
              color: "#0F1A15",
            }}
          >
            {"ADMIN"}
          </span>
        </SmartLink>

        {renderNavLinks()}

        <AdminSidebarProfile />
      </nav>
    </>
  );
}
