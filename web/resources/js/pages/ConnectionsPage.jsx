import React from "react";
import AppSidebar from "../components/AppSidebar.jsx";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import EmptyState from "../components/EmptyState.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import { Skeleton, SkeletonList } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api } from "../lib/api.js";
import { auth } from "../lib/auth.js";

/* SmartSplit - Connected accounts */
export default class ConnectionsPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      platforms: [],
      autoPostRules: {
        enabled: false,
        accounts: ["tiktok", "instagram", "youtube"],
        pace: "one_a_day",
        time_local: "18:00",
        require_approval: true,
        only_selected: true,
      },
      loading: true,
      connectingPlatform: null,
      disconnectingPlatform: null,
      confirmDisconnectPlatform: null,
      savingDestination: false,
      statusMessage: null,
      streamKeyName: "",
      streamKeyUrl: "",
      streamKeyValue: "",
      user: auth.getUser(),
    };

    this.handleConnect = this.handleConnect.bind(this);
    this.handleDisconnect = this.handleDisconnect.bind(this);
    this.handleConfirmDisconnect = this.handleConfirmDisconnect.bind(this);
    this.handleSaveCustomStreamKey = this.handleSaveCustomStreamKey.bind(this);
    this.handleToggleAutoPost = this.handleToggleAutoPost.bind(this);
    this.handleUpdateAutoPost = this.handleUpdateAutoPost.bind(this);
  }

  componentDidMount() {
    this.setState({ user: auth.getUser() });
    this.showSignInResult();
    this.loadData();
  }

  showSignInResult() {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("connected");
    const error = params.get("error");
    if (!connected && !error) return;

    this.setState({
      statusMessage: connected
        ? { type: "success", text: `Connected ${connected}. Your clips can now be posted there.` }
        : { type: "error", text: error },
    });
    window.history.replaceState(null, "", window.location.pathname);
  }

  async loadData() {
    this.setState({ loading: true });
    try {
      const [connRes, rulesRes] = await Promise.allSettled([
        api.connections.list(),
        api.connections.getAutoPostRules(),
      ]);

      let platforms = [];
      if (connRes.status === "fulfilled" && connRes.value?.platforms) {
        platforms = connRes.value.platforms;
      } else {
        platforms = this.getFallbackPlatforms();
      }

      let autoPostRules = this.state.autoPostRules;
      if (rulesRes.status === "fulfilled" && rulesRes.value?.rules) {
        autoPostRules = rulesRes.value.rules;
      }

      this.setState({ platforms, autoPostRules, loading: false });
    } catch (err) {
      console.warn("Failed to load connections data:", err);
      this.setState({
        platforms: this.getFallbackPlatforms(),
        loading: false,
      });
    }
  }

  getFallbackPlatforms() {
    return [
      { id: "tiktok", key: "tiktok", name: "TikTok", account: null, connected: false, live_eligible: false },
      { id: "instagram", key: "instagram", name: "Instagram", account: null, connected: false, live_eligible: false },
      { id: "youtube", key: "youtube", name: "YouTube Shorts", account: null, connected: false, live_eligible: false },
      { id: "facebook", key: "facebook", name: "Facebook", account: null, connected: false, live_eligible: false },
      { id: "x", key: "x", name: "X (Twitter)", account: null, connected: false, live_eligible: false },
      { id: "snapchat", key: "snapchat", name: "Snapchat", account: null, connected: false, live_eligible: false },
      { id: "pinterest", key: "pinterest", name: "Pinterest", account: null, connected: false, live_eligible: false },
      { id: "linkedin", key: "linkedin", name: "LinkedIn", account: null, connected: false, live_eligible: false },
      { id: "threads", key: "threads", name: "Threads", account: null, connected: false, live_eligible: false },
      { id: "reddit", key: "reddit", name: "Reddit", account: null, connected: false, live_eligible: false },
    ];
  }

  async handleConnect(platformId) {
    this.setState({ connectingPlatform: platformId, statusMessage: null });
    try {
      // Sign-in happens on the platform's own page; it sends the person back here.
      const res = await api.connections.getRedirectUrl(platformId);
      window.location.assign(res.authorization_url);
    } catch (err) {
      this.setState({
        connectingPlatform: null,
        statusMessage: { type: "error", text: err.message || `Could not connect ${platformId}.` },
      });
    }
  }

  handleDisconnect(platform) {
    this.setState({ confirmDisconnectPlatform: platform });
  }

  async handleConfirmDisconnect() {
    const platform = this.state.confirmDisconnectPlatform;
    if (!platform) return;
    const platformId = platform.id || platform;
    const platformName = platform.name || platformId;
    this.setState({ disconnectingPlatform: platformId, statusMessage: null });
    try {
      await api.connections.disconnect(platformId);
      await this.loadData();
      this.setState({
        disconnectingPlatform: null,
        confirmDisconnectPlatform: null,
        statusMessage: { type: "success", text: `Disconnected ${platformName} successfully.` },
      });
    } catch (err) {
      this.setState({
        disconnectingPlatform: null,
        confirmDisconnectPlatform: null,
        statusMessage: { type: "error", text: err.message || `Failed to disconnect ${platformName}.` },
      });
    }
  }

  async handleSaveCustomStreamKey(e) {
    e.preventDefault();
    const { streamKeyName, streamKeyUrl, streamKeyValue } = this.state;
    if (!streamKeyName || !streamKeyUrl || !streamKeyValue) {
      this.setState({ statusMessage: { type: "error", text: "Please enter name, server address, and stream key." } });
      return;
    }
    this.setState({ savingDestination: true, statusMessage: null });
    try {
      await api.live.addCustomDestination({
        name: streamKeyName,
        rtmp_url: streamKeyUrl,
        stream_key: streamKeyValue,
      });
      this.setState({
        savingDestination: false,
        streamKeyName: "",
        streamKeyUrl: "",
        streamKeyValue: "",
        statusMessage: { type: "success", text: `Custom destination "${streamKeyName}" saved successfully!` },
      });
    } catch (err) {
      this.setState({
        savingDestination: false,
        statusMessage: { type: "error", text: err.message || "Failed to save stream destination." },
      });
    }
  }

  async handleToggleAutoPost() {
    const current = !!this.state.autoPostRules?.enabled;
    const newEnabled = !current;
    try {
      await api.connections.updateAutoPostRules({ enabled: newEnabled });
      this.setState({
        autoPostRules: { ...this.state.autoPostRules, enabled: newEnabled },
        statusMessage: { type: "success", text: `Auto-post ${newEnabled ? "enabled" : "disabled"}.` },
      });
    } catch (err) {
      this.setState({ statusMessage: { type: "error", text: "Failed to update auto-post status." } });
    }
  }

  async handleUpdateAutoPost(field, val) {
    try {
      await api.connections.updateAutoPostRules({ [field]: val });
      this.setState({
        autoPostRules: { ...this.state.autoPostRules, [field]: val },
        statusMessage: { type: "success", text: "Auto-post rule updated." },
      });
    } catch (err) {
      console.warn("Failed to update auto-post rule", err);
    }
  }

  render() {
    const { platforms, autoPostRules, loading, connectingPlatform, disconnectingPlatform, savingDestination, statusMessage, user, streamKeyName, streamKeyUrl, streamKeyValue } = this.state;
    const connectedCount = platforms.filter((p) => p.connected).length;

    return (
      <>
        <div
          className="ss-app-layout"
          style={{
            display: "flex",
            flexWrap: "wrap",
            minHeight: "100vh",
            background: "#EEF3F0",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.5",
          }}
        >
          <AppSidebar current="connections" />

          {/* Main Content */}
          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "40px 40px 64px" }}
          >
            <div
              style={{ maxWidth: "1040px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}
            >
              {/* Status Alert Banner */}
              {statusMessage && (
                <div
                  style={{
                    padding: "12px 18px",
                    borderRadius: "12px",
                    background: statusMessage.type === "error" ? "#FEF2F2" : "#ECFDF5",
                    border: `1px solid ${statusMessage.type === "error" ? "#FCA5A5" : "#6EE7B7"}`,
                    color: statusMessage.type === "error" ? "#991B1B" : "#065F46",
                    fontSize: "14px",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span>{statusMessage.text}</span>
                  <button
                    type="button"
                    onClick={() => this.setState({ statusMessage: null })}
                    style={{ background: "transparent", border: 0, cursor: "pointer", fontSize: "16px", color: "inherit" }}
                  >
                    ✕
                  </button>
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <h1 style={{ margin: "0", fontWeight: "800", fontSize: "34px", letterSpacing: "-0.03em" }}>
                  {"Connected accounts"}
                </h1>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Connect once, then post or schedule clips to every platform from SmartSplit."}
                </p>
              </div>

              {/* Platforms Section */}
              <section
                aria-labelledby="c-accounts"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 22px 12px" }}>
                  <h2
                    id="c-accounts"
                    style={{
                      margin: "0",
                      fontWeight: "800",
                      fontSize: "18px",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {"Platforms"}
                  </h2>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#E5F5EA",
                      color: "#15803D",
                    }}
                  >
                    {`${connectedCount} connected`}
                  </span>
                </div>

                {loading ? (
                  <SkeletonList count={6} />
                ) : platforms.length === 0 ? (
                  <EmptyState
                    type="connections"
                    title="No platforms available"
                    description="Supported social networks will appear here once configured."
                  />
                ) : (
                <ul style={{ listStyle: "none", margin: "0", padding: "0" }}>
                  {platforms.map((p) => {
                    const isConnected = !!p.connected;
                    const isBusy = connectingPlatform === p.id || disconnectingPlatform === p.id;

                    return (
                      <li
                        key={p.id}
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "14px",
                          padding: "16px 22px",
                          borderTop: "1px solid #F0F2F4",
                        }}
                      >
                        <SocialIcon platform={p.id || p.name} size={44} />

                        <div style={{ flex: "1 1 220px", minWidth: "0" }}>
                          <p style={{ margin: "0", fontWeight: "800" }}>{p.name}</p>
                          <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>
                            {isConnected ? (p.account || "Connected account") : "Not connected"}
                          </p>
                          {isConnected && (
                            <p
                              style={{
                                margin: "6px 0 0",
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "12px",
                              }}
                            >
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "5px",
                                  fontWeight: "800",
                                  padding: "2px 8px",
                                  borderRadius: "999px",
                                  background: p.live_eligible !== false ? "#E5F5EA" : "#FDE8E6",
                                  color: p.live_eligible !== false ? "#15803D" : "#B42318",
                                }}
                              >
                                {"Live"}
                              </span>
                              <span style={{ color: p.live_eligible !== false ? "#15803D" : "#B42318", fontWeight: "600" }}>
                                {p.live_eligible === true ? "Allowed. Ready to stream." : "Going live is coming soon."}
                              </span>
                            </p>
                          )}
                        </div>

                        {isConnected ? (
                          <>
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: "700",
                                padding: "4px 10px",
                                borderRadius: "999px",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {"Connected"}
                            </span>
                            <button
                              type="button"
                              onClick={() => this.handleDisconnect(p)}
                              disabled={isBusy}
                              style={{
                                minHeight: "40px",
                                padding: "0 14px",
                                borderRadius: "10px",
                                border: "1px solid #CBD2DC",
                                background: "#FFFFFF",
                                color: "#111827",
                                fontSize: "13px",
                                fontWeight: "700",
                                cursor: "pointer",
                              }}
                            >
                              {disconnectingPlatform === p.id ? "Disconnecting..." : "Disconnect"}
                            </button>
                          </>
                        ) : p.coming_soon || p.can_connect === false ? (
                          <span
                            style={{
                              fontSize: "12px",
                              fontWeight: "700",
                              padding: "4px 10px",
                              borderRadius: "999px",
                              background: "#F1F3F6",
                              color: "#4B5563",
                            }}
                          >
                            {p.status_note || "Coming soon"}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => this.handleConnect(p.id)}
                            disabled={isBusy}
                            style={{
                              minHeight: "40px",
                              padding: "0 16px",
                              borderRadius: "10px",
                              border: "0",
                              background: "#047857",
                              color: "#FFFFFF",
                              boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                              fontSize: "13px",
                              fontWeight: "700",
                              cursor: "pointer",
                            }}
                          >
                            {connectingPlatform === p.id ? "Connecting..." : "Connect"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                )}

                <p
                  style={{
                    margin: "0",
                    padding: "14px 22px",
                    borderTop: "1px solid #F0F2F4",
                    background: "#FAFBFA",
                    fontSize: "13px",
                    color: "#4B5563",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="10" width="16" height="10" rx="2"></rect>
                    <path d="M8 10V7a4 4 0 0 1 8 0v3"></path>
                  </svg>
                  {"You sign in on each platform's official OAuth connection. We never see or store your passwords."}
                </p>
              </section>

              {/* Personal Cloud Storage (Google Drive & OneDrive) Section */}
              <section
                id="cloud-storage"
                aria-labelledby="c-storage"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span style={{ background: "#D1FAE5", color: "#065F46", padding: "2px 10px", borderRadius: "999px", fontSize: "11px", fontWeight: "800", textTransform: "uppercase" }}>
                        Zero-Expiration Storage
                      </span>
                    </div>
                    <h2 id="c-storage" style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                      {"Personal Cloud Drives (Google Drive & OneDrive)"}
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563" }}>
                      {"Videos stay on SmartSplit servers for up to 5 days. Connect your personal cloud drive to keep your clips permanently with zero extra storage bills."}
                    </p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", paddingTop: "8px" }}>
                  {/* Google Drive Card */}
                  <div style={{ border: "1px solid #E5E7EB", borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "12px", background: "#F9FAFB" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB" }}>
                        <svg width="22" height="22" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontWeight: "800", fontSize: "15px" }}>Google Drive</div>
                        <div style={{ fontSize: "12px", color: "#6B7280" }}>Direct sync to /SmartSplit folder</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (window.location.href = "/api/v1/storage/cloud/google_drive/connect")}
                      style={{
                        background: "#047857",
                        color: "#FFFFFF",
                        border: 0,
                        padding: "10px 16px",
                        borderRadius: "8px",
                        fontWeight: "700",
                        fontSize: "13px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      Connect Google Drive
                    </button>
                  </div>

                  {/* Microsoft OneDrive Card */}
                  <div style={{ border: "1px solid #E5E7EB", borderRadius: "16px", padding: "18px", display: "flex", flexDirection: "column", gap: "12px", background: "#F9FAFB" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#0078D4", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="#FFFFFF">
                          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontWeight: "800", fontSize: "15px" }}>Microsoft OneDrive</div>
                        <div style={{ fontSize: "12px", color: "#6B7280" }}>Direct sync to OneDrive approot</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (window.location.href = "/api/v1/storage/cloud/onedrive/connect")}
                      style={{
                        background: "#0078D4",
                        color: "#FFFFFF",
                        border: 0,
                        padding: "10px 16px",
                        borderRadius: "8px",
                        fontWeight: "700",
                        fontSize: "13px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      Connect OneDrive
                    </button>
                  </div>
                </div>

                <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: "12px", padding: "12px 16px", fontSize: "13px", color: "#166534", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>💡</span>
                  <span>
                    <strong>Apple & Mac users:</strong> On iPhone and iPad, SmartSplit automatically saves directly to Apple Photos & iCloud Drive with 1 tap.
                  </span>
                </div>
              </section>

              {/* Custom Stream Key Section */}
              <section
                id="live"
                aria-labelledby="c-live"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                }}
              >
                <div>
                  <h2
                    id="c-live"
                    style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}
                  >
                    {"Live streaming access & Custom destinations"}
                  </h2>
                  <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                    {"Broadcast directly to any platform using standard RTMP server credentials and a stream key."}
                  </p>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #F0F2F4",
                    paddingTop: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <h3 style={{ margin: "0", fontWeight: "800", fontSize: "16px", letterSpacing: "-0.02em" }}>
                    {"Add a platform with a stream key"}
                  </h3>

                  <form
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "12px",
                      alignItems: "end",
                    }}
                    onSubmit={this.handleSaveCustomStreamKey}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="k-name" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Name"}
                      </label>
                      <input
                        id="k-name"
                        type="text"
                        value={streamKeyName}
                        onChange={(e) => this.setState({ streamKeyName: e.target.value })}
                        placeholder="e.g. Church website"
                        style={{
                          minHeight: "44px",
                          boxSizing: "border-box",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="k-url" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Server address"}
                      </label>
                      <input
                        id="k-url"
                        type="text"
                        value={streamKeyUrl}
                        onChange={(e) => this.setState({ streamKeyUrl: e.target.value })}
                        placeholder="rtmps://..."
                        style={{
                          minHeight: "44px",
                          boxSizing: "border-box",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: "13px",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="k-key" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Stream key"}
                      </label>
                      <input
                        id="k-key"
                        type="password"
                        autoComplete="off"
                        value={streamKeyValue}
                        onChange={(e) => this.setState({ streamKeyValue: e.target.value })}
                        placeholder="Paste your key"
                        style={{
                          minHeight: "44px",
                          boxSizing: "border-box",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                        }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingDestination}
                      style={{
                        minHeight: "44px",
                        padding: "0 18px",
                        borderRadius: "10px",
                        border: "0",
                        background: "#111827",
                        color: "#FFFFFF",
                        fontWeight: "800",
                        cursor: "pointer",
                      }}
                    >
                      {savingDestination ? "Saving..." : "Save destination"}
                    </button>
                  </form>
                  <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                    {"Stream keys are encrypted and stored safely."}
                  </p>
                </div>
              </section>

              {/* Auto-Post Rules Section */}
              <section
                aria-labelledby="c-auto"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "24px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "22px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div>
                    <h2
                      id="c-auto"
                      style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}
                    >
                      {"Auto-post new clips"}
                    </h2>
                    <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
                      {"When a split finishes, clips go out on their own with the virality titles we generate."}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!autoPostRules?.enabled}
                    onClick={this.handleToggleAutoPost}
                    aria-label="Auto-post new clips"
                    style={{
                      width: "52px",
                      height: "30px",
                      borderRadius: "15px",
                      border: "0",
                      background: autoPostRules?.enabled ? "#047857" : "#CBD2DC",
                      position: "relative",
                      cursor: "pointer",
                      transition: "background 0.2s ease",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: "4px",
                        left: autoPostRules?.enabled ? "26px" : "4px",
                        width: "22px",
                        height: "22px",
                        borderRadius: "11px",
                        background: "#FFFFFF",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                        transition: "left 0.2s ease",
                      }}
                    ></span>
                  </button>
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="a-where" style={{ fontSize: "13px", fontWeight: "800", color: "#374151" }}>
                      {"Post to"}
                    </label>
                    <SearchableSelect
                      id="a-where"
                      defaultValue="All connected platforms"
                      options={[
                        { value: "All connected platforms", label: "All connected platforms" },
                        { value: "TikTok, Instagram, YouTube", label: "TikTok, Instagram, YouTube" },
                        { value: "Instagram Reels & YouTube Shorts", label: "Instagram Reels & YouTube Shorts" },
                        { value: "TikTok & Instagram Reels", label: "TikTok & Instagram Reels" },
                        { value: "YouTube Shorts only", label: "YouTube Shorts only" },
                        { value: "Instagram Reels only", label: "Instagram Reels only" },
                      ]}
                      onChange={(val) => this.handleUpdateAutoPost("accounts", val === "All connected platforms" ? ["tiktok", "instagram", "youtube"] : [val])}
                      style={{ minHeight: "46px" }}
                    />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="a-pace" style={{ fontSize: "13px", fontWeight: "800", color: "#374151" }}>
                      {"Pace"}
                    </label>
                    <SearchableSelect
                      id="a-pace"
                      defaultValue="One clip a day"
                      options={[
                        { value: "one_a_day", label: "One clip a day" },
                        { value: "two_a_day", label: "Two clips a day" },
                        { value: "all_at_once", label: "All at once" },
                      ]}
                      onChange={(val) => this.handleUpdateAutoPost("pace", val)}
                      style={{ minHeight: "46px" }}
                    />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="a-time" style={{ fontSize: "13px", fontWeight: "800", color: "#374151" }}>
                      {"Time"}
                    </label>
                    <SearchableSelect
                      id="a-time"
                      defaultValue="18:00"
                      options={[
                        { value: "18:00", label: "6:00 PM (your time)" },
                        { value: "09:00", label: "9:00 AM" },
                        { value: "12:00", label: "12:00 PM" },
                      ]}
                      onChange={(val) => this.handleUpdateAutoPost("time_local", val)}
                      style={{ minHeight: "46px" }}
                    />
                  </div>
                </div>

                <label
                  style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", minHeight: "32px", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={!!autoPostRules?.require_approval}
                    onChange={(e) => this.handleUpdateAutoPost("require_approval", e.target.checked)}
                  />
                  {"Ask me to approve each batch before it posts"}
                </label>

                <label
                  style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", minHeight: "32px", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={!!autoPostRules?.only_selected}
                    onChange={(e) => this.handleUpdateAutoPost("only_selected", e.target.checked)}
                  />
                  {"Only post clips I have selected in the Clip Editor"}
                </label>
              </section>
            </div>
          </main>
        </div>

        {/* Modern Confirmation Modal for Disconnecting Account */}
        <ConfirmModal
          isOpen={!!this.state.confirmDisconnectPlatform}
          title={
            this.state.confirmDisconnectPlatform
              ? `Disconnect ${this.state.confirmDisconnectPlatform.name || this.state.confirmDisconnectPlatform.id}?`
              : "Disconnect Account?"
          }
          message="Are you sure you want to disconnect this platform? Automatic posting, clip publishing, and live broadcasting to this destination will be paused until re-authenticated."
          confirmLabel="Disconnect"
          cancelLabel="Keep Connected"
          tone="danger"
          icon="alert"
          loading={!!this.state.disconnectingPlatform}
          onConfirm={this.handleConfirmDisconnect}
          onCancel={() =>
            !this.state.disconnectingPlatform && this.setState({ confirmDisconnectPlatform: null })
          }
        >
          {this.state.confirmDisconnectPlatform && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 14px",
                borderRadius: "12px",
                background: "#F9FAFB",
                border: "1px solid #E5E7EB",
              }}
            >
              <SocialIcon platform={this.state.confirmDisconnectPlatform.id} size={22} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontWeight: "700", fontSize: "14px", color: "#111827" }}>
                  {this.state.confirmDisconnectPlatform.name}
                </p>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6B7280" }}>
                  {this.state.confirmDisconnectPlatform.handle || "Connected Account"}
                </p>
              </div>
            </div>
          )}
        </ConfirmModal>
      </>
    );
  }
}
