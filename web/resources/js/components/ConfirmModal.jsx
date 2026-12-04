import React, { useEffect, useRef } from "react";

/**
 * Modern Confirmation Modal for SmartSplit.
 * Replaces browser native alert()/confirm() with an elegant, responsive,
 * accessible, glassmorphic modal matching the SmartSplit brand design system.
 */
export default function ConfirmModal({
  isOpen,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger", // 'danger' | 'warning' | 'primary' | 'info'
  icon = "trash", // 'trash' | 'warning' | 'alert' | 'check' | 'stop' | 'info'
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  const confirmBtnRef = useRef(null);

  // Lock background scroll and listen for ESC key
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        e.preventDefault();
        onCancel && onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    // Auto-focus confirm button
    const timer = setTimeout(() => {
      if (confirmBtnRef.current) {
        confirmBtnRef.current.focus();
      }
    }, 50);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  // Tone color configurations
  const toneConfigs = {
    danger: {
      iconBg: "#FEF2F2",
      iconBorder: "#FEE2E2",
      iconColor: "#DC2626",
      btnBg: "#DC2626",
      btnHover: "#B91C1C",
      btnText: "#FFFFFF",
      btnShadow: "0 1px 2px rgba(220, 38, 38, 0.25), 0 4px 12px rgba(220, 38, 38, 0.2)",
      defaultIcon: "trash",
    },
    warning: {
      iconBg: "#FFFBEB",
      iconBorder: "#FEF3C7",
      iconColor: "#D97706",
      btnBg: "#D97706",
      btnHover: "#B45309",
      btnText: "#FFFFFF",
      btnShadow: "0 1px 2px rgba(217, 119, 6, 0.25), 0 4px 12px rgba(217, 119, 6, 0.2)",
      defaultIcon: "warning",
    },
    primary: {
      iconBg: "#ECFDF5",
      iconBorder: "#A7F3D0",
      iconColor: "#047857",
      btnBg: "#047857",
      btnHover: "#065F46",
      btnText: "#FFFFFF",
      btnShadow: "0 1px 2px rgba(4, 120, 87, 0.25), 0 4px 12px rgba(4, 120, 87, 0.2)",
      defaultIcon: "check",
    },
    info: {
      iconBg: "#EFF6FF",
      iconBorder: "#BFDBFE",
      iconColor: "#2563EB",
      btnBg: "#2563EB",
      btnHover: "#1D4ED8",
      btnText: "#FFFFFF",
      btnShadow: "0 1px 2px rgba(37, 99, 235, 0.25), 0 4px 12px rgba(37, 99, 235, 0.2)",
      defaultIcon: "info",
    },
  };

  const currentTone = toneConfigs[tone] || toneConfigs.danger;
  const currentIcon = icon || currentTone.defaultIcon;

  // Render icon SVG
  const renderIcon = () => {
    switch (currentIcon) {
      case "trash":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
        );
      case "stop":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"></rect>
          </svg>
        );
      case "check":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        );
      case "info":
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        );
      case "warning":
      case "alert":
      default:
        return (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        boxSizing: "border-box",
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        animation: "ssFadeIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel && onCancel();
        }
      }}
    >
      <style>{`
        @keyframes ssFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes ssPopIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes ssSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "460px",
          background: "#FFFFFF",
          borderRadius: "20px",
          border: "1px solid #E5E7EB",
          boxShadow:
            "0 20px 45px -10px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(15, 23, 42, 0.05)",
          padding: "24px 24px 20px",
          boxSizing: "border-box",
          fontFamily: "Manrope, system-ui, sans-serif",
          animation: "ssPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Close Button */}
        {!loading && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            style={{
              position: "absolute",
              top: "16px",
              right: "16px",
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              border: "none",
              background: "#F3F4F6",
              color: "#6B7280",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 0.15s, color 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#E5E7EB";
              e.currentTarget.style.color = "#111827";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#F3F4F6";
              e.currentTarget.style.color = "#6B7280";
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}

        <div style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
          {/* Tone Icon Circle */}
          <div
            style={{
              width: "48px",
              height: "48px",
              minWidth: "48px",
              borderRadius: "14px",
              background: currentTone.iconBg,
              border: `1px solid ${currentTone.iconBorder}`,
              color: currentTone.iconColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: `0 0 0 6px ${currentTone.iconBg}`,
            }}
          >
            {renderIcon()}
          </div>

          {/* Header & Description */}
          <div style={{ flex: 1, minWidth: 0, paddingRight: "16px" }}>
            <h3
              id="confirm-modal-title"
              style={{
                margin: 0,
                fontSize: "18px",
                fontWeight: "800",
                color: "#111827",
                letterSpacing: "-0.02em",
                lineHeight: "1.3",
              }}
            >
              {title}
            </h3>
            {message && (
              <p
                style={{
                  margin: "8px 0 0",
                  fontSize: "14px",
                  lineHeight: "1.55",
                  color: "#4B5563",
                  wordBreak: "break-word",
                }}
              >
                {message}
              </p>
            )}
          </div>
        </div>

        {/* Optional Custom Content (e.g. Job details preview or Warning box) */}
        {children && <div style={{ marginTop: "16px" }}>{children}</div>}

        {/* Action Buttons */}
        <div
          style={{
            marginTop: "24px",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            style={{
              minHeight: "42px",
              padding: "0 18px",
              borderRadius: "10px",
              border: "1px solid #CBD2DC",
              background: "#FFFFFF",
              color: "#374151",
              fontSize: "14px",
              fontWeight: "600",
              cursor: loading ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background 0.15s, border-color 0.15s",
              opacity: loading ? 0.6 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = "#F9FAFB";
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.background = "#FFFFFF";
            }}
          >
            {cancelLabel}
          </button>

          <button
            ref={confirmBtnRef}
            type="button"
            disabled={loading}
            onClick={onConfirm}
            style={{
              minHeight: "42px",
              padding: "0 20px",
              borderRadius: "10px",
              border: "none",
              background: currentTone.btnBg,
              color: currentTone.btnText,
              fontSize: "14px",
              fontWeight: "700",
              cursor: loading ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: currentTone.btnShadow,
              transition: "background 0.15s, transform 0.1s",
              opacity: loading ? 0.8 : 1,
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.background = currentTone.btnHover;
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.background = currentTone.btnBg;
            }}
          >
            {loading && (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animation: "ssSpin 0.75s linear infinite" }}
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
              </svg>
            )}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
