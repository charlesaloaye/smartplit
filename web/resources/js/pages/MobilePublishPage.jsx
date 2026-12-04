import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { api } from "../lib/api.js";

/* SmartSplit mobile - Publish */
export default class MobilePublishPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      clipId: null,
      accounts: [],
      selectedAccountIds: [],
      mode: "now", // 'now' | 'daily'
      publishing: false,
      downloading: false,
      statusMsg: null,
      statusType: "info",
    };
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    let clipId = params.get("clip_id");
    if (!clipId) {
      try {
        const jobsRes = await api.splits.listJobs();
        const jobs = (jobsRes && jobsRes.jobs) || (Array.isArray(jobsRes) ? jobsRes : []);
        const completed = jobs.find((j) => j.status === "completed" || j.status === "done");
        if (completed) {
          const clipsRes = await api.splits.getClips(completed.id);
          const clips = (clipsRes && clipsRes.clips) || (Array.isArray(clipsRes) ? clipsRes : []);
          if (clips.length > 0) {
            clipId = clips[0].id;
          }
        }
      } catch (e) {}
    }
    this.setState({ clipId });

    try {
      const data = await api.publish.accounts();
      const accounts = (data && data.accounts) || [];
      const offlineOption = { id: "offline", name: "Save to Device", color: "#047857", connected: true, isOffline: true, initial: "↓" };
      const allAccounts = [offlineOption, ...accounts];
      const selected = accounts.filter((a) => a.connected).map((a) => a.id);
      if (selected.length === 0) {
        selected.push("offline");
      }
      this.setState({
        accounts: allAccounts,
        selectedAccountIds: selected,
      });
    } catch (e) {
      this.setState({
        accounts: [{ id: "offline", name: "Save to Device", color: "#047857", connected: true, isOffline: true, initial: "↓" }],
        selectedAccountIds: ["offline"],
      });
    }
  }

  toggleAccount = (id) => {
    const { selectedAccountIds } = this.state;
    if (selectedAccountIds.includes(id)) {
      this.setState({ selectedAccountIds: selectedAccountIds.filter((aid) => aid !== id) });
    } else {
      this.setState({ selectedAccountIds: [...selectedAccountIds, id] });
    }
  };

  handleDownloadOffline = async () => {
    const { clipId } = this.state;
    if (!clipId) return;
    this.setState({ downloading: true, statusMsg: "Preparing clip download for offline use...", statusType: "info" });
    try {
      let url = null;
      let filename = `clip_${clipId}.mp4`;
      try {
        const res = await api.splits.downloadClip(clipId);
        if (res?.download_url) url = res.download_url;
        if (res?.filename) filename = res.filename;
      } catch (e) {}

      if (!url) {
        const clipRes = await api.splits.getClip(clipId);
        url = clipRes?.clip?.video_url;
      }

      if (url) {
        const downloadUrl = url.includes("?") ? `${url}&download=1` : `${url}?download=1`;
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.setAttribute("download", filename);
        a.setAttribute("target", "_blank");
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          if (document.body.contains(a)) document.body.removeChild(a);
        }, 1000);

        this.setState({
          downloading: false,
          statusMsg: "Clip download started! Saved offline to your device.",
          statusType: "success",
        });
      } else {
        throw new Error("Video file URL not found.");
      }
    } catch (err) {
      this.setState({
        downloading: false,
        statusMsg: err.message || "Failed to download clip.",
        statusType: "error",
      });
    }
  };

  handlePublish = async () => {
    const { clipId, selectedAccountIds, mode } = this.state;
    if (selectedAccountIds.length === 0) {
      this.setState({ statusMsg: "Please select at least one destination to post to.", statusType: "error" });
      return;
    }

    const socialAccountIds = selectedAccountIds.filter((id) => id !== "offline");
    const saveOfflineSelected = selectedAccountIds.includes("offline");

    if (saveOfflineSelected) {
      await this.handleDownloadOffline();
    }

    if (socialAccountIds.length === 0) {
      this.setState({
        statusMsg: "Clip downloaded to your device for offline use!",
        statusType: "success",
      });
      return;
    }

    this.setState({ publishing: true, statusMsg: "Broadcasting clip to selected platforms...", statusType: "info" });
    try {
      await api.publish.publish({
        clip_ids: [clipId],
        account_ids: socialAccountIds,
        mode,
        publish_at: mode === "daily" ? new Date(Date.now() + 86400000).toISOString() : null,
      });
      this.setState({
        publishing: false,
        statusMsg: saveOfflineSelected
          ? "Clip saved offline and post scheduled! Redirecting to Jobs..."
          : "Post successfully scheduled! Redirecting to Jobs...",
        statusType: "success",
      });
      setTimeout(() => {
        window.location.href = "/app/jobs";
      }, 900);
    } catch (err) {
      this.setState({
        publishing: false,
        statusMsg: err.message || "Failed to publish clip. Please check account permissions.",
        statusType: "error",
      });
    }
  };

  render() {
    const { accounts, selectedAccountIds, mode, publishing, statusMsg, statusType } = this.state;

    return (
      <>
        <div
          style={{
            width: "100%",
            height: "var(--screen-h, 100dvh)",
            boxSizing: "border-box",
            background: "#EEF3F0",
            color: "#111827",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.45",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <header style={{ display: "flex", alignItems: "center", gap: "6px", padding: "12px 12px 6px" }}>
            <SmartLink
              href="/app/clips"
              aria-label="Back to clips"
              style={{
                width: "40px",
                height: "40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#111827",
                borderRadius: "10px",
                background: "#FFFFFF",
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
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 5l-7 7 7 7"></path>
              </svg>
            </SmartLink>{" "}
            <h1 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
              {"Publish clip"}
            </h1>
          </header>{" "}

          <main
            style={{
              flex: "1",
              minHeight: "0",
              overflowY: "auto",
              padding: "8px 16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {statusMsg && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  background: statusType === "error" ? "#FEF2F2" : "#ECFDF5",
                  border: statusType === "error" ? "1px solid #FCA5A5" : "1px solid #A7F3D0",
                  color: statusType === "error" ? "#991B1B" : "#065F46",
                }}
              >
                {statusMsg}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p style={{ margin: "0", fontSize: "13px", fontWeight: "800", color: "#4B5563" }}>
                {"Post to connected accounts"}
              </p>
              <SmartLink href="/app/connections" style={{ fontSize: "12px", color: "#047857", fontWeight: "700" }}>
                {"Manage"}
              </SmartLink>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {accounts.length === 0 ? (
                <EmptyState
                  compact
                  type="connections"
                  title="No connected accounts yet"
                  description="Connect your TikTok, Instagram, or YouTube to publish clips directly."
                  actionLabel="Connect accounts"
                  actionHref="/app/connections"
                />
              ) : (
                accounts.map((acc) => {
                const isSelected = selectedAccountIds.includes(acc.id);
                return (
                  <div
                    key={acc.id}
                    onClick={() => this.toggleAccount(acc.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      minHeight: "54px",
                      padding: "8px 12px",
                      boxSizing: "border-box",
                      borderRadius: "14px",
                      background: isSelected ? "#E7F6EE" : "#FFFFFF",
                      border: isSelected ? "2px solid #047857" : "1px solid #E3E6EC",
                      cursor: "pointer",
                    }}
                  >
                    <SocialIcon platform={acc.platform || "tiktok"} size={30} />
                    <span style={{ flex: "1", fontWeight: "800", fontSize: "14px" }}>
                      {acc.name}
                      <span style={{ display: "block", fontSize: "12px", fontWeight: "500", color: "#4B5563" }}>
                        {acc.handle || acc.account_name || "Connected"}
                      </span>
                    </span>
                    <span
                      style={{
                        width: "38px",
                        height: "22px",
                        borderRadius: "11px",
                        background: isSelected ? "#047857" : "#CBD2DC",
                        position: "relative",
                        transition: "background 0.2s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "2px",
                          left: isSelected ? "18px" : "2px",
                          width: "18px",
                          height: "18px",
                          borderRadius: "9px",
                          background: "#FFFFFF",
                          transition: "left 0.2s ease",
                        }}
                      ></span>
                    </span>
                  </div>
                );
              }))}
            </div>{" "}

            <p style={{ margin: "4px 0 0", fontSize: "13px", fontWeight: "800", color: "#4B5563" }}>
              {"Publishing schedule"}
            </p>{" "}

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label
                onClick={() => this.setState({ mode: "now" })}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: mode === "now" ? "#E7F6EE" : "#FFFFFF",
                  border: mode === "now" ? "2px solid #047857" : "1px solid #E3E6EC",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="schedule_mode"
                  checked={mode === "now"}
                  onChange={() => this.setState({ mode: "now" })}
                />
                <span style={{ flex: "1" }}>
                  <span style={{ display: "block", fontWeight: "800", fontSize: "13px" }}>{"Post immediately"}</span>
                  <span style={{ display: "block", fontSize: "11px", color: "#4B5563" }}>{"Publish as soon as ready"}</span>
                </span>
              </label>

              <label
                onClick={() => this.setState({ mode: "daily" })}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: mode === "daily" ? "#E7F6EE" : "#FFFFFF",
                  border: mode === "daily" ? "2px solid #047857" : "1px solid #E3E6EC",
                  cursor: "pointer",
                }}
              >
                <input
                  type="radio"
                  name="schedule_mode"
                  checked={mode === "daily"}
                  onChange={() => this.setState({ mode: "daily" })}
                />
                <span style={{ flex: "1" }}>
                  <span style={{ display: "block", fontWeight: "800", fontSize: "13px" }}>
                    {"One clip a day at optimal time"}
                  </span>
                  <span style={{ display: "block", fontSize: "11px", color: "#4B5563" }}>
                    {"Drip-feed posts daily to maximize engagement"}
                  </span>
                </span>
              </label>
            </div>
          </main>{" "}

          <div
            style={{
              flex: "0 0 auto",
              padding: "12px 16px 20px",
              background: "#FFFFFF",
              borderTop: "1px solid #ECEEF2",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <button
              type="button"
              onClick={this.handlePublish}
              disabled={publishing || downloading || selectedAccountIds.length === 0}
              style={{
                width: "100%",
                minHeight: "50px",
                boxSizing: "border-box",
                borderRadius: "12px",
                border: "0",
                background: publishing ? "#065F46" : selectedAccountIds.length === 0 ? "#9CA3AF" : "#047857",
                color: "#FFFFFF",
                boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                fontWeight: "800",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: publishing ? "wait" : "pointer",
              }}
            >
              {publishing
                ? "Submitting..."
                : selectedAccountIds.length === 1 && selectedAccountIds[0] === "offline"
                ? "Save clip offline (.mp4)"
                : selectedAccountIds.includes("offline")
                ? mode === "now"
                  ? `Publish & Save offline (${selectedAccountIds.length - 1} platforms)`
                  : `Schedule & Save offline (${selectedAccountIds.length - 1} platforms)`
                : mode === "now"
                ? `Publish to ${selectedAccountIds.length} platform(s)`
                : `Schedule to ${selectedAccountIds.length} platform(s)`}
            </button>

            <button
              type="button"
              onClick={this.handleDownloadOffline}
              disabled={downloading}
              style={{
                width: "100%",
                minHeight: "44px",
                boxSizing: "border-box",
                borderRadius: "12px",
                border: "1.5px solid #047857",
                background: "#FFFFFF",
                color: "#047857",
                fontWeight: "700",
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: downloading ? "wait" : "pointer",
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {downloading ? "Downloading clip..." : "Download clip offline"}
            </button>
          </div>
        </div>
      </>
    );
  }
}
