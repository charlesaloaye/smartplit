import AppSidebar from "../components/AppSidebar.jsx";
import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { Skeleton, SkeletonCard, SkeletonList, SkeletonRow, SkeletonText } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api } from "../lib/api.js";
import { auth } from "../lib/auth.js";

/* SmartSplit - Publish */
export default class PublishPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      clipId: null,
      splitId: null,
      clips: [],
      platforms: [],
      selectedPlatforms: {},
      when: "now", // 'now' | 'spread' | 'later'
      customDate: "2026-10-24",
      customTime: "18:00",
      loading: true,
      publishing: false,
      downloadingAll: false,
      downloadingClipId: null,
      statusMessage: null,
      user: auth.getUser(),
    };

    this.togglePlatform = this.togglePlatform.bind(this);
    this.handlePublish = this.handlePublish.bind(this);
    this.handleDownloadAllOffline = this.handleDownloadAllOffline.bind(this);
    this.downloadSingleClip = this.downloadSingleClip.bind(this);
    this.triggerFileDownload = this.triggerFileDownload.bind(this);
    this.handleUpdateClipTitle = this.handleUpdateClipTitle.bind(this);
    this.handleAiRegenerate = this.handleAiRegenerate.bind(this);
  }

  componentDidMount() {
    this.setState({ user: auth.getUser() });
    const params = new URLSearchParams(window.location.search);
    const clipId = params.get("clip_id");
    const splitId = params.get("split_id");
    this.loadData(clipId, splitId);
  }

  getOfflinePlatform() {
    return {
      id: "offline",
      key: "offline",
      name: "Save to Device",
      account: "Download MP4s Offline",
      connected: true,
      isOffline: true,
      color: "#047857",
    };
  }

  async loadData(clipId, splitId) {
    this.setState({ loading: true, clipId, splitId });
    try {
      const promises = [api.publish.accounts()];
      if (splitId) {
        promises.push(api.splits.getClips(splitId));
      } else if (clipId) {
        promises.push(api.splits.getClip(clipId));
      } else {
        promises.push(api.splits.getAllClips());
      }

      const [accountsRes, clipsRes] = await Promise.allSettled(promises);

      let platforms = [];
      if (accountsRes.status === "fulfilled" && accountsRes.value?.platforms) {
        platforms = accountsRes.value.platforms;
      } else {
        platforms = this.getFallbackPlatforms();
      }

      // Always prepend "Save to Device" offline download platform
      if (!platforms.some((p) => (p.id || p.key) === "offline")) {
        platforms = [this.getOfflinePlatform(), ...platforms];
      }

      // Pre-select all connected social platforms by default, or "Save to Device" if none connected
      const selectedPlatforms = {};
      let anySocialConnected = false;
      platforms.forEach((p) => {
        if (p.connected && !p.isOffline) {
          selectedPlatforms[p.id || p.key] = true;
          anySocialConnected = true;
        }
      });

      // Default to "Save to Device" if user has no connected social accounts yet
      if (!anySocialConnected) {
        selectedPlatforms["offline"] = true;
      }

      let clips = [];
      if (clipsRes.status === "fulfilled") {
        if (clipsRes.value?.clip) {
          clips = [clipsRes.value.clip];
        } else if (Array.isArray(clipsRes.value?.clips)) {
          clips = clipsRes.value.clips;
        }
      }

      // If we don't have clips yet, try finding from user's latest completed jobs
      if (clips.length === 0 && !clipId) {
        try {
          const jobsRes = await api.splits.listJobs();
          const jobs = (jobsRes && jobsRes.jobs) || (Array.isArray(jobsRes) ? jobsRes : []);
          const completed = jobs.find((j) => (j.status === "completed" || j.status === "done") && j.split_id);
          if (completed && completed.split_id) {
            const splitClipsRes = await api.splits.getClips(completed.split_id);
            const fetchedClips = (splitClipsRes && splitClipsRes.clips) || (Array.isArray(splitClipsRes) ? splitClipsRes : []);
            if (fetchedClips.length > 0) {
              clips = fetchedClips;
            }
          }
        } catch (e) {
          console.warn("Could not load latest split clips for publish:", e);
        }
      }

      // If specific clipId requested, filter to that clip if multiple were returned
      if (clipId && clips.length > 0) {
        const found = clips.filter((c) => String(c.id) === String(clipId));
        if (found.length > 0) {
          clips = found;
        }
      } else if (!clipId && clips.length > 3) {
        // Default to first 3 clips
        clips = clips.slice(0, 3);
      }

      this.setState({
        platforms,
        selectedPlatforms,
        clips,
        loading: false,
      });
    } catch (err) {
      console.warn("Error loading publish data:", err);
      this.setState({
        platforms: this.getFallbackPlatforms(),
        selectedPlatforms: { offline: true },
        clips: [],
        loading: false,
      });
    }
  }

  getFallbackPlatforms() {
    return [
      this.getOfflinePlatform(),
      { id: "tiktok", key: "tiktok", name: "TikTok", account: null, connected: false, color: "#111827" },
      { id: "instagram", key: "instagram", name: "Instagram Reels", account: null, connected: false, color: "#C13584" },
      { id: "youtube", key: "youtube", name: "YouTube Shorts", account: null, connected: false, color: "#CC0000" },
      { id: "facebook", key: "facebook", name: "Facebook Reels", account: null, connected: false, color: "#1877F2" },
      { id: "x", key: "x", name: "X (Twitter)", account: null, connected: false, color: "#111827" },
      { id: "snapchat", key: "snapchat", name: "Snapchat", account: null, connected: false, color: "#E8B400" },
      { id: "pinterest", key: "pinterest", name: "Pinterest", account: null, connected: false, color: "#E60023" },
      { id: "linkedin", key: "linkedin", name: "LinkedIn", account: null, connected: false, color: "#0A66C2" },
      { id: "threads", key: "threads", name: "Threads", account: null, connected: false, color: "#111827" },
      { id: "reddit", key: "reddit", name: "Reddit", account: null, connected: false, color: "#FF4500" },
    ];
  }

  getFallbackClips() {
    return [];
  }

  togglePlatform(platformId) {
    this.setState((prev) => ({
      selectedPlatforms: {
        ...prev.selectedPlatforms,
        [platformId]: !prev.selectedPlatforms[platformId],
      },
    }));
  }

  handleUpdateClipTitle(index, newTitle) {
    const clips = [...this.state.clips];
    if (clips[index]) {
      clips[index].title = newTitle;
      this.setState({ clips });
    }
  }

  async handleAiRegenerate(index) {
    const clip = this.state.clips[index];
    if (!clip) return;
    try {
      const res = await api.splits.generateClipAiTitles(clip.id);
      if (res.ai?.title) {
        this.handleUpdateClipTitle(index, res.ai.title);
      }
    } catch {
      // local alternative
      const alts = [
        "Watch this before giving up on your calling",
        "The shift that unlocks your next season",
        "Why waiting might be costing you everything",
      ];
      this.handleUpdateClipTitle(index, alts[index % alts.length]);
    }
  }

  triggerFileDownload(url, filename) {
    try {
      const downloadUrl = url.includes("?") ? `${url}&download=1` : `${url}?download=1`;
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.setAttribute("download", filename || "clip.mp4");
      a.setAttribute("target", "_blank");
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (document.body.contains(a)) {
          document.body.removeChild(a);
        }
      }, 1000);
    } catch {
      window.open(url, "_blank");
    }
  }

  async downloadSingleClip(clip, index) {
    this.setState({ downloadingClipId: clip.id || index });
    try {
      let url = clip.video_url;
      let filename = `${(clip.title || `clip_${index + 1}`).replace(/[^a-zA-Z0-9_-]/g, "_")}.mp4`;

      if (clip.id) {
        try {
          const res = await api.splits.downloadClip(clip.id);
          if (res?.download_url) url = res.download_url;
          if (res?.filename) filename = res.filename;
        } catch (e) {
          console.warn("downloadClip endpoint failed, falling back to clip.video_url", e);
        }
      }

      if (!url) {
        throw new Error("Video file URL not available yet for this clip.");
      }

      this.triggerFileDownload(url, filename);
      this.setState({
        statusMessage: {
          type: "success",
          text: `Downloading "${clip.title || `Clip ${index + 1}`}" for offline use...`,
        },
      });
    } catch (err) {
      this.setState({
        statusMessage: {
          type: "error",
          text: err.message || "Failed to download clip.",
        },
      });
    } finally {
      this.setState({ downloadingClipId: null });
    }
  }

  async handleDownloadAllOffline() {
    const { clips } = this.state;
    if (clips.length === 0) {
      this.setState({
        statusMessage: { type: "error", text: "No clips available to save offline." },
      });
      return;
    }

    this.setState({
      downloadingAll: true,
      statusMessage: {
        type: "info",
        text: `Starting download of ${clips.length} clip(s) for offline use...`,
      },
    });

    let downloadedCount = 0;
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      try {
        let url = clip.video_url;
        let filename = `${(clip.title || `clip_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, "_")}.mp4`;
        if (clip.id) {
          try {
            const res = await api.splits.downloadClip(clip.id);
            if (res?.download_url) url = res.download_url;
            if (res?.filename) filename = res.filename;
          } catch (e) {}
        }
        if (url) {
          this.triggerFileDownload(url, filename);
          downloadedCount++;
          if (i < clips.length - 1) {
            await new Promise((r) => setTimeout(r, 600));
          }
        }
      } catch (e) {
        console.warn("Error downloading clip", clip.id, e);
      }
    }

    this.setState({
      downloadingAll: false,
      statusMessage: {
        type: "success",
        text: `Successfully initiated download for ${downloadedCount} clip(s) to your device for offline use!`,
      },
    });
  }

  async handlePublish() {
    const { clips, selectedPlatforms, when, customDate, customTime } = this.state;
    const activePlatformKeys = Object.keys(selectedPlatforms).filter((k) => selectedPlatforms[k]);
    const socialPlatformKeys = activePlatformKeys.filter((k) => k !== "offline");
    const saveOfflineSelected = !!selectedPlatforms["offline"];

    if (activePlatformKeys.length === 0) {
      this.setState({
        statusMessage: { type: "error", text: "Please select at least one destination (social platform or Save to Device)." },
      });
      return;
    }

    if (clips.length === 0) {
      this.setState({ statusMessage: { type: "error", text: "No clips available to publish." } });
      return;
    }

    this.setState({ publishing: true, statusMessage: null });

    try {
      // 1. If Save to Device is selected, download all clips offline
      if (saveOfflineSelected) {
        await this.handleDownloadAllOffline();
      }

      // 2. If social accounts are selected, dispatch batch to backend
      if (socialPlatformKeys.length > 0) {
        let customScheduledAt = null;
        if (when === "later" && customDate && customTime) {
          customScheduledAt = `${customDate} ${customTime}:00`;
        }

        const res = await api.publish.publish({
          clip_ids: clips.map((c) => c.id),
          platforms: socialPlatformKeys,
          when: when,
          custom_scheduled_at: customScheduledAt,
        });

        const postCount = res.post_count || clips.length * socialPlatformKeys.length;
        const msg = saveOfflineSelected
          ? `Dispatched ${postCount} posts and downloaded ${clips.length} clip(s) offline!`
          : res.message || `Successfully dispatched ${postCount} posts!`;

        this.setState({
          publishing: false,
          statusMessage: {
            type: "success",
            text: msg,
          },
        });

        // Redirect to jobs queue after brief delay
        setTimeout(() => {
          window.location.href = "/app/jobs";
        }, 1500);
      } else {
        // Only offline download was chosen
        this.setState({
          publishing: false,
          statusMessage: {
            type: "success",
            text: `Successfully saved all ${clips.length} clip(s) offline to your device!`,
          },
        });
      }
    } catch (err) {
      this.setState({
        publishing: false,
        statusMessage: {
          type: "error",
          text: err.message || "Failed to publish clips. Please check platform permissions.",
        },
      });
    }
  }

  render() {
    const { clips, platforms, selectedPlatforms, when, publishing, downloadingAll, downloadingClipId, statusMessage, user, customDate, customTime, loading } = this.state;
    const activePlatformCount = Object.keys(selectedPlatforms).filter((k) => selectedPlatforms[k]).length;
    const socialPlatformCount = Object.keys(selectedPlatforms).filter((k) => selectedPlatforms[k] && k !== "offline").length;
    const isOfflineSelected = !!selectedPlatforms["offline"];
    const totalPosts = clips.length * socialPlatformCount;

    let summaryText = "";
    let summarySub = "";
    if (socialPlatformCount > 0) {
      if (when === "now") {
        summaryText = `${totalPosts} posts going out now`;
        summarySub = `${clips.length} clip(s) across ${socialPlatformCount} platform(s)${isOfflineSelected ? " + saved offline" : ""}`;
      } else if (when === "spread") {
        summaryText = `${clips.length} days of daily posts`;
        summarySub = `1 clip/day across ${socialPlatformCount} platform(s)${isOfflineSelected ? " + saved offline" : ""}`;
      } else {
        summaryText = `${totalPosts} posts scheduled`;
        summarySub = `Scheduled for ${customDate} at ${customTime}${isOfflineSelected ? " + saved offline" : ""}`;
      }
    } else if (isOfflineSelected) {
      summaryText = `Save ${clips.length} clip(s) offline`;
      summarySub = `Direct HD MP4 download to your device`;
    } else {
      summaryText = "Select destination";
      summarySub = "Choose social networks or save offline";
    }

    let publishBtnLabel = "";
    if (socialPlatformCount > 0 && isOfflineSelected) {
      publishBtnLabel = when === "now" ? `Publish ${totalPosts} post(s) & Save offline` : `Schedule ${totalPosts} post(s) & Save offline`;
    } else if (socialPlatformCount > 0) {
      publishBtnLabel = when === "now" ? `Publish ${totalPosts} post(s) now` : `Schedule ${totalPosts} post(s)`;
    } else if (isOfflineSelected) {
      publishBtnLabel = `Save ${clips.length} clip(s) offline (.mp4)`;
    } else {
      publishBtnLabel = "Select destination to publish";
    }

    const whenOptions = [
      { id: "now", title: "Post now", sub: `All ${clips.length} clip(s) go out right away` },
      { id: "spread", title: "One clip a day", sub: "Keeps your social feed active steadily" },
      { id: "later", title: "Pick a date and time", sub: `Schedule all ${clips.length} clip(s) for a specific time` },
    ];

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
          {/* Sidebar */}
          <AppSidebar current="publish" />

          {/* Main Content */}
          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "40px 40px 64px" }}
          >
            <div
              style={{ maxWidth: "1160px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}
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
                <nav aria-label="Breadcrumb" style={{ fontSize: "13px", color: "#6B7280" }}>
                  <SmartLink href="/app/clips" style={{ color: "#4B5563" }}>
                    {"Clip Editor"}
                  </SmartLink>
                  {" / Publish"}
                </nav>
                <h1 style={{ margin: "0", fontWeight: "800", fontSize: "34px", letterSpacing: "-0.03em" }}>
                  {`Publish ${clips.length} clip(s)`}
                </h1>
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Post now or schedule to every account you have connected with virality-tuned titles."}
                </p>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
                {/* Left Column: Platforms & Titles */}
                <div
                  style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}
                >
                  {/* Where to Post Section */}
                  <section
                    aria-labelledby="p-where"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "24px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "22px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h2
                        id="p-where"
                        style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}
                      >
                        {"Where to post"}
                      </h2>
                      <SmartLink href="/app/connections" style={{ fontSize: "13px", fontWeight: "700", color: "#047857" }}>
                        {"Manage connections"}
                      </SmartLink>
                    </div>

                    {loading ? (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {Array.from({ length: 6 }).map((_, i) => (
                          <div
                            key={i}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "12px",
                              minHeight: "64px",
                              padding: "10px 12px",
                              borderRadius: "14px",
                              background: "#F8FAFC",
                              border: "1px solid #EEF0F2",
                            }}
                          >
                            <Skeleton width="36px" height="36px" borderRadius="10px" />
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                              <Skeleton width="60%" height="14px" />
                              <Skeleton width="40%" height="11px" />
                            </div>
                            <Skeleton width="36px" height="22px" borderRadius="11px" />
                          </div>
                        ))}
                      </div>
                    ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        margin: "0",
                        padding: "0",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "10px",
                      }}
                    >
                      {platforms.map((p) => {
                        const pid = p.id || p.key;
                        const isConnected = !!p.connected;
                        const isSelected = !!selectedPlatforms[pid];

                        if (!isConnected) {
                          return (
                            <li key={pid}>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "12px",
                                  minHeight: "64px",
                                  boxSizing: "border-box",
                                  padding: "10px 12px",
                                  borderRadius: "14px",
                                  border: "1px dashed #CBD2DC",
                                  background: "#FAFBFA",
                                }}
                              >
                                <SocialIcon platform={pid} size={36} style={{ opacity: 0.6 }} />
                                <span style={{ flex: "1", minWidth: "0" }}>
                                  <span style={{ display: "block", fontWeight: "800", fontSize: "14px" }}>
                                    {p.name}
                                  </span>
                                  <span style={{ display: "block", fontSize: "12px", color: "#6B7280" }}>
                                    {"Not connected"}
                                  </span>
                                </span>
                                <SmartLink
                                  href="/app/connections"
                                  style={{
                                    minHeight: "36px",
                                    boxSizing: "border-box",
                                    padding: "0 12px",
                                    borderRadius: "10px",
                                    border: "1px solid #CBD2DC",
                                    color: "#111827",
                                    textDecoration: "none",
                                    fontSize: "13px",
                                    fontWeight: "700",
                                    display: "flex",
                                    alignItems: "center",
                                  }}
                                >
                                  {"Connect"}
                                </SmartLink>
                              </div>
                            </li>
                          );
                        }

                        return (
                          <li key={pid}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isSelected}
                              onClick={() => this.togglePlatform(pid)}
                              style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                minHeight: "64px",
                                boxSizing: "border-box",
                                padding: "10px 12px",
                                borderRadius: "14px",
                                cursor: "pointer",
                                background: isSelected ? "#E7F6EE" : "#FFFFFF",
                                border: isSelected ? "2px solid #047857" : "2px solid #E3E6EC",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <SocialIcon platform={pid} size={36} />
                              <span style={{ flex: "1", minWidth: "0", textAlign: "left" }}>
                                <span
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    fontWeight: "800",
                                    fontSize: "14px",
                                    color: "#111827",
                                  }}
                                >
                                  {p.name}
                                  {p.isOffline && (
                                    <span
                                      style={{
                                        fontSize: "10px",
                                        fontWeight: "800",
                                        padding: "1px 6px",
                                        borderRadius: "4px",
                                        background: isSelected ? "#047857" : "#E2E8F0",
                                        color: isSelected ? "#FFFFFF" : "#475569",
                                        textTransform: "uppercase",
                                        letterSpacing: "0.04em",
                                      }}
                                    >
                                      {"Ready"}
                                    </span>
                                  )}
                                </span>
                                <span
                                  style={{
                                    display: "block",
                                    fontSize: "12px",
                                    color: isSelected ? "#065F46" : "#4B5563",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {p.account || "Connected"}
                                </span>
                              </span>
                              <span
                                style={{
                                  flex: "0 0 auto",
                                  width: "40px",
                                  height: "24px",
                                  borderRadius: "12px",
                                  position: "relative",
                                  background: isSelected ? "#047857" : "#CBD2DC",
                                  transition: "background 0.2s ease",
                                }}
                              >
                                <span
                                  style={{
                                    position: "absolute",
                                    top: "3px",
                                    left: isSelected ? "19px" : "3px",
                                    width: "18px",
                                    height: "18px",
                                    borderRadius: "9px",
                                    background: "#FFFFFF",
                                    boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                                    transition: "left 0.2s ease",
                                  }}
                                ></span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    )}
                  </section>

                  {/* Titles & Captions Section */}
                  <section
                    aria-labelledby="p-titles"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "24px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "22px",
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
                      }}
                    >
                      <h2
                        id="p-titles"
                        style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}
                      >
                        {"Titles and captions"}
                      </h2>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "12px",
                          fontWeight: "700",
                          padding: "4px 10px",
                          borderRadius: "999px",
                          background: "#E7F6EE",
                          color: "#065F46",
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M12 3v4M12 17v4M3 12h4M17 12h4"></path>
                        </svg>
                        {"Virality titles written from audio content"}
                      </span>
                    </div>

                    {loading ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div
                            key={i}
                            style={{
                              display: "flex",
                              gap: "14px",
                              padding: "14px",
                              borderRadius: "16px",
                              background: "#F8FAFC",
                              border: "1px solid #EEF0F2",
                            }}
                          >
                            <Skeleton width="48px" height="86px" borderRadius="8px" />
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                              <Skeleton width="45%" height="14px" />
                              <Skeleton width="90%" height="40px" borderRadius="10px" />
                              <Skeleton width="60%" height="12px" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : clips.length === 0 ? (
                      <EmptyState
                        icon={
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="16" rx="2" />
                            <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
                          </svg>
                        }
                        title="No clips ready to publish"
                        description="Split a video or generate clips first in SmartSplit or Clip Editor before publishing."
                        actionLabel="Go to Split Studio"
                        actionHref="/app/smartsplit"
                      />
                    ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        margin: "0",
                        padding: "0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      {clips.map((c, index) => (
                        <li
                          key={c.id || index}
                          style={{
                            display: "flex",
                            gap: "14px",
                            padding: "14px",
                            borderRadius: "16px",
                            background: "#FAFBFA",
                            border: "1px solid #EEF0F2",
                          }}
                        >
                          <div
                            style={{
                              flex: "0 0 52px",
                              height: "86px",
                              borderRadius: "8px",
                              background: "repeating-linear-gradient(135deg, #182B22 0 8px, #13241C 8px 16px)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#34D399",
                              fontWeight: "700",
                              fontSize: "12px",
                              overflow: "hidden",
                              position: "relative",
                            }}
                          >
                            {c.thumbnail_url ? (
                              <>
                                <img
                                  src={c.thumbnail_url}
                                  alt={c.title || `Clip ${String(index + 1).padStart(2, "0")}`}
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    display: "block",
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                    if (e.currentTarget.nextElementSibling) {
                                      e.currentTarget.nextElementSibling.style.display = "flex";
                                    }
                                  }}
                                />
                                <span
                                  style={{
                                    display: "none",
                                    width: "100%",
                                    height: "100%",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                              </>
                            ) : (
                              String(index + 1).padStart(2, "0")
                            )}
                          </div>

                          <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              <label htmlFor={`clip-t-${index}`} style={{ fontSize: "12px", fontWeight: "800", color: "#4B5563" }}>
                                {`Clip ${String(index + 1).padStart(2, "0")}${c.duration_formatted ? ` · ${c.duration_formatted}` : ""}`}
                              </label>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <button
                                  type="button"
                                  onClick={() => this.downloadSingleClip(c, index)}
                                  disabled={downloadingClipId === (c.id || index)}
                                  title="Save this clip offline to your device as MP4"
                                  style={{
                                    border: "1px solid #CBD2DC",
                                    background: "#FFFFFF",
                                    borderRadius: "8px",
                                    padding: "3px 9px",
                                    color: "#047857",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    transition: "all 0.15s ease",
                                  }}
                                >
                                  {downloadingClipId === (c.id || index) ? (
                                    <>
                                      <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                                        <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="0.75"></path>
                                      </svg>
                                      <span>{"Saving..."}</span>
                                    </>
                                  ) : (
                                    <>
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                        <polyline points="7 10 12 15 17 10" />
                                        <line x1="12" y1="15" x2="12" y2="3" />
                                      </svg>
                                      <span>{"Save offline"}</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => this.handleAiRegenerate(index)}
                                  style={{
                                    border: "0",
                                    background: "transparent",
                                    padding: "3px 6px",
                                    color: "#047857",
                                    fontSize: "12px",
                                    fontWeight: "800",
                                    cursor: "pointer",
                                    minHeight: "24px",
                                  }}
                                >
                                  {"New title"}
                                </button>
                              </div>
                            </div>

                            <input
                              id={`clip-t-${index}`}
                              type="text"
                              value={c.title || ""}
                              onChange={(e) => this.handleUpdateClipTitle(index, e.target.value)}
                              style={{
                                minHeight: "44px",
                                boxSizing: "border-box",
                                padding: "0 12px",
                                borderRadius: "10px",
                                border: "1px solid #CBD2DC",
                                background: "#FFFFFF",
                                color: "#111827",
                                fontWeight: "700",
                              }}
                            />

                            {c.hashtags && c.hashtags.length > 0 ? (
                              <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>
                                {c.hashtags.join(" ")}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                    )}
                  </section>
                </div>

                {/* Right Column: When & Summary Card */}
                <aside
                  aria-labelledby="p-when"
                  style={{
                    flex: "1 1 320px",
                    minWidth: "0",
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
                  <h2
                    id="p-when"
                    style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}
                  >
                    {"When"}
                  </h2>

                  <fieldset
                    style={{
                      border: "0",
                      margin: "0",
                      padding: "0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <legend
                      style={{
                        position: "absolute",
                        width: "1px",
                        height: "1px",
                        overflow: "hidden",
                        clip: "rect(0 0 0 0)",
                      }}
                    >
                      {"Posting time"}
                    </legend>
                    {whenOptions.map((w) => {
                      const isSelected = when === w.id;
                      return (
                        <label
                          key={w.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "12px",
                            borderRadius: "14px",
                            cursor: "pointer",
                            background: isSelected ? "#E7F6EE" : "#FFFFFF",
                            border: isSelected ? "2px solid #047857" : "2px solid #E3E6EC",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <input
                            type="radio"
                            name="when"
                            checked={isSelected}
                            onChange={() => this.setState({ when: w.id })}
                          />
                          <span style={{ flex: "1" }}>
                            <span style={{ display: "block", fontWeight: "800", fontSize: "14px" }}>{w.title}</span>
                            <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>{w.sub}</span>
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>

                  {when === "spread" && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="p-start" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Starting Date"}
                        </label>
                        <input
                          id="p-start"
                          type="date"
                          value={customDate}
                          onChange={(e) => this.setState({ customDate: e.target.value })}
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
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="p-time" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Time each day"}
                        </label>
                        <input
                          id="p-time"
                          type="time"
                          value={customTime}
                          onChange={(e) => this.setState({ customTime: e.target.value })}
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
                    </div>
                  )}

                  {when === "later" && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="p-date" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Date"}
                        </label>
                        <input
                          id="p-date"
                          type="date"
                          value={customDate}
                          onChange={(e) => this.setState({ customDate: e.target.value })}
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
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="p-hour" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Time"}
                        </label>
                        <input
                          id="p-hour"
                          type="time"
                          value={customTime}
                          onChange={(e) => this.setState({ customTime: e.target.value })}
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
                    </div>
                  )}

                  <div
                    style={{
                      background: "#F7F8F7",
                      borderRadius: "14px",
                      padding: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Summary"}</p>
                    <p style={{ margin: "0", fontWeight: "800", fontSize: "20px", letterSpacing: "-0.02em" }}>
                      {summaryText}
                    </p>
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{summarySub}</p>
                  </div>

                  <button
                    type="button"
                    onClick={this.handlePublish}
                    disabled={publishing || downloadingAll || activePlatformCount === 0}
                    style={{
                      minHeight: "54px",
                      boxSizing: "border-box",
                      borderRadius: "12px",
                      border: "0",
                      background: activePlatformCount === 0 ? "#9CA3AF" : "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      fontWeight: "800",
                      fontSize: "16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      cursor: activePlatformCount === 0 ? "not-allowed" : "pointer",
                      transition: "background 0.2s ease",
                    }}
                  >
                    {publishing ? (
                      <>
                        <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                          <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="0.75"></path>
                        </svg>
                        {"Processing..."}
                      </>
                    ) : (
                      <>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 12l16-8-6 16-3-7z"></path>
                        </svg>
                        {publishBtnLabel}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={this.handleDownloadAllOffline}
                    disabled={downloadingAll || clips.length === 0}
                    style={{
                      width: "100%",
                      minHeight: "48px",
                      boxSizing: "border-box",
                      borderRadius: "12px",
                      border: "1.5px solid #047857",
                      background: "#FFFFFF",
                      color: "#047857",
                      fontWeight: "800",
                      fontSize: "14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      cursor: clips.length === 0 ? "not-allowed" : "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {downloadingAll ? (
                      <>
                        <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                          <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="0.75"></path>
                        </svg>
                        {"Saving clips offline..."}
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        {`Download all ${clips.length} clip(s) for offline use`}
                      </>
                    )}
                  </button>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      padding: "12px",
                      background: "#F0FDF4",
                      borderRadius: "12px",
                      border: "1px solid #BBF7D0",
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}>
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span style={{ fontWeight: "800", fontSize: "12px", color: "#166534" }}>
                        {"Offline Ready"}
                      </span>
                      <span style={{ fontSize: "11px", color: "#15803D", lineHeight: "1.4" }}>
                        {"Save full HD MP4s with virality titles directly to your device for offline playback, archiving, or manual uploading."}
                      </span>
                    </div>
                  </div>

                  <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                    {"We post through each platform's official OAuth connection. Some platforms send the post to your drafts or inbox first so you can tap publish there."}
                  </p>
                </aside>
              </div>
            </div>
          </main>
        </div>
      </>
    );
  }
}
