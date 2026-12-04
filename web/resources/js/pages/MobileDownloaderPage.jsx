import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import { getSetting } from "../lib/settings.js";
import { api } from "../lib/api.js";

/* SmartSplit mobile - Downloader */
export default class MobileDownloaderPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      url: "",
      inspecting: false,
      inspectData: null,
      selectedFormat: "mp4-720p",
      downloading: false,
      statusMsg: null,
      statusType: "info",
    };
  }

  componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    const initialUrl = params.get("url");
    if (initialUrl) {
      this.setState({ url: initialUrl }, () => this.handleInspect(initialUrl));
    }
  }

  detect(raw) {
    var u = (raw || "").trim().toLowerCase();
    if (!u) return { key: "empty", name: "Multi-Platform" };
    var list = [
      ["youtube", "YouTube", /(^|[\/.])(youtube\.com|youtu\.be)/],
      ["instagram", "Instagram", /(^|[\/.])(instagram\.com|instagr\.am)/],
      ["tiktok", "TikTok", /(^|[\/.])(tiktok\.com|vm\.tiktok\.com)/],
      ["facebook", "Facebook", /(^|[\/.])(facebook\.com|fb\.watch)/],
      ["x", "X (Twitter)", /(^|[\/.])(twitter\.com|x\.com)/],
      ["snapchat", "Snapchat", /(^|[\/.])snapchat\.com/],
      ["pinterest", "Pinterest", /(^|[\/.])(pinterest\.[a-z.]+|pin\.it)/],
      ["linkedin", "LinkedIn", /(^|[\/.])linkedin\.com/],
      ["threads", "Threads", /(^|[\/.])threads\.(net|com)/],
      ["reddit", "Reddit", /(^|[\/.])(reddit\.com|redd\.it)/],
      ["vimeo", "Vimeo", /(^|[\/.])vimeo\.com/],
    ];
    for (var i = 0; i < list.length; i++) {
      if (list[i][2].test(u)) return { key: list[i][0], name: list[i][1] };
    }
    return { key: "unknown", name: "Media Link" };
  }

  handleInspect = async (url) => {
    if (!url || !url.trim()) return;
    this.setState({ inspecting: true, statusMsg: "Inspecting video source...", statusType: "info" });
    try {
      const data = await api.media.inspect({ url: url.trim() });
      const formats = (data && data.formats) || [];
      const defaultFmt = formats.find(f => (f.format_id || f.id || "").includes("720") || f.is_recommended);
      const chosenFmtId = defaultFmt ? (defaultFmt.format_id || defaultFmt.id) : (formats.length > 0 ? (formats[0].format_id || formats[0].id) : "mp4-720p");
      this.setState({
        inspectData: data,
        selectedFormat: chosenFmtId,
        inspecting: false,
        statusMsg: null,
      });
    } catch (err) {
      this.setState({
        inspecting: false,
        statusMsg: err.message || "Failed to inspect URL. Showing default options.",
        statusType: "error",
      });
    }
  };

  handlePaste = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.readText) {
        var clipText = await navigator.clipboard.readText();
        if (clipText && clipText.trim()) {
          this.setState({ url: clipText.trim() });
          this.handleInspect(clipText.trim());
          return;
        }
      }
    } catch (e) {}
    var fallback = window.prompt("Paste your link:");
    if (fallback && fallback.trim()) {
      this.setState({ url: fallback.trim() });
      this.handleInspect(fallback.trim());
    }
  };

  handleDownload = async () => {
    const { url, selectedFormat, inspectData } = this.state;
    if (!url) {
      this.setState({ statusMsg: "Please paste a video link first.", statusType: "error" });
      return;
    }
    this.setState({ downloading: true, statusMsg: "Queuing download...", statusType: "info" });
    try {
      const res = await api.media.download({
        url: url.trim(),
        format_id: selectedFormat || "720p",
        title: inspectData?.title || null,
        watermark: false,
      });
      if (res && res.download_url) {
        this.setState({
          downloading: false,
          statusMsg: "Download ready! Redirecting to file...",
          statusType: "success",
        });
        window.location.href = res.download_url;
      } else {
        this.setState({
          downloading: false,
          statusMsg: "Download job queued! Check the Jobs tab to monitor progress.",
          statusType: "success",
        });
      }
    } catch (err) {
      this.setState({
        downloading: false,
        statusMsg: err.message || "Download failed. Please check your quota or try again.",
        statusType: "error",
      });
    }
  };

  render() {
    const { url, inspecting, inspectData, selectedFormat, downloading, statusMsg, statusType } = this.state;
    const d = this.detect(url);
    const isTikTok = d.key === "tiktok";

    const hasSource = Boolean(url && url.trim());
    const title = (inspectData && inspectData.title) || (hasSource ? `${d.name} Media` : "");
    const duration = inspectData && (inspectData.durationFormatted || inspectData.duration_formatted);
    const creator = (inspectData && (inspectData.author || inspectData.creator))
      ? `${inspectData.author || inspectData.creator}${duration ? ` · ${duration}` : ""}`
      : (duration ? `${d.name} · ${duration}` : d.name);

    const formats = (inspectData && inspectData.formats && inspectData.formats.length > 0)
      ? inspectData.formats
      : [
          { id: "mp4-1080p", label: "MP4 (Highest Quality)", note: isTikTok ? "No watermark" : "Original quality" },
          { id: "mp4-720p", label: "MP4 (720p)", note: "Fast download" },
          { id: "mp3-audio", label: "MP3 Audio", note: "Audio only" },
        ];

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
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 16px 12px",
            }}
          >
            <SmartLink
              href="/"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#111827",
                textDecoration: "none",
                fontFamily: "Manrope, sans-serif",
                fontWeight: "700",
                fontSize: "18px",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 26 26" aria-hidden="true">
                <rect x="2" y="5" width="10" height="16" rx="2" fill="#047857"></rect>
                <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#047857" strokeWidth="2"></rect>
              </svg>
              {" SmartSplit"}
            </SmartLink>{" "}
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "12px",
                color: "#4B5563",
                padding: "6px 10px",
                borderRadius: "999px",
                background: "#E7F6EE",
              }}
            >
              {`Daily limit: ${getSetting("daily_download_limit_free", 5)}/day`}
            </span>
          </header>{" "}
          <main
            style={{
              flex: "1",
              minHeight: "0",
              overflowY: "auto",
              padding: "4px 16px 16px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <h1 style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "24px" }}>{"Download"}</h1>{" "}

            {statusMsg && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  background: statusType === "error" ? "#FEF2F2" : statusType === "success" ? "#ECFDF5" : "#EFF6FF",
                  border: statusType === "error" ? "1px solid #FCA5A5" : statusType === "success" ? "1px solid #A7F3D0" : "1px solid #BFDBFE",
                  color: statusType === "error" ? "#991B1B" : statusType === "success" ? "#065F46" : "#1E40AF",
                }}
              >
                {statusMsg}
              </div>
            )}

            <form
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
              onSubmit={(e) => {
                e.preventDefault();
                this.handleInspect(url);
              }}
            >
              <label htmlFor="m-url" style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                {"Media link"}
              </label>{" "}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  minHeight: "52px",
                  boxSizing: "border-box",
                  padding: "0 6px 0 14px",
                  borderRadius: "10px",
                  border: "1px solid #047857",
                  background: "#FFFFFF",
                }}
              >
                <input
                  id="m-url"
                  type="url"
                  value={url}
                  onChange={(e) => {
                    this.setState({ url: e.target.value });
                  }}
                  onBlur={() => {
                    if (url) this.handleInspect(url);
                  }}
                  placeholder="Paste video link..."
                  style={{
                    flex: "1",
                    minWidth: "0",
                    border: "0",
                    background: "transparent",
                    color: "#111827",
                    fontSize: "15px",
                    outline: "none",
                  }}
                />{" "}
                <span
                  style={{
                    flex: "0 0 auto",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "12px",
                    fontWeight: "700",
                    padding: "4px 8px",
                    borderRadius: "999px",
                    background: "#E5F5EA",
                    color: "#15803D",
                  }}
                >
                  {d.name}
                </span>{" "}
                <button
                  type="button"
                  onClick={this.handlePaste}
                  style={{
                    flex: "0 0 auto",
                    minHeight: "40px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    border: "0",
                    background: "#EEF0F4",
                    color: "#111827",
                    fontWeight: "600",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  {"Paste"}
                </button>
              </div>{" "}
              <p
                id="m-status"
                role="status"
                style={{ margin: "0", fontSize: "13px", fontWeight: "500", color: "#15803D" }}
              >
                {inspecting
                  ? "Inspecting media streams..."
                  : url
                  ? `${d.name} ready to download or split.`
                  : "Paste a video link from any platform."}
              </p>
            </form>{" "}

            {hasSource || inspectData ? (
              <section
                aria-labelledby="m-title"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "18px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      flex: "0 0 64px",
                      height: "80px",
                      borderRadius: "8px",
                      background: "#047857",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#FFFFFF",
                      overflow: "hidden",
                      position: "relative",
                    }}
                  >
                    {inspectData?.thumbnail_url ? (
                      <img
                        src={inspectData.thumbnail_url}
                        alt="Media preview"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    ) : (
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                      </svg>
                    )}
                  </div>{" "}
                  <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span
                      style={{
                        width: "fit-content",
                        fontSize: "11px",
                        fontWeight: "600",
                        padding: "2px 8px",
                        borderRadius: "999px",
                        background: "#E5F5EA",
                        color: "#15803D",
                      }}
                    >
                      {isTikTok ? "Watermark-free available" : "High quality download"}
                    </span>{" "}
                    <h2
                      id="m-title"
                      style={{
                        margin: "0",
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: "800",
                        letterSpacing: "-0.02em",
                        fontSize: "15px",
                        lineHeight: "1.25",
                      }}
                    >
                      {title}
                    </h2>{" "}
                    <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>{creator}</p>
                  </div>
                </div>{" "}

                <fieldset
                  style={{ border: "0", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px" }}
                >
                  <legend
                    style={{ fontSize: "13px", fontWeight: "600", color: "#374151", padding: "0", marginBottom: "6px" }}
                  >
                    {"Choose format"}
                  </legend>{" "}
                  {formats.map((fmt) => {
                    const isChecked = selectedFormat === fmt.id;
                    return (
                      <label
                        key={fmt.id}
                        onClick={() => this.setState({ selectedFormat: fmt.id })}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          minHeight: "44px",
                          padding: "0 12px",
                          borderRadius: "10px",
                          background: isChecked ? "#E7F6EE" : "#FFFFFF",
                          border: isChecked ? "1.5px solid #047857" : "1px solid #E3E6EC",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="radio"
                          name="m-fmt"
                          checked={isChecked}
                          onChange={() => this.setState({ selectedFormat: fmt.id })}
                        />
                        <span style={{ flex: "1", fontSize: "13px", fontWeight: isChecked ? "700" : "500" }}>
                          {fmt.label || fmt.resolution || fmt.id}
                          {fmt.note && (
                            <span style={{ display: "block", fontSize: "11px", color: "#15803D" }}>{fmt.note}</span>
                          )}
                        </span>
                        {fmt.size ? (
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#4B5563" }}>
                            {fmt.size}
                          </span>
                        ) : null}
                      </label>
                    );
                  })}
                </fieldset>{" "}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
                  <SmartLink
                    href={url ? `/app/smartsplit?url=${encodeURIComponent(url)}` : "/app/smartsplit"}
                    style={{
                      minHeight: "46px",
                      boxSizing: "border-box",
                      borderRadius: "10px",
                      border: "1px solid #CBD2DC",
                      background: "#FFFFFF",
                      color: "#111827",
                      textDecoration: "none",
                      fontWeight: "600",
                      fontSize: "13px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {"Split it"}
                  </SmartLink>{" "}
                  <button
                    type="button"
                    onClick={this.handleDownload}
                    disabled={downloading}
                    style={{
                      minHeight: "46px",
                      borderRadius: "10px",
                      border: "0",
                      background: downloading ? "#065F46" : "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      fontWeight: "700",
                      fontSize: "13px",
                      cursor: downloading ? "wait" : "pointer",
                    }}
                  >
                    {downloading ? "Queuing..." : "Download"}
                  </button>
                </div>
              </section>
            ) : (
              <div
                style={{
                  background: "#FFFFFF",
                  border: "1px dashed #CBD5E1",
                  borderRadius: "16px",
                  padding: "32px 20px",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    background: "#F0FDF4",
                    color: "#047857",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                  </svg>
                </div>
                <div style={{ fontWeight: "700", fontSize: "15px", color: "#1E293B" }}>
                  Paste a link to begin
                </div>
                <div style={{ fontSize: "13px", color: "#64748B", maxWidth: "260px" }}>
                  Supports YouTube, Instagram, TikTok, X, Facebook, and more without watermarks.
                </div>
              </div>
            )}{" "}

            <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
              {"Only download media you own or have permission to use."}
            </p>
          </main>{" "}

          <nav
            aria-label="Primary"
            style={{
              flex: "0 0 auto",
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              borderTop: "1px solid #ECEEF2",
              background: "#FFFFFF",
              padding: "6px 4px 18px",
            }}
          >
            <SmartLink
              href="/app/downloader"
              aria-current="page"
              style={{
                minHeight: "52px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                color: "#047857",
                textDecoration: "none",
                fontSize: "11px",
                fontWeight: "600",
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
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
              </svg>
              {"Download"}
            </SmartLink>{" "}
            <SmartLink
              href="/app/smartsplit"
              style={{
                minHeight: "52px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                color: "#4B5563",
                textDecoration: "none",
                fontSize: "11px",
                fontWeight: "500",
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
                <circle cx="6" cy="6" r="3"></circle>
                <circle cx="6" cy="18" r="3"></circle>
                <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
              </svg>
              {"Split"}
            </SmartLink>{" "}
            <SmartLink
              href="/app/clips"
              style={{
                minHeight: "52px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                color: "#4B5563",
                textDecoration: "none",
                fontSize: "11px",
                fontWeight: "500",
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
                <rect x="3" y="4" width="18" height="16" rx="2"></rect>
                <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"></path>
              </svg>
              {"Clips"}
            </SmartLink>{" "}
            <SmartLink
              href="/app/jobs"
              style={{
                minHeight: "52px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                color: "#4B5563",
                textDecoration: "none",
                fontSize: "11px",
                fontWeight: "500",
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
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>
              </svg>
              {"Jobs"}
            </SmartLink>
          </nav>
        </div>
      </>
    );
  }
}
