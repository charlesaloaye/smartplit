import React, { useState, useEffect } from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import AdminSidebarProfile from "../components/AdminSidebarProfile.jsx";
import { DEFAULT_SETTINGS, updateCachedSettings } from "../lib/settings.js";
import { api, requireAdmin } from "../lib/api.js";

/* SmartSplit Admin - Settings & System Placeholders */
export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState("files"); // "files", "branding", "quotas", "pricing", "security", "switches", "team", "audit"
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [initialSettings, setInitialSettings] = useState({ ...DEFAULT_SETTINGS });
  const [adminTeam, setAdminTeam] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { type: 'success'|'error', message: string }
  const [hasChanges, setHasChanges] = useState(false);

  // Invite modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("support");
  const [inviting, setInviting] = useState(false);

  // Fetch settings from API
  const loadSettingsData = async () => {
    setLoading(true);
    try {
      const data = await api.admin.settings();
      if (data) {
        const merged = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
        setSettings(merged);
        setInitialSettings(merged);
        updateCachedSettings(merged);
        if (data.admin_team) setAdminTeam(data.admin_team);
        if (data.audit_logs) setAuditLogs(data.audit_logs);
      }
    } catch {
      // Fallback to defaults
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  const handleChange = (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    setHasChanges(JSON.stringify(updated) !== JSON.stringify(initialSettings));
  };

  const handleReset = () => {
    setSettings({ ...initialSettings });
    setHasChanges(false);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setToast(null);

    try {
      const data = await api.admin.updateSettings(settings);
      if (data) {
        const updated = { ...settings, ...(data.settings || {}) };
        setSettings(updated);
        setInitialSettings(updated);
        updateCachedSettings(updated);
        setHasChanges(false);
        setToast({ type: "success", message: "Settings and placeholders updated successfully." });
        setTimeout(() => setToast(null), 4000);
      }
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Failed to update settings. Please check your inputs.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInviteStaff = async (e) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;

    setInviting(true);
    try {
      const data = await api.admin.inviteStaff({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
      });

      setToast({
        type: "success",
        message: `Staff member ${data.user?.name || inviteName} created successfully.`,
      });
      setShowInviteModal(false);
      setInviteName("");
      setInviteEmail("");
      setInviteRole("support");
      loadSettingsData();
    } catch (err) {
      setToast({ type: "error", message: err.message || "Could not invite staff member." });
    } finally {
      setInviting(false);
    }
  };

  const tabs = [
    { id: "files", label: "Files & Limits", icon: "⚙️" },
    { id: "branding", label: "Branding & Placeholders", icon: "🏢" },
    { id: "emails", label: "Email Addresses", icon: "✉️" },
    { id: "quotas", label: "User Quotas & Tiers", icon: "📊" },
    { id: "pricing", label: "Pricing & Plans", icon: "💳" },
    { id: "security", label: "Security & Expirations", icon: "🔒" },
    { id: "switches", label: "Site Switches", icon: "🔘" },
    { id: "team", label: "Admin Team", icon: "👥", count: adminTeam.length },
    { id: "audit", label: "Audit Log", icon: "📋", count: auditLogs.length },
  ];

  return (
    <div
      className="ss-app-layout ss-admin-layout"
      style={{
        display: "flex",
        flexWrap: "wrap",
        minHeight: "100vh",
        background: "#F3F4F6",
        color: "#111827",
        fontFamily: "Manrope, system-ui, sans-serif",
        fontSize: "15px",
        lineHeight: "1.5",
      }}
    >
      {/* Sidebar */}
          <AdminSidebar current="settings" />

      {/* Main Content Area */}
      <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column" }}>
        {/* Top bar */}
        <header
          className="ss-admin-top"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "14px 32px",
            background: "#FFFFFF",
            borderBottom: "1px solid #E5E7EB",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                fontSize: "12px",
                fontWeight: "700",
                padding: "3px 10px",
                borderRadius: "999px",
                whiteSpace: "nowrap",
                background: "#E5F5EA",
                color: "#15803D",
              }}
            >
              {"Production Ready"}
            </span>
            <span style={{ fontSize: "13px", color: "#6B7280" }}>
              {settings.company_name}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <SmartLink
              href="Main.dc.html"
              style={{
                fontSize: "13px",
                fontWeight: "700",
                minHeight: "36px",
                padding: "0 14px",
                display: "inline-flex",
                alignItems: "center",
                borderRadius: "8px",
                border: "1px solid #E5E7EB",
                textDecoration: "none",
                color: "#374151",
              }}
            >
              {"View public site"}
            </SmartLink>
          </div>
        </header>

        {/* Content */}
        <main className="ss-app-main" style={{ flex: "1", boxSizing: "border-box", padding: "28px 32px 56px" }}>
          <div style={{ maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
            
            {/* Header with Title and Action buttons */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h1 style={{ margin: "0", fontWeight: "800", fontSize: "30px", letterSpacing: "-0.03em" }}>
                  {"Settings & System Configuration"}
                </h1>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Manage system limits, placeholders, branding, user quotas, and administrative permissions."}
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                {hasChanges && (
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#FDEEDC",
                      color: "#9A4A0B",
                      border: "1px solid #F5C7A2",
                    }}
                  >
                    {"Unsaved changes"}
                  </span>
                )}
                {hasChanges && (
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={saving}
                    style={{
                      minHeight: "42px",
                      padding: "0 14px",
                      borderRadius: "10px",
                      background: "#FFFFFF",
                      color: "#4B5563",
                      border: "1px solid #CBD2DC",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    {"Discard"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  style={{
                    minHeight: "42px",
                    padding: "0 20px",
                    borderRadius: "10px",
                    background: hasChanges ? "#047857" : "#9CA3AF",
                    color: "#FFFFFF",
                    border: "0",
                    fontSize: "13px",
                    fontWeight: "800",
                    cursor: hasChanges ? "pointer" : "not-allowed",
                    boxShadow: hasChanges ? "0 1px 2px rgba(4,120,87,0.3)" : "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {saving && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="animate-spin" style={{ animation: "spin 1s linear infinite" }}>
                      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                      <path d="M12 2a10 10 0 0 1 10 10" />
                    </svg>
                  )}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>

            {/* Toast notification banner */}
            {toast && (
              <div
                style={{
                  padding: "12px 18px",
                  borderRadius: "12px",
                  background: toast.type === "success" ? "#E5F5EA" : "#FDE8E6",
                  color: toast.type === "success" ? "#15803D" : "#B42318",
                  border: `1px solid ${toast.type === "success" ? "#A7E3BE" : "#F5C7C2"}`,
                  fontSize: "14px",
                  fontWeight: "600",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  style={{ background: "transparent", border: "0", cursor: "pointer", color: "inherit", fontWeight: "700" }}
                >
                  ×
                </button>
              </div>
            )}

            {/* Settings Category Navigation Tabs */}
            <div
              role="tablist"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "6px",
                background: "#FFFFFF",
                padding: "8px",
                borderRadius: "14px",
                border: "1px solid #E5E7EB",
              }}
            >
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "38px",
                    padding: "0 14px",
                    borderRadius: "8px",
                    border: "0",
                    background: activeTab === tab.id ? "#111827" : "transparent",
                    color: activeTab === tab.id ? "#FFFFFF" : "#4B5563",
                    fontSize: "13px",
                    fontWeight: activeTab === tab.id ? "700" : "600",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      style={{
                        fontSize: "11px",
                        padding: "1px 6px",
                        borderRadius: "999px",
                        background: activeTab === tab.id ? "#374151" : "#E5E7EB",
                        color: activeTab === tab.id ? "#FFFFFF" : "#374151",
                      }}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* TAB CONTENT SECTIONS */}

            {/* 1. Files & Retention Limits */}
            {activeTab === "files" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Files, Retention & Storage Limits"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Configure lifecycle deletion schedules, upload ceilings, and stream timeouts."}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="ret_temp" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Delete Temporary Files After (Hours)"}
                    </label>
                    <input
                      id="ret_temp"
                      type="number"
                      min="1"
                      max="720"
                      value={settings.retention_temporary_hours || 24}
                      onChange={(e) => handleChange("retention_temporary_hours", parseInt(e.target.value) || 24)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Downloads and intermediate files not saved as clips"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="ret_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Delete Finished Clips After - Free Plan (Days)"}
                    </label>
                    <input
                      id="ret_free"
                      type="number"
                      min="1"
                      max="365"
                      value={settings.retention_free_clip_days || 7}
                      onChange={(e) => handleChange("retention_free_clip_days", parseInt(e.target.value) || 7)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces '[N] days' across Free user dashboard"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="ret_prem" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Delete Finished Clips After - Premium Plan (Days)"}
                    </label>
                    <input
                      id="ret_prem"
                      type="number"
                      min="1"
                      max="3650"
                      value={settings.retention_premium_clip_days || 30}
                      onChange={(e) => handleChange("retention_premium_clip_days", parseInt(e.target.value) || 30)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Retention limit for Pro/Team subscribers"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="upl_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Largest Upload Allowed - Free Plan (MB)"}
                    </label>
                    <input
                      id="upl_free"
                      type="number"
                      min="10"
                      max="10240"
                      value={settings.max_upload_size_free_mb || 500}
                      onChange={(e) => handleChange("max_upload_size_free_mb", parseInt(e.target.value) || 500)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces '[SIZE]' on Free signup & public pricing"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="upl_pro" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Largest Upload Allowed - Pro Plan (MB)"}
                    </label>
                    <input
                      id="upl_pro"
                      type="number"
                      min="50"
                      max="20480"
                      value={settings.max_upload_size_pro_mb || 2048}
                      onChange={(e) => handleChange("max_upload_size_pro_mb", parseInt(e.target.value) || 2048)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"e.g. 2048 MB = 2 GB"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="max_stream" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Max Live Stream Length (Hours)"}
                    </label>
                    <input
                      id="max_stream"
                      type="number"
                      min="1"
                      max="24"
                      value={settings.max_livestream_hours || 4}
                      onChange={(e) => handleChange("max_livestream_hours", parseInt(e.target.value) || 4)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Continuous live stream session limit"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="cleanup" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Cleanup Schedule Description"}
                    </label>
                    <input
                      id="cleanup"
                      type="text"
                      value={settings.cleanup_schedule || "Every hour"}
                      onChange={(e) => handleChange("cleanup_schedule", e.target.value)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Background job frequency label"}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* 2. Branding & System Placeholders */}
            {activeTab === "branding" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Branding, Legal & System Placeholders"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Configure system-wide text placeholders so the application presents complete, verified legal and contact information."}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="comp_name" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Company Name (Replaces [COMPANY NAME])"}
                    </label>
                    <input
                      id="comp_name"
                      type="text"
                      value={settings.company_name || ""}
                      onChange={(e) => handleChange("company_name", e.target.value)}
                      placeholder="e.g. SmartSplit Technologies Inc."
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Used in footers, terms, copyright and official disclosures."}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="comp_addr" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Registered Address (Replaces [REGISTERED ADDRESS])"}
                    </label>
                    <input
                      id="comp_addr"
                      type="text"
                      value={settings.company_registered_address || ""}
                      onChange={(e) => handleChange("company_registered_address", e.target.value)}
                      placeholder="e.g. 100 Innovation Way, Suite 400"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Displayed on About and compliance pages."}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="comp_city" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"City, Country (Replaces [CITY, COUNTRY])"}
                    </label>
                    <input
                      id="comp_city"
                      type="text"
                      value={settings.company_city_country || ""}
                      onChange={(e) => handleChange("company_city_country", e.target.value)}
                      placeholder="e.g. San Francisco, CA 94105, USA"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Headquarters municipality and country"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label htmlFor="contact_email" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Primary Contact Email"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setActiveTab("emails")}
                        style={{ background: "none", border: "0", color: "#047857", fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: "0" }}
                      >
                        {"Configure all emails →"}
                      </button>
                    </div>
                    <input
                      id="contact_email"
                      type="email"
                      value={settings.contact_email || ""}
                      onChange={(e) => handleChange("contact_email", e.target.value)}
                      placeholder="e.g. hello@domain.com"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Default public contact and outbound system email (hello@domain.com)"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="reply_days" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Support Reply Turnaround (Days - Replaces [N] business days)"}
                    </label>
                    <input
                      id="reply_days"
                      type="number"
                      min="1"
                      max="14"
                      value={settings.contact_reply_days || 2}
                      onChange={(e) => handleChange("contact_reply_days", parseInt(e.target.value) || 2)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Target response time shown on Contact and Reports pages."}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="pay_methods" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Payment Methods (Replaces [PAYMENT METHODS])"}
                    </label>
                    <input
                      id="pay_methods"
                      type="text"
                      value={settings.payment_methods || ""}
                      onChange={(e) => handleChange("payment_methods", e.target.value)}
                      placeholder="e.g. Visa, Mastercard, American Express, Apple Pay, Google Pay"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Displayed on the public pricing page under accepted cards."}
                    </span>
                  </div>

                  <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="copy_notice" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Full Copyright & Fair-use Notice"}
                    </label>
                    <input
                      id="copy_notice"
                      type="text"
                      value={settings.company_copyright_notice || ""}
                      onChange={(e) => handleChange("company_copyright_notice", e.target.value)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Standard notice shown in the sub-footer of every public page."}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Email Configuration & System Addresses */}
            {activeTab === "emails" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "24px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Email Addresses & Contact Points"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Configure system-wide emails and department addresses. All public email links and outgoing mail default to hello@domain.com."}
                  </p>
                </div>

                <div
                  style={{
                    padding: "16px 20px",
                    borderRadius: "14px",
                    background: "#F0FDF4",
                    border: "1px solid #BBF7D0",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "14px",
                  }}
                >
                  <span style={{ fontSize: "20px", lineHeight: "1" }}>✉️</span>
                  <div style={{ fontSize: "13px", color: "#166534", lineHeight: "1.5" }}>
                    <strong>{"System Standard:"}</strong>{" "}
                    {"ALL emails across SmartSplit default to "}
                    <code style={{ background: "#DCFCE7", padding: "2px 6px", borderRadius: "4px", fontWeight: "700" }}>
                      {"hello@domain.com"}
                    </code>
                    {". You can customize any department or update the primary email below. Changes take effect across public contact cards and system mailers instantly upon saving."}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="tab_contact_email" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Primary Contact Email (Default for All)"}
                    </label>
                    <input
                      id="tab_contact_email"
                      type="email"
                      value={settings.contact_email || ""}
                      onChange={(e) => handleChange("contact_email", e.target.value)}
                      placeholder="e.g. hello@domain.com"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Fallback for all public links and outgoing MAIL_FROM sender"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="tab_support_email" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Customer Support Email"}
                    </label>
                    <input
                      id="tab_support_email"
                      type="email"
                      value={settings.support_email || ""}
                      onChange={(e) => handleChange("support_email", e.target.value)}
                      placeholder="e.g. hello@domain.com"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Shown on public Contact page under Support card"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="tab_partners_email" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Partnerships Email"}
                    </label>
                    <input
                      id="tab_partners_email"
                      type="email"
                      value={settings.partners_email || ""}
                      onChange={(e) => handleChange("partners_email", e.target.value)}
                      placeholder="e.g. hello@domain.com"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Shown on public Contact page under Partnerships card"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="tab_copyright_email" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Copyright & DMCA Email"}
                    </label>
                    <input
                      id="tab_copyright_email"
                      type="email"
                      value={settings.copyright_email || ""}
                      onChange={(e) => handleChange("copyright_email", e.target.value)}
                      placeholder="e.g. hello@domain.com"
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Shown on public Contact page under Copyright card"}
                    </span>
                  </div>
                </div>

                {/* Live Public Display Preview */}
                <div
                  style={{
                    padding: "20px",
                    borderRadius: "16px",
                    background: "#F9FAFB",
                    border: "1px solid #E5E7EB",
                  }}
                >
                  <p style={{ margin: "0 0 12px 0", fontSize: "13px", fontWeight: "800", color: "#374151", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {"Public Contact Cards Preview"}
                  </p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                    <div style={{ background: "#FFFFFF", padding: "14px 16px", borderRadius: "12px", border: "1px solid #E5E7EB" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280", display: "block", marginBottom: "4px" }}>{"Support Card"}</span>
                      <strong style={{ color: "#047857", fontSize: "14px", wordBreak: "break-all" }}>
                        {settings.support_email || settings.contact_email || "hello@domain.com"}
                      </strong>
                    </div>
                    <div style={{ background: "#FFFFFF", padding: "14px 16px", borderRadius: "12px", border: "1px solid #E5E7EB" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280", display: "block", marginBottom: "4px" }}>{"Partnerships Card"}</span>
                      <strong style={{ color: "#047857", fontSize: "14px", wordBreak: "break-all" }}>
                        {settings.partners_email || settings.contact_email || "hello@domain.com"}
                      </strong>
                    </div>
                    <div style={{ background: "#FFFFFF", padding: "14px 16px", borderRadius: "12px", border: "1px solid #E5E7EB" }}>
                      <span style={{ fontSize: "12px", color: "#6B7280", display: "block", marginBottom: "4px" }}>{"Copyright Card"}</span>
                      <strong style={{ color: "#047857", fontSize: "14px", wordBreak: "break-all" }}>
                        {settings.copyright_email || settings.contact_email || "hello@domain.com"}
                      </strong>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 3. User Quotas & Tier Limits */}
            {activeTab === "quotas" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"User Quotas & Tier Limits"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Configure limits for downloads, splits, processing minutes, and storage caps."}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_dl_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Daily Downloads Limit - Free Plan"}
                    </label>
                    <input
                      id="q_dl_free"
                      type="number"
                      min="1"
                      max="100"
                      value={settings.daily_download_limit_free || 5}
                      onChange={(e) => handleChange("daily_download_limit_free", parseInt(e.target.value) || 5)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces '[N] per day' on Downloader page"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_sp_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Daily Splits Limit - Free Plan"}
                    </label>
                    <input
                      id="q_sp_free"
                      type="number"
                      min="1"
                      max="500"
                      value={settings.daily_split_limit_free || 20}
                      onChange={(e) => handleChange("daily_split_limit_free", parseInt(e.target.value) || 20)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces '18 / [N]' on SmartSplit studio"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_proc_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Monthly Processing Minutes - Free"}
                    </label>
                    <input
                      id="q_proc_free"
                      type="number"
                      min="1"
                      max="600"
                      value={settings.monthly_processing_mins_free || 30}
                      onChange={(e) => handleChange("monthly_processing_mins_free", parseInt(e.target.value) || 30)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Minutes allocated per calendar month"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_proc_pro" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Monthly Processing Minutes - Pro Plan"}
                    </label>
                    <input
                      id="q_proc_pro"
                      type="number"
                      min="10"
                      max="5000"
                      value={settings.monthly_processing_mins_pro || 300}
                      onChange={(e) => handleChange("monthly_processing_mins_pro", parseInt(e.target.value) || 300)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces '[N] processing minutes' on pricing page"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_stor_free" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Storage Quota - Free Plan (GB)"}
                    </label>
                    <input
                      id="q_stor_free"
                      type="number"
                      min="1"
                      max="100"
                      value={settings.storage_quota_free_gb || 5}
                      onChange={(e) => handleChange("storage_quota_free_gb", parseInt(e.target.value) || 5)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Replaces 'of [N] GB' on user dashboard"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="q_stor_pro" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Storage Quota - Pro Plan (GB)"}
                    </label>
                    <input
                      id="q_stor_pro"
                      type="number"
                      min="5"
                      max="1000"
                      value={settings.storage_quota_pro_gb || 50}
                      onChange={(e) => handleChange("storage_quota_pro_gb", parseInt(e.target.value) || 50)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Storage allocation for Pro creators"}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* 4. Pricing & Plans */}
            {activeTab === "pricing" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Pricing & Plan Defaults"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Control subscription tier prices and annual discounts shown on public pricing pages."}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="p_pro" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Pro Plan Monthly Price ($/mo - Replaces [PRICE])"}
                    </label>
                    <input
                      id="p_pro"
                      type="number"
                      min="0"
                      step="1"
                      value={settings.price_pro_monthly || 19}
                      onChange={(e) => handleChange("price_pro_monthly", parseFloat(e.target.value) || 19)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Displayed on homepage and pricing cards."}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="p_team" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Team Plan Monthly Price ($/mo)"}
                    </label>
                    <input
                      id="p_team"
                      type="number"
                      min="0"
                      step="1"
                      value={settings.price_team_monthly || 49}
                      onChange={(e) => handleChange("price_team_monthly", parseFloat(e.target.value) || 49)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Agency & organization pricing tier"}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="p_disc" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Annual Discount (% - Replaces save [N]%)"}
                    </label>
                    <input
                      id="p_disc"
                      type="number"
                      min="0"
                      max="100"
                      value={settings.annual_discount_percent || 20}
                      onChange={(e) => handleChange("annual_discount_percent", parseInt(e.target.value) || 20)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Shown on the yearly toggle pill: 'save 20%'"}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* 5. Security & Expirations */}
            {activeTab === "security" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Security, Expirations & 2-Factor Authentication"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Control session and password reset security parameters."}
                  </p>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "18px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="sec_expiry" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                      {"Password Reset Link Expiry (Minutes - Replaces [N] minutes)"}
                    </label>
                    <input
                      id="sec_expiry"
                      type="number"
                      min="5"
                      max="1440"
                      value={settings.password_reset_expiry_minutes || 60}
                      onChange={(e) => handleChange("password_reset_expiry_minutes", parseInt(e.target.value) || 60)}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#FFFFFF",
                        color: "#111827",
                        fontSize: "14px",
                      }}
                    />
                    <span style={{ fontSize: "12px", color: "#6B7280" }}>
                      {"Shown on Forgot Password confirmations: 'It expires in 60 minutes.'"}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "16px 20px",
                      borderRadius: "12px",
                      border: "1px solid #E5E7EB",
                      background: "#F9FAFB",
                    }}
                  >
                    <div>
                      <p style={{ margin: "0", fontWeight: "700", fontSize: "14px" }}>
                        {"Enforce 2-Step Verification for Admins"}
                      </p>
                      <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                        {"Staff without 2-factor authentication cannot access the admin console."}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.two_factor_required_admins ? "true" : "false"}
                      onClick={() => handleChange("two_factor_required_admins", !settings.two_factor_required_admins)}
                      style={{
                        width: "44px",
                        height: "26px",
                        borderRadius: "13px",
                        border: "0",
                        position: "relative",
                        cursor: "pointer",
                        background: settings.two_factor_required_admins ? "#047857" : "#CBD2DC",
                        transition: "background 0.2s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "4px",
                          left: settings.two_factor_required_admins ? "22px" : "4px",
                          width: "18px",
                          height: "18px",
                          borderRadius: "9px",
                          background: "#FFFFFF",
                          transition: "left 0.2s ease",
                        }}
                      ></span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* 6. Site Switches */}
            {activeTab === "switches" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <div>
                  <h2 style={{ margin: "0 0 4px 0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Global Site Switches"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#6B7280" }}>
                    {"Quick toggles for maintenance mode, registration, AI processing, and live streaming capabilities."}
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[
                    {
                      key: "maintenance_mode",
                      title: "Maintenance mode",
                      desc: "Shows a maintenance banner and pauses new splits/downloads. In-flight jobs finish.",
                      value: !!settings.maintenance_mode,
                      accent: "#B42318",
                    },
                    {
                      key: "signups_enabled",
                      title: "New sign-ups",
                      desc: "Allow new users to register on the platform. Disable to make the site invite-only.",
                      value: !!settings.signups_enabled,
                      accent: "#047857",
                    },
                    {
                      key: "ai_enabled",
                      title: "AI features",
                      desc: "Enables Gemini AI clip titling, speech-to-text, and viral scene detection.",
                      value: !!settings.ai_enabled,
                      accent: "#047857",
                    },
                    {
                      key: "live_enabled",
                      title: "Live streaming",
                      desc: "Enables MediaMTX multistreaming ingest and live monitoring across destinations.",
                      value: !!settings.live_enabled,
                      accent: "#047857",
                    },
                  ].map((sw) => (
                    <div
                      key={sw.key}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "16px 20px",
                        borderRadius: "14px",
                        border: "1px solid #F0F2F4",
                        background: sw.value && sw.key === "maintenance_mode" ? "#FEF2F2" : "#FFFFFF",
                      }}
                    >
                      <div>
                        <p style={{ margin: "0", fontWeight: "700", fontSize: "14px", color: sw.key === "maintenance_mode" && sw.value ? "#B42318" : "#111827" }}>
                          {sw.title}
                        </p>
                        <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#6B7280" }}>
                          {sw.desc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sw.value ? "true" : "false"}
                        onClick={() => handleChange(sw.key, !sw.value)}
                        style={{
                          width: "44px",
                          height: "26px",
                          borderRadius: "13px",
                          border: "0",
                          position: "relative",
                          cursor: "pointer",
                          background: sw.value ? sw.accent : "#CBD2DC",
                          transition: "background 0.2s ease",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: "4px",
                            left: sw.value ? "22px" : "4px",
                            width: "18px",
                            height: "18px",
                            borderRadius: "9px",
                            background: "#FFFFFF",
                            transition: "left 0.2s ease",
                          }}
                        ></span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 7. Admin Team */}
            {activeTab === "team" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    padding: "20px 20px 0",
                  }}
                >
                  <div>
                    <h2 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                      {"Administrative Team"}
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6B7280" }}>
                      {"Team members with access to audit logs, user management, and system limits."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(true)}
                    style={{
                      minHeight: "38px",
                      padding: "0 16px",
                      borderRadius: "10px",
                      background: "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25)",
                      border: "0",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>+</span>
                    <span>{"Invite staff"}</span>
                  </button>
                </div>

                {adminTeam.length === 0 ? (
                  <EmptyState
                    type="users"
                    title="No staff members yet"
                    description="Invite moderators, support agents, or co-owners to help manage the SmartSplit platform."
                    actionText="Invite first staff member"
                    onAction={() => setShowInviteModal(true)}
                  />
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "640px", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr style={{ color: "#6B7280", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 20px", fontWeight: "700" }}>{"Person"}</th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>{"Role"}</th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>{"Security"}</th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>{"Status"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminTeam.map((member) => (
                          <tr key={member.id} style={{ borderTop: "1px solid #F0F2F4" }}>
                            <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                              <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                <span
                                  style={{
                                    flex: "0 0 auto",
                                    width: "36px",
                                    height: "36px",
                                    borderRadius: "18px",
                                    background: "#E7F6EE",
                                    color: "#065F46",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: "800",
                                    fontSize: "13px",
                                  }}
                                >
                                  {(member.name || "A").slice(0, 2).toUpperCase()}
                                </span>
                                <span>
                                  <span style={{ display: "block", fontWeight: "700" }}>{member.name}</span>
                                  <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>{member.email}</span>
                                </span>
                              </span>
                            </td>
                            <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  textTransform: "capitalize",
                                  background: member.role === "owner" ? "#111827" : "#EEF0F4",
                                  color: member.role === "owner" ? "#FFFFFF" : "#374151",
                                }}
                              >
                                {member.role}
                              </span>
                            </td>
                            <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  background: member.two_factor_confirmed_at ? "#E5F5EA" : "#FDEEDC",
                                  color: member.two_factor_confirmed_at ? "#15803D" : "#9A4A0B",
                                }}
                              >
                                {member.two_factor_confirmed_at ? "2-step on" : "2-step not set up"}
                              </span>
                            </td>
                            <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                              <span style={{ fontSize: "13px", color: member.status === "active" ? "#15803D" : "#6B7280" }}>
                                {member.status || "active"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* 8. Audit Log */}
            {activeTab === "audit" && (
              <section
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div style={{ padding: "20px 20px 0" }}>
                  <h2 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                    {"Administrative Audit Trail"}
                  </h2>
                  <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6B7280" }}>
                    {"Logged actions, settings modifications, quota adjustments, and staff additions."}
                  </p>
                </div>

                {auditLogs.length === 0 ? (
                  <EmptyState
                    type="audit"
                    title="No audit events recorded"
                    description="All configuration changes, staff invites, and quota adjustments will be tracked in this verifiable log."
                  />
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "640px", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr style={{ color: "#6B7280", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 20px", fontWeight: "700" }}>{"Action"}</th>
                          <th scope="col" style={{ textAlign: "left", padding: "12px 12px", fontWeight: "700" }}>{"Initiator"}</th>
                          <th scope="col" style={{ textAlign: "right", padding: "12px 20px", fontWeight: "700" }}>{"Time"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.map((log) => (
                          <tr key={log.id} style={{ borderTop: "1px solid #F0F2F4" }}>
                            <td style={{ padding: "14px 20px", verticalAlign: "middle" }}>
                              <p style={{ margin: "0", fontWeight: "700", color: "#111827" }}>{log.description}</p>
                              {log.properties && Object.keys(log.properties).length > 0 && (
                                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#6B7280", fontFamily: "'JetBrains Mono', monospace" }}>
                                  {Object.keys(log.properties).slice(0, 4).join(", ")}
                                </p>
                              )}
                            </td>
                            <td style={{ padding: "14px 12px", verticalAlign: "middle" }}>
                              <span style={{ fontWeight: "600", color: "#374151" }}>{log.causer_name}</span>
                              {log.causer_email && (
                                <span style={{ display: "block", fontSize: "12px", color: "#9CA3AF" }}>{log.causer_email}</span>
                              )}
                            </td>
                            <td style={{ padding: "14px 20px", textAlign: "right", verticalAlign: "middle", color: "#6B7280", fontSize: "13px", whiteSpace: "nowrap" }}>
                              {log.created_at}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

          </div>
        </main>
      </div>

      {/* Invite Staff Modal */}
      {showInviteModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: "0",
            background: "rgba(17, 24, 39, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "440px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div>
              <h3 style={{ margin: "0", fontSize: "18px", fontWeight: "800" }}>{"Invite Staff Member"}</h3>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#6B7280" }}>
                {"Create an administrative account with role-based dashboard permissions."}
              </p>
            </div>

            <form onSubmit={handleInviteStaff} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>{"Full Name"}</label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="e.g. Samuel Adebayo"
                  style={{
                    minHeight: "42px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "1px solid #CBD2DC",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>{"Email Address"}</label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. samuel@domain.com"
                  style={{
                    minHeight: "42px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "1px solid #CBD2DC",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>{"Staff Role"}</label>
                <SearchableSelect
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  options={[
                    { value: "support", label: "Support (Handle reports & view jobs)" },
                    { value: "moderator", label: "Moderator (User review & content flag)" },
                    { value: "owner", label: "Owner (Full administrative rights)" },
                  ]}
                  style={{
                    minHeight: "42px",
                    borderRadius: "8px",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  disabled={inviting}
                  style={{
                    minHeight: "40px",
                    padding: "0 14px",
                    borderRadius: "8px",
                    background: "#FFFFFF",
                    border: "1px solid #CBD2DC",
                    color: "#374151",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  {"Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  style={{
                    minHeight: "40px",
                    padding: "0 18px",
                    borderRadius: "8px",
                    background: "#047857",
                    border: "0",
                    color: "#FFFFFF",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  {inviting ? "Inviting..." : "Send invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
