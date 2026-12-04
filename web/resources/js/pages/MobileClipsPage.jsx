import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { getSetting } from "../lib/settings.js";
import { api, triggerFileDownload } from "../lib/api.js";

/* SmartSplit mobile - Clips ready */
export default class MobileClipsPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      splitId: null,
      clips: [],
      selectedClipIds: [],
      activeJob: null,
      loading: true,
      downloading: false,
      statusMsg: null,
    };
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    let splitId = params.get("split_id");

    if (!splitId) {
      try {
        const jobsRes = await api.splits.listJobs({ filter: "completed" });
        const jobs = jobsRes?.jobs || [];
        const splitJob = jobs.find((j) => j.split_id);
        if (splitJob) {
          splitId = splitJob.split_id;
        }
      } catch (e) {}
    }

    this.setState({ splitId });

    if (splitId) {
      try {
        const clipsRes = await api.splits.getClips(splitId);
        const clips = (clipsRes && clipsRes.clips) || [];
        this.setState({
          clips,
          selectedClipIds: clips.slice(0, 3).map((c) => c.id),
          activeJob: clipsRes && clipsRes.job ? clipsRes.job : null,
          loading: false,
        });
      } catch (e) {
        this.setState({ clips: [], loading: false });
      }
    } else {
      this.setState({ clips: [], loading: false });
    }
  }

  toggleClip = (id) => {
    const { selectedClipIds } = this.state;
    if (selectedClipIds.includes(id)) {
      this.setState({ selectedClipIds: selectedClipIds.filter((cid) => cid !== id) });
    } else {
      this.setState({ selectedClipIds: [...selectedClipIds, id] });
    }
  };

  handleSelectAll = () => {
    const { clips, selectedClipIds } = this.state;
    if (selectedClipIds.length === clips.length) {
      this.setState({ selectedClipIds: [] });
    } else {
      this.setState({ selectedClipIds: clips.map((c) => c.id) });
    }
  };

  handleDownloadSelected = async () => {
    const { selectedClipIds, clips, splitId } = this.state;
    if (selectedClipIds.length === 0) return;
    this.setState({ downloading: true, statusMsg: "Preparing clips for download..." });

    // If multiple clips selected, download as a single ZIP
    if (selectedClipIds.length > 1 && splitId) {
      try {
        const res = await api.splits.downloadZipUrl(splitId, selectedClipIds);
        if (res && res.download_url) {
          triggerFileDownload(res.download_url, res.filename || "clips.zip");
          this.setState({
            downloading: false,
            statusMsg: `Started download of ${selectedClipIds.length} clips as ZIP! Check your downloads.`,
          });
          return;
        }
      } catch (e) {
        console.warn("ZIP download failed, falling back to individual downloads:", e);
      }
    }

    // Single clip or fallback
    this.setState({
      downloading: false,
      statusMsg: `Started download of ${selectedClipIds.length} clip(s)! Check your browser downloads.`,
    });

    for (let i = 0; i < selectedClipIds.length; i++) {
      const id = selectedClipIds[i];
      const c = clips.find((item) => item.id === id);
      try {
        if (c && c.download_url) {
          setTimeout(() => triggerFileDownload(c.download_url, `clip_${c.index || i + 1}.mp4`), i * 350);
        } else {
          const res = await api.splits.downloadClip(id);
          if (res && res.download_url) {
            setTimeout(() => triggerFileDownload(res.download_url, res.filename || `clip_${c?.index || i + 1}.mp4`), i * 350);
          }
        }
      } catch (err) {
        console.warn("Could not download clip:", id, err);
      }
    }
  };

  render() {
    const { splitId, clips, selectedClipIds, activeJob, loading, downloading, statusMsg } = this.state;
    const selectedCount = selectedClipIds.length;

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
          <header style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px 12px 8px" }}>
            <SmartLink
              href="/app/jobs"
              aria-label="Back to jobs"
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
            <div style={{ flex: "1", minWidth: "0" }}>
              <h1 style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "18px", fontWeight: "800" }}>
                {loading ? "Loading clips..." : `${clips.length} clips ready`}
              </h1>{" "}
              <p
                style={{
                  margin: "0",
                  fontSize: "12px",
                  color: "#4B5563",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {(activeJob && activeJob.title) || "Smart highlights"}
              </p>
            </div>
            <SmartLink
              href={selectedCount > 0 ? `/app/publish?clip_id=${selectedClipIds[0]}` : "/app/publish"}
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: "#047857",
                padding: "6px 12px",
                borderRadius: "8px",
                background: "#E7F6EE",
                textDecoration: "none",
              }}
            >
              {"Publish"}
            </SmartLink>
          </header>{" "}

          <main
            style={{
              flex: "1",
              minHeight: "0",
              overflowY: "auto",
              padding: "8px 16px 0",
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
                  background: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  color: "#065F46",
                  fontSize: "12px",
                }}
              >
                {statusMsg}
              </div>
            )}

            {loading ? (
              <div style={{ padding: "40px 16px", textAlign: "center", color: "#6B7280" }}>
                <p style={{ margin: 0, fontWeight: 700 }}>Loading clips...</p>
              </div>
            ) : clips.length === 0 ? (
              <EmptyState
                compact
                type="clips"
                title="No clips available"
                description="Split a video in SmartSplit to generate clips."
                actionLabel="Split a video"
                actionHref="/app/smartsplit"
              />
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <p style={{ margin: "0", fontSize: "13px", fontWeight: "700", color: "#4B5563" }}>
                    {`${selectedCount} of ${clips.length} selected`}
                  </p>{" "}
                  <button
                    type="button"
                    onClick={this.handleSelectAll}
                    style={{
                      minHeight: "36px",
                      padding: "0 8px",
                      border: "0",
                      background: "transparent",
                      color: "#047857",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    {selectedCount === clips.length ? "Deselect all" : "Select all"}
                  </button>
                </div>{" "}

                <ul
                  style={{
                    listStyle: "none",
                    margin: "0",
                    padding: "0",
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "10px",
                  }}
                >
              {clips.map((c) => {
                const isSelected = selectedClipIds.includes(c.id);
                return (
                  <li key={c.id} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div
                      onClick={() => this.toggleClip(c.id)}
                      style={{
                        position: "relative",
                        aspectRatio: "9 / 16",
                        borderRadius: "10px",
                        background: "#0F1A15",
                        cursor: "pointer",
                        overflow: "hidden",
                        border: isSelected ? "2.5px solid #047857" : "1px solid #D5DAE2",
                      }}
                    >
                      {c.thumbnail_url ? (
                        <img
                          src={c.thumbnail_url}
                          alt={c.title || `Clip ${c.id}`}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "rgba(255,255,255,0.6)",
                          }}
                        >
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <polygon points="5 3 19 12 5 21 5 3"></polygon>
                          </svg>
                        </div>
                      )}
                      <span
                        style={{
                          position: "absolute",
                          top: "6px",
                          right: "6px",
                          width: "22px",
                          height: "22px",
                          borderRadius: "11px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: isSelected ? "#047857" : "rgba(255,255,255,0.9)",
                          color: isSelected ? "#FFFFFF" : "transparent",
                          border: isSelected ? "none" : "1px solid #9AA3AF",
                        }}
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12l5 5 9-10"></path>
                        </svg>
                      </span>{" "}
                      <span
                        style={{
                          position: "absolute",
                          left: "6px",
                          bottom: "6px",
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: "10px",
                          background: "rgba(14,16,20,0.85)",
                          color: "#FFFFFF",
                          padding: "1px 5px",
                          borderRadius: "4px",
                        }}
                      >
                        {c.duration_formatted || `${c.duration_seconds || 60}s`}
                      </span>
                    </div>{" "}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {c.title || c.id}
                      </span>
                      <SmartLink
                        href={`/app/clips?split_id=${splitId}&clip_id=${c.id}`}
                        style={{ fontSize: "10px", color: "#047857", fontWeight: "700" }}
                      >
                        {"Edit"}
                      </SmartLink>
                    </div>
                  </li>
                );
              })}
            </ul>
              </>
            )}
          </main>{" "}

          <div
            style={{
              flex: "0 0 auto",
              padding: "12px 16px 20px",
              borderTop: "1px solid #ECEEF2",
              background: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <button
              type="button"
              onClick={this.handleDownloadSelected}
              disabled={selectedCount === 0 || downloading}
              style={{
                minHeight: "50px",
                borderRadius: "12px",
                border: "0",
                background: selectedCount === 0 ? "#9CA3AF" : downloading ? "#065F46" : "#047857",
                color: "#FFFFFF",
                boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                fontWeight: "700",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: selectedCount === 0 ? "not-allowed" : "pointer",
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
              </svg>
              {downloading ? "Downloading..." : `Download ${selectedCount} clips`}
            </button>{" "}
            <p style={{ margin: "0", fontSize: "12px", color: "#6B7280", textAlign: "center" }}>
              {`Files are stored safely for ${getSetting("retention_period_days_free", 7)} days.`}
            </p>
          </div>
        </div>
      </>
    );
  }
}
