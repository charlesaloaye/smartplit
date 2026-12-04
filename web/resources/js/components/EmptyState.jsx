import React from "react";
import SmartLink from "./SmartLink.jsx";

/**
 * Professional, reusable EmptyState component for SmartSplit.
 *
 * Props:
 * - type: "jobs" | "clips" | "downloads" | "connections" | "search" | "users" | "reports" | "audit" | "general"
 * - title: string
 * - description: string
 * - actionText: string (optional)
 * - actionHref: string (optional)
 * - onAction: function (optional)
 * - secondaryText: string (optional)
 * - secondaryHref: string (optional)
 * - onSecondary: function (optional)
 * - compact: boolean (optional)
 * - style: object (optional)
 */
export default function EmptyState({
  type = "general",
  icon,
  title,
  description,
  actionText,
  actionLabel,
  actionHref,
  onAction,
  secondaryText,
  secondaryLabel,
  secondaryActionLabel,
  secondaryHref,
  secondaryActionHref,
  onSecondary,
  compact = false,
  style = {},
}) {
  const primaryLabel = actionText || actionLabel;
  const secondaryBtnLabel = secondaryText || secondaryLabel || secondaryActionLabel;
  const secHref = secondaryHref || secondaryActionHref;

  const getIcon = () => {
    if (icon) return icon;
    switch (type) {
      case "live":
        return (
          <svg width={compact ? "22" : "28"} height={compact ? "22" : "28"} viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M12 12h.01M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5M19.1 4.9C23 8.8 23 15.2 19.1 19.1" />
          </svg>
        );
      case "notifications":
        return (
          <svg width={compact ? "22" : "28"} height={compact ? "22" : "28"} viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        );
      case "jobs":
        return (
          <svg width={compact ? "22" : "28"} height={compact ? "22" : "28"} viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            <circle cx="17" cy="15" r="4" fill="#E5F5EA" stroke="#047857" />
            <path d="M17 13.5v1.5l1 1" stroke="#047857" />
          </svg>
        );
      case "clips":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
            <line x1="7" y1="2" x2="7" y2="22" />
            <line x1="17" y1="2" x2="17" y2="22" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <line x1="2" y1="7" x2="7" y2="7" />
            <line x1="2" y1="17" x2="7" y2="17" />
            <line x1="17" y1="17" x2="22" y2="17" />
            <line x1="17" y1="7" x2="22" y2="7" />
          </svg>
        );
      case "downloads":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
        );
      case "connections":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        );
      case "search":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" strokeDasharray="2 2" />
          </svg>
        );
      case "users":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        );
      case "reports":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <polyline points="9 12 11 14 15 10" />
          </svg>
        );
      case "audit":
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        );
      default:
        return (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <line x1="8" y1="21" x2="16" y2="21" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        );
    }
  };

  return (
    <div
      className="ss-empty-state"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: compact ? "32px 20px" : "56px 24px",
        margin: "0 auto",
        maxWidth: compact ? "100%" : "540px",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          width: compact ? "52px" : "64px",
          height: compact ? "52px" : "64px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, #E5F5EA 0%, #D1F2DE 100%)",
          border: "1px solid rgba(4, 120, 87, 0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: compact ? "14px" : "18px",
          boxShadow: "0 4px 14px rgba(4, 120, 87, 0.08)",
        }}
      >
        {getIcon()}
      </div>

      <h3
        style={{
          margin: "0 0 8px 0",
          fontFamily: "Manrope, system-ui, sans-serif",
          fontWeight: "800",
          fontSize: compact ? "16px" : "18px",
          letterSpacing: "-0.02em",
          color: "#111827",
        }}
      >
        {title}
      </h3>

      {description && (
        <p
          style={{
            margin: "0 0 20px 0",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "14px",
            lineHeight: "1.55",
            color: "#6B7280",
            maxWidth: "420px",
          }}
        >
          {description}
        </p>
      )}

      {(primaryLabel || secondaryBtnLabel) && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
          }}
        >
          {primaryLabel && actionHref && (
            <SmartLink
              href={actionHref}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                minHeight: compact ? "36px" : "42px",
                padding: compact ? "0 14px" : "0 18px",
                borderRadius: "10px",
                background: "#047857",
                color: "#FFFFFF",
                fontSize: compact ? "12px" : "13px",
                fontWeight: "700",
                textDecoration: "none",
                boxShadow: "0 1px 2px rgba(4, 120, 87, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.15)",
                cursor: "pointer",
              }}
            >
              {primaryLabel}
            </SmartLink>
          )}

          {primaryLabel && !actionHref && onAction && (
            <button
              type="button"
              onClick={onAction}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                minHeight: compact ? "36px" : "42px",
                padding: compact ? "0 14px" : "0 18px",
                borderRadius: "10px",
                background: "#047857",
                color: "#FFFFFF",
                border: "0",
                fontSize: compact ? "12px" : "13px",
                fontWeight: "700",
                boxShadow: "0 1px 2px rgba(4, 120, 87, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.15)",
                cursor: "pointer",
              }}
            >
              {primaryLabel}
            </button>
          )}

          {secondaryBtnLabel && secHref && (
            <SmartLink
              href={secHref}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: compact ? "36px" : "42px",
                padding: compact ? "0 12px" : "0 16px",
                borderRadius: "10px",
                background: "#FFFFFF",
                color: "#374151",
                border: "1px solid #D1D5DB",
                fontSize: compact ? "12px" : "13px",
                fontWeight: "600",
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              {secondaryBtnLabel}
            </SmartLink>
          )}

          {secondaryBtnLabel && !secHref && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: compact ? "36px" : "42px",
                padding: compact ? "0 12px" : "0 16px",
                borderRadius: "10px",
                background: "#FFFFFF",
                color: "#374151",
                border: "1px solid #D1D5DB",
                fontSize: compact ? "12px" : "13px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              {secondaryBtnLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
