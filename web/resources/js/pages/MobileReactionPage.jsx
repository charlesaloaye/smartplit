import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { api } from "../lib/api.js";
import { getLiveStream, attachStreamToVideo } from "../lib/media.js";

/* SmartSplit mobile - Reaction Studio */
export default class MobileReactionPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      clipId: null,
      clipTitle: null,
      clipDuration: null,
      sourceUrl: null,
      sourceAssetId: null,
      layout: "stacked", // 'stacked' or 'bubble'
      bubbleCorner: "bottom-right",
      ducking: true,
      seconds: 0,
      submitting: false,
      statusMsg: null,
      statusType: "info",
      hasCameraPermission: false,
    };
    this.videoRef = React.createRef();
    this.mediaStream = null;
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    const clipId = params.get("clip_id");
    const clipTitle = params.get("title");
    const url = params.get("url") || params.get("source_url");
    const assetId = params.get("asset_id") || params.get("source_asset_id");

    if (url) {
      this.setState({
        sourceUrl: url,
        clipTitle: clipTitle || "Pasted Video Link",
        clipId: null,
      });
    } else if (assetId) {
      this.setState({
        sourceAssetId: assetId,
        clipTitle: clipTitle || "Uploaded Video Asset",
        clipId: null,
      });
    } else if (clipId) {
      this.setState({ clipId, clipTitle: clipTitle || `Clip ${clipId}` });
    } else {
      try {
        const jobsRes = await api.splits.listJobs();
        const jobs = (jobsRes && jobsRes.jobs) || (Array.isArray(jobsRes) ? jobsRes : []);
        const completed = jobs.find((j) => j.status === "completed" || j.status === "done");
        if (completed) {
          const clipsRes = await api.splits.getClips(completed.id);
          const clips = (clipsRes && clipsRes.clips) || (Array.isArray(clipsRes) ? clipsRes : []);
          if (clips.length > 0) {
            const first = clips[0];
            this.setState({
              clipId: first.id,
              clipTitle: first.title || `Clip · ${completed.title || "Highlight"}`,
              clipDuration: first.duration_formatted || first.duration || null,
            });
          }
        }
      } catch (e) {
        console.warn("Could not load clip for mobile reaction:", e);
      }
    }
    this.startCamera();
  }

  componentWillUnmount() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
    }
  }

  startCamera = async () => {
    try {
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
      }
      const stream = await getLiveStream({
        facingMode: "user",
        audio: true,
      });
      this.mediaStream = stream;
      if (this.videoRef.current) {
        attachStreamToVideo(this.videoRef.current, stream);
      }
      this.setState({ hasCameraPermission: true });
    } catch (err) {
      console.warn("Could not start mobile reaction camera:", err);
      this.setState({ hasCameraPermission: false });
    }
  };

  handleCreateReaction = async () => {
    const { clipId, sourceUrl, sourceAssetId, layout, bubbleCorner, ducking } = this.state;
    this.setState({ submitting: true, statusMsg: "Synthesizing reaction video...", statusType: "info" });
    try {
      const payload = {
        recording_asset_id: "reaction_rec_mobile",
        layout: layout === "bubble" ? "pip" : "split",
        bubble_corner: bubbleCorner,
        audio_ducking: ducking,
        ducking_level_db: -14,
      };

      if (sourceUrl) {
        payload.source_url = sourceUrl;
      } else if (sourceAssetId) {
        payload.source_asset_id = sourceAssetId;
      } else if (clipId) {
        payload.source_clip_id = clipId;
      }

      const res = await api.reactions.create(payload);
      this.setState({
        submitting: false,
        statusMsg: "Reaction job queued successfully! Redirecting to Jobs...",
        statusType: "success",
      });
      const jobUuid = (res && res.job && res.job.uuid) ? res.job.uuid : "";
      setTimeout(() => {
        window.location.href = jobUuid
          ? `/app/jobs?highlight=${encodeURIComponent(jobUuid)}&autodownload=1`
          : "/app/jobs";
      }, 900);
    } catch (err) {
      this.setState({
        submitting: false,
        statusMsg: err.message || "Failed to create reaction video. Please try again.",
        statusType: "error",
      });
    }
  };

  render() {
    const { layout, submitting, statusMsg, statusType } = this.state;
    const isSplit = layout === "stacked";
    const isPip = layout === "bubble";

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
            <div style={{ flex: "1" }}>
              <h1 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                {"Reaction Studio"}
              </h1>
              <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>{"Camera synced & ducked"}</p>
            </div>
          </header>{" "}

          <main
            style={{
              flex: "1",
              minHeight: "0",
              overflowY: "auto",
              padding: "4px 16px 12px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              alignItems: "stretch",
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

            <div style={{ display: "flex", justifyContent: "center" }}>
              <div
                role="img"
                aria-label={isPip ? "Reaction preview, bubble layout" : "Reaction preview, stacked layout"}
                style={{
                  position: "relative",
                  width: "220px",
                  height: "330px",
                  borderRadius: "16px",
                  overflow: "hidden",
                  background: "#111827",
                  boxShadow: "0 12px 30px -8px rgba(16,24,40,0.35)",
                }}
              >
                {isSplit ? (
                  <>
                    <div
                      style={{
                        height: "50%",
                        background: "#1E293B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#94A3B8",
                        fontSize: "12px",
                        fontWeight: "700",
                      }}
                    >
                      {"Original clip"}
                    </div>{" "}
                    <div
                      style={{
                        height: "50%",
                        background: "#0F1A15",
                        position: "relative",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <video
                        ref={this.videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: this.state.hasCameraPermission ? "block" : "none",
                        }}
                      />
                      {!this.state.hasCameraPermission && (
                        <button
                          type="button"
                          onClick={this.startCamera}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "8px",
                            border: "none",
                            background: "#047857",
                            color: "#FFFFFF",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          {"Enable Camera"}
                        </button>
                      )}
                    </div>
                  </>
                ) : null}{" "}
                {isPip ? (
                  <>
                    <div
                      style={{
                        position: "absolute",
                        inset: "0",
                        background: "#1E293B",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#94A3B8",
                        fontSize: "12px",
                        fontWeight: "700",
                      }}
                    >
                      {"Original clip"}
                    </div>{" "}
                    <div
                      style={{
                        position: "absolute",
                        right: "12px",
                        bottom: "32px",
                        width: "72px",
                        height: "72px",
                        borderRadius: "36px",
                        background: "#0F1A15",
                        border: "3px solid #047857",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <video
                        ref={this.videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: "50%",
                          display: this.state.hasCameraPermission ? "block" : "none",
                        }}
                      />
                      {!this.state.hasCameraPermission && (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34D399" strokeWidth="2">
                          <circle cx="12" cy="12" r="9"></circle>
                          <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"></path>
                        </svg>
                      )}
                    </div>
                  </>
                ) : null}{" "}
                {this.state.clipDuration ? (
                  <span
                    style={{
                      position: "absolute",
                      left: "8px",
                      bottom: "8px",
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: "10px",
                      color: "#FFFFFF",
                      background: "rgba(14,16,20,0.75)",
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    {this.state.clipDuration}
                  </span>
                ) : null}
              </div>
            </div>{" "}

            <div
              role="radiogroup"
              aria-label="Layout"
              style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isSplit}
                onClick={() => this.setState({ layout: "stacked" })}
                style={{
                  minHeight: "44px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  background: isSplit ? "#E7F6EE" : "#FFFFFF",
                  border: isSplit ? "2px solid #047857" : "1.5px solid #CBD2DC",
                  color: isSplit ? "#047857" : "#111827",
                }}
              >
                {"Stacked"}
              </button>{" "}
              <button
                type="button"
                role="radio"
                aria-checked={isPip}
                onClick={() => this.setState({ layout: "bubble" })}
                style={{
                  minHeight: "44px",
                  borderRadius: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  background: isPip ? "#E7F6EE" : "#FFFFFF",
                  border: isPip ? "2px solid #047857" : "1.5px solid #CBD2DC",
                  color: isPip ? "#047857" : "#111827",
                }}
              >
                {"Bubble"}
              </button>
            </div>{" "}

            <ul
              style={{
                listStyle: "none",
                margin: "0",
                padding: "10px 14px",
                borderRadius: "14px",
                background: "#FFFFFF",
                border: "1px solid #EBEDF1",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "12px",
                fontWeight: "600",
              }}
            >
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="3">
                  <path d="M5 12l5 5 9-10"></path>
                </svg>
                {"Mic syncs seamlessly to original audio"}
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="3">
                  <path d="M5 12l5 5 9-10"></path>
                </svg>
                {"Smart auto-ducking quiets original while you speak"}
              </li>
            </ul>
          </main>{" "}

          <div
            style={{
              flex: "0 0 auto",
              padding: "12px 16px 20px",
              background: "#FFFFFF",
              borderTop: "1px solid #ECEEF2",
              display: "grid",
              gridTemplateColumns: "1fr 1.5fr",
              gap: "8px",
            }}
          >
            <button
              type="button"
              onClick={() => this.setState({ seconds: 0, statusMsg: "Recording reset.", statusType: "info" })}
              style={{
                minHeight: "50px",
                borderRadius: "12px",
                border: "1px solid #CBD2DC",
                background: "#FFFFFF",
                color: "#111827",
                fontWeight: "700",
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <span style={{ width: "8px", height: "8px", borderRadius: "4px", background: "#DC2626" }}></span>
              {"Retake"}
            </button>{" "}
            <button
              type="button"
              onClick={this.handleCreateReaction}
              disabled={submitting}
              style={{
                minHeight: "50px",
                boxSizing: "border-box",
                borderRadius: "12px",
                border: "0",
                background: submitting ? "#065F46" : "#047857",
                color: "#FFFFFF",
                boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                fontWeight: "800",
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: submitting ? "wait" : "pointer",
              }}
            >
              {submitting ? "Queuing..." : "Create reaction"}
            </button>
          </div>
        </div>
      </>
    );
  }
}
