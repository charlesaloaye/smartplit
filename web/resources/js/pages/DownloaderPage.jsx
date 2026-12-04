import React from "react";
import AppSidebar from "../components/AppSidebar.jsx";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { Skeleton, SkeletonText } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api } from "../lib/api.js";

/* SmartSplit - Social Downloader */
export default class DownloaderPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      url: "",
      phase: "idle",
      mediaData: null,
      downloading: false,
      downloadStatus: null,
      recentDownloads: [],
      loadingRecent: true,
      usage: null,
      user: api.auth.getUser(),
    };
  }

  componentDidMount() {
    api.auth?.me?.().then((user) => this.setState({ user })).catch(() => {});
    api.jobs?.usage?.().then((usage) => this.setState({ usage })).catch(() => {});
    this.loadRecent();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const initialUrl = params.get("url");
      if (initialUrl) {
        this.setUrl(initialUrl);
      }
    }
  }

  loadRecent = async () => {
    try {
      const res = await api.media.recent();
      const items = res.recent_downloads || res.recent_sources || [];
      this.setState({ recentDownloads: items, loadingRecent: false });
    } catch (err) {
      this.setState({ loadingRecent: false });
    }
  };

  inspectUrl = async (url) => {
    this.setState({ phase: "fetching", downloadStatus: null });
    try {
      const data = await api.media.inspect({ url });
      this.setState({
        phase: "ready",
        mediaData: data,
        downloadStatus: null,
      });
    } catch (err) {
      console.warn("Inspect fallback to client detector:", err);
      this.setState({ phase: "ready" });
    }
  };

  handleDownload = async (formatId) => {
    const url = this.state.url;
    if (!url) return;
    this.setState({ downloading: true, downloadStatus: null });
    try {
      const title = this.state.mediaData?.title || null;
      const res = await api.media.download({ url, format_id: formatId || "720p", title });
      this.setState({
        downloading: false,
        downloadStatus: {
          type: "success",
          message: res.message || "Download queued! Track its progress in Jobs.",
          jobUuid: res.job?.uuid,
        },
      });
      this.loadRecent();
      api.jobs?.usage?.().then((usage) => this.setState({ usage })).catch(() => {});
    } catch (err) {
      this.setState({
        downloading: false,
        downloadStatus: {
          type: "error",
          message: err.message || "Could not start download.",
        },
      });
    }
  };

  detect(raw) {
    var u = (raw || "").trim().toLowerCase();
    if (!u) return { key: "empty" };
    var list = [
      ["tiktok", "TikTok", /(^|[\/.])(tiktok\.com|vm\.tiktok\.com)/, true],
      ["instagram", "Instagram", /(^|[\/.])(instagram\.com|instagr\.am)/, true],
      ["youtube", "YouTube", /(^|[\/.])(youtube\.com|youtu\.be)/, true],
      ["facebook", "Facebook", /(^|[\/.])(facebook\.com|fb\.watch)/, true],
      ["x", "X", /(^|[\/.])(twitter\.com|x\.com)/, true],
      ["snapchat", "Snapchat", /(^|[\/.])snapchat\.com/, true],
      ["pinterest", "Pinterest", /(^|[\/.])(pinterest\.[a-z.]+|pin\.it)/, true],
      ["linkedin", "LinkedIn", /(^|[\/.])linkedin\.com/, true],
      ["threads", "Threads", /(^|[\/.])threads\.(net|com)/, true],
      ["reddit", "Reddit", /(^|[\/.])(reddit\.com|redd\.it)/, true],
      ["vimeo", "Vimeo", /(^|[\/.])vimeo\.com/, true],
    ];
    for (var i = 0; i < list.length; i++) {
      if (list[i][2].test(u)) return { key: list[i][0], name: list[i][1], supported: list[i][3] };
    }
    return { key: "unknown" };
  }

  setUrl(v) {
    var raw = (v || "").trim();
    clearTimeout(this.timer);
    this.setState({ url: v, downloadStatus: null });
    if (!raw) {
      this.setState({ phase: "idle", mediaData: null });
      return;
    }
    var d = this.detect(raw);
    if (!d.supported) {
      this.setState({ phase: d.key === "unknown" ? "unknown" : "unsupported", mediaData: null });
      return;
    }
    var self = this;
    this.setState({ phase: "fetching" });
    this.timer = setTimeout(function () {
      self.inspectUrl(raw);
    }, 450);
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }
  renderVals() {
    var self = this;
    var url = this.state.url === undefined ? "" : this.state.url;
    var phase = this.state.phase || (url ? "ready" : "idle");
    var d = this.detect(url);
    var chip =
      "flex: 0 0 auto; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; ";
    var v = {
      badgeCheck: false,
      isFetching: false,
      isReady: false,
      isNotice: false,
      isEmpty: false,
      hasBadge: true,
      noticeTint: "#EEF0F4",
      noticeInk: "#374151",
      noticeTitle: "",
      noticeBody: "",
      platformTag: d.name || "Video",
      platformFeature: "High Definition MP4",
      resultTitle: `${d.name || "Media"} Highlight Clip`,
      resultCreator: `${d.name || "Media"} · 1080p · 60 fps`,
      noteOriginal: "Original source (best quality)",
      noteSecondary: "Standard definition",
    };

    if (this.state.mediaData) {
      v.platformTag = this.state.mediaData.platform ? (this.state.mediaData.platform.charAt(0).toUpperCase() + this.state.mediaData.platform.slice(1)) : (d.name || "Media");
      v.platformFeature = this.state.mediaData.has_watermark_free ? "Watermark-free Available" : "High Definition MP4";
      v.resultTitle = this.state.mediaData.title || (d.name ? `${d.name} Video` : "Downloaded Media");
      v.resultCreator = [
        this.state.mediaData.author,
        this.state.mediaData.resolution || "1080p",
        this.state.mediaData.fps ? `${this.state.mediaData.fps} fps` : null,
      ].filter(Boolean).join(" · ") || `${d.name} Video`;
      v.thumbnail = this.state.mediaData.thumbnail_url;
      v.durationFormatted = this.state.mediaData.duration_formatted || "";
      v.formats = this.state.mediaData.formats || [];
    } else {
      v.platformTag = d.name || "Media";
      v.platformFeature = d.key === "tiktok" ? "Watermark-free Available" : "High Definition MP4";
      v.resultTitle = `${d.name || "Media"} Video`;
      v.resultCreator = `${d.name || "Media"} Source`;
      v.noteOriginal = "Best available quality";
      v.noteSecondary = "Standard quality";
      v.durationFormatted = "";
      v.formats = [
        { format_id: "720p", ext: "mp4", quality: "720p", filesize_formatted: "Standard", note: "Recommended · Fast download", is_recommended: true },
        { format_id: "best", ext: "mp4", quality: "1080p", filesize_formatted: "Best Available", note: "Original high quality" },
        { format_id: "audio", ext: "mp3", quality: "128 kbps", filesize_formatted: "Audio", note: "Audio only" },
      ];
    }

    if (d.key === "empty") {
      v.hasBadge = false;
      v.isEmpty = true;
      v.statusText = "Paste any link from YouTube, Instagram, TikTok, Facebook, X, LinkedIn, and more.";
      v.statusColor = "#6B7280";
    } else if (phase === "unknown" || d.key === "unknown") {
      v.badgeText = "Unrecognised";
      v.badgeStyle = chip + "background: #FDE8E6; color: #B42318;";
      v.isNotice = true;
      v.noticeTint = "#FDE8E6";
      v.noticeInk = "#B42318";
      v.noticeTitle = "We could not recognise this link";
      v.noticeBody =
        "Check that it is a full link to a public post. SmartSplit supports YouTube, Instagram, TikTok, Facebook, X, LinkedIn, Reddit, Snapchat, Pinterest, Vimeo and Threads.";
      v.statusText = "This does not look like a link we support.";
      v.statusColor = "#B42318";
    } else if (phase === "unsupported" || !d.supported) {
      v.badgeText = d.name;
      v.badgeStyle = chip + "background: #EEF0F4; color: #374151;";
      v.isNotice = true;
      v.noticeTitle = d.name + " support is coming soon";
      v.noticeBody =
        "We spotted a " +
        d.name +
        " link, but downloads from " +
        d.name +
        " are not available yet. If you own the video, upload it to SmartSplit Studio.";
      v.statusText = d.name + " link detected. Not supported yet.";
      v.statusColor = "#9A4A0B";
    } else if (phase === "fetching") {
      v.badgeText = d.name;
      v.badgeStyle = chip + "background: #E7F6EE; color: #047857;";
      v.isFetching = true;
      v.statusText = d.name + " link detected. Fetching media options from API...";
      v.statusColor = "#047857";
    } else {
      v.badgeText = d.name;
      v.badgeCheck = true;
      v.badgeStyle = chip + "background: #E5F5EA; color: #15803D;";
      v.isReady = true;
      v.statusText = `${d.name} link verified. ${v.formats.length} download options ready.`;
      v.statusColor = "#15803D";
    }

    var samples = [
      ["YouTube", "https://youtu.be/dQw9WgXcQ"],
      ["Instagram", "https://www.instagram.com/reel/C9xY2abc/"],
      ["TikTok", "https://www.tiktok.com/@creator/video/7412093385"],
      ["Facebook", "https://www.facebook.com/watch/?v=123456789"],
      ["X (Twitter)", "https://x.com/creator/status/1234567890"],
      ["LinkedIn", "https://www.linkedin.com/posts/creator_video-123"],
    ];
    v.url = url;
    v.onUrl = function (e) {
      self.setUrl(e.target.value);
    };
    v.onPaste = async function () {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.readText) {
          var clipText = await navigator.clipboard.readText();
          if (clipText && clipText.trim()) {
            self.setUrl(clipText.trim());
            return;
          }
        }
      } catch (err) {
        // clipboard access denied
      }
      var fallback = window.prompt("Paste a link from YouTube, Instagram, TikTok, Facebook, etc.:");
      if (fallback) {
        self.setUrl(fallback.trim());
      }
    };
    v.onClear = function () {
      self.setUrl("");
    };
    v.samples = samples.map(function (s) {
      return {
        label: s[0],
        pick: function () {
          self.setUrl(s[1]);
        },
      };
    });
    return v;
  }

  render() {
    const v = this.renderVals() || {};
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
          <AppSidebar current="downloader" user={this.state.user} usage={this.state.usage} />

          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "40px 40px 64px" }}
          >
            <div
              style={{ maxWidth: "1120px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "28px" }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <h1
                  style={{
                    margin: "0",
                    fontFamily: "Manrope, sans-serif",
                    fontWeight: "800",
                    fontSize: "34px",
                    letterSpacing: "-0.03em",
                  }}
                >
                  {"Social Downloader"}
                </h1>{" "}
                <p style={{ margin: "0", color: "#4B5563" }}>
                  {"Paste a link to see the media that source makes available."}
                </p>
              </div>{" "}
              <form
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
                onSubmit={preventSubmit}
              >
                <label htmlFor="dl-url" style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                  {"Media link"}
                </label>{" "}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                  <div
                    style={{
                      flex: "1 1 320px",
                      minWidth: "0",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      minHeight: "52px",
                      boxSizing: "border-box",
                      padding: "0 14px",
                      borderRadius: "10px",
                      border: "1px solid #047857",
                      background: "#FFFFFF",
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#6B7280"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"></path>
                    </svg>{" "}
                    <input
                      id="dl-url"
                      type="url"
                      value={v.url}
                      onChange={v.onUrl}
                      placeholder="Paste a link from any social platform"
                      aria-describedby="dl-status"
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
                    {v.hasBadge ? (
                      <>
                        <span style={css(v.badgeStyle)}>
                          {v.badgeCheck ? (
                            <>
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M5 12l5 5 9-10"></path>
                              </svg>
                            </>
                          ) : null}
                          {v.badgeText}
                        </span>
                      </>
                    ) : null}
                  </div>{" "}
                  <button
                    type="button"
                    onClick={v.onPaste}
                    style={{
                      minHeight: "52px",
                      padding: "0 18px",
                      borderRadius: "10px",
                      border: "1px solid #CBD2DC",
                      background: "transparent",
                      color: "#111827",
                      fontWeight: "500",
                      cursor: "pointer",
                    }}
                  >
                    {"Paste"}
                  </button>{" "}
                  <button
                    type="button"
                    onClick={v.onClear}
                    style={{
                      minHeight: "52px",
                      padding: "0 18px",
                      borderRadius: "10px",
                      border: "0",
                      background: "transparent",
                      color: "#4B5563",
                      fontWeight: "500",
                      cursor: "pointer",
                    }}
                  >
                    {"Clear"}
                  </button>
                </div>{" "}
                <p
                  id="dl-status"
                  role="status"
                  style={css(
                    `margin: 0; font-size: 14px; font-weight: 500; color: ${v.statusColor}; display: flex; align-items: center; gap: 8px`,
                  )}
                >
                  {v.isFetching ? (
                    <>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        aria-hidden="true"
                        style={{ animation: "ss-spin 0.9s linear infinite" }}
                      >
                        <path d="M12 3a9 9 0 1 0 9 9"></path>
                      </svg>
                    </>
                  ) : null}
                  {v.statusText}
                </p>{" "}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    color: "#6B7280",
                  }}
                >
                  <span>{"Example links:"}</span>{" "}
                  {(v.samples || []).map((s, $index) => (
                    <React.Fragment key={$index}>
                      <button
                        type="button"
                        onClick={s.pick}
                        style={{
                          minHeight: "32px",
                          padding: "0 10px",
                          borderRadius: "999px",
                          border: "1px solid #E3E6EC",
                          background: "#F7F8F7",
                          color: "#374151",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                      >
                        {s.label}
                      </button>
                    </React.Fragment>
                  ))}
                </div>{" "}
                <p style={{ margin: "0", fontSize: "13px", color: "#6B7280" }}>
                  {"The platform is detected from the link as you paste. See the "}
                  <SmartLink href="/platforms">{"platform guide"}</SmartLink>
                  {". Only download media you own or have permission to use."}
                </p>
              </form>{" "}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
                {v.isFetching ? (
                  <>
                    <section
                      aria-label="Fetching media"
                      aria-busy="true"
                      style={{
                        flex: "999 1 520px",
                        minWidth: "0",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        borderRadius: "20px",
                        boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                        padding: "20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "16px",
                      }}
                    >
                      <div style={{ display: "flex", gap: "20px" }}>
                        <Skeleton width="132px" height="234px" borderRadius="10px" />
                        <div
                          style={{
                            flex: "1",
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                            paddingTop: "4px",
                          }}
                        >
                          <Skeleton width="90px" height="22px" borderRadius="999px" />
                          <Skeleton width="75%" height="24px" borderRadius="6px" />
                          <Skeleton width="45%" height="14px" borderRadius="6px" />
                        </div>
                      </div>{" "}
                      <Skeleton width="100%" height="44px" borderRadius="8px" />
                      <Skeleton width="100%" height="44px" borderRadius="8px" />
                      <Skeleton width="100%" height="44px" borderRadius="8px" />
                    </section>
                  </>
                ) : null}{" "}
                {v.isNotice ? (
                  <>
                    <section
                      aria-labelledby="notice-title"
                      style={{
                        flex: "999 1 520px",
                        minWidth: "0",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        borderRadius: "20px",
                        boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                        padding: "32px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "12px",
                      }}
                    >
                      <span
                        style={css(
                          `width: 48px; height: 48px; border-radius: 12px; background: ${v.noticeTint}; color: ${v.noticeInk}; display: flex; align-items: center; justify-content: center`,
                        )}
                      >
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"></path>
                        </svg>
                      </span>{" "}
                      <h2
                        id="notice-title"
                        style={{
                          margin: "0",
                          fontFamily: "Manrope, sans-serif",
                          fontWeight: "800",
                          letterSpacing: "-0.02em",
                          fontSize: "22px",
                        }}
                      >
                        {v.noticeTitle}
                      </h2>{" "}
                      <p style={{ margin: "0", color: "#4B5563", maxWidth: "520px" }}>{v.noticeBody}</p>{" "}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "8px" }}>
                        <SmartLink
                          href="SmartSplit.dc.html"
                          style={{
                            minHeight: "44px",
                            boxSizing: "border-box",
                            padding: "0 16px",
                            borderRadius: "10px",
                            background: "#047857",
                            color: "#FFFFFF",
                            boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                            textDecoration: "none",
                            fontWeight: "600",
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          {"Upload the video instead"}
                        </SmartLink>{" "}
                        <SmartLink
                          href="/platforms"
                          style={{
                            minHeight: "44px",
                            boxSizing: "border-box",
                            padding: "0 16px",
                            borderRadius: "10px",
                            border: "1px solid #CBD2DC",
                            color: "#111827",
                            textDecoration: "none",
                            fontWeight: "500",
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          {"See supported platforms"}
                        </SmartLink>
                      </div>
                    </section>
                  </>
                ) : null}{" "}
                {v.isEmpty ? (
                  <>
                    <section
                      aria-label="No link yet"
                      style={{
                        flex: "999 1 520px",
                        minWidth: "0",
                        border: "2px dashed #D5DAE2",
                        borderRadius: "16px",
                        padding: "48px 32px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "8px",
                        textAlign: "center",
                      }}
                    >
                      <p
                        style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontWeight: "700", fontSize: "20px" }}
                      >
                        {"Paste a link to get started"}
                      </p>{" "}
                      <p style={{ margin: "0", color: "#4B5563", maxWidth: "420px" }}>
                        {
                          "We recognise the platform straight away and list every format and quality it offers. No extra clicks."
                        }
                      </p>
                    </section>
                  </>
                ) : null}{" "}
                {v.isReady ? (
                  <>
                    <section
                      aria-labelledby="result-title"
                      style={{
                        flex: "999 1 520px",
                        minWidth: "0",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        borderRadius: "20px",
                        boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "20px",
                          padding: "20px",
                          borderBottom: "1px solid #ECEEF2",
                        }}
                      >
                        <div
                          style={{
                            flex: "0 0 132px",
                            height: "234px",
                            borderRadius: "10px",
                            background: "repeating-linear-gradient(135deg, #E6EAF0 0 12px, #EDF0F5 12px 24px)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            position: "relative",
                            overflow: "hidden",
                          }}
                        >
                          {v.thumbnail ? (
                            <img
                              src={v.thumbnail}
                              alt={v.resultTitle || "Thumbnail"}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: "block",
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : null}
                          <span
                            style={{
                              position: "absolute",
                              width: "44px",
                              height: "44px",
                              borderRadius: "22px",
                              background: "rgba(14,16,20,0.7)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              pointerEvents: "none",
                            }}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                              <path d="M7 4l13 8-13 8z"></path>
                            </svg>
                          </span>{" "}
                          {v.durationFormatted ? (
                            <span
                              style={{
                                position: "absolute",
                                right: "8px",
                                bottom: "8px",
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: "11px",
                                background: "rgba(14,16,20,0.8)",
                                color: "#FFFFFF",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              {v.durationFormatted}
                            </span>
                          ) : null}
                        </div>{" "}
                        <div
                          style={{
                            flex: "1 1 240px",
                            minWidth: "0",
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: "600",
                                padding: "4px 10px",
                                borderRadius: "999px",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {v.platformTag}
                            </span>{" "}
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: "600",
                                padding: "4px 10px",
                                borderRadius: "999px",
                                background: "#E5F5EA",
                                color: "#15803D",
                              }}
                            >
                              {v.platformFeature}
                            </span>
                          </div>{" "}
                          <h2
                            id="result-title"
                            style={{
                              margin: "0",
                              fontFamily: "Manrope, sans-serif",
                              fontWeight: "800",
                              letterSpacing: "-0.02em",
                              fontSize: "22px",
                              lineHeight: "1.25",
                            }}
                          >
                            {v.resultTitle}
                          </h2>{" "}
                          <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                            {v.resultCreator}
                          </p>{" "}
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "auto" }}>
                            <SmartLink
                              href={`/app/reaction?url=${encodeURIComponent(v.url)}&title=${encodeURIComponent(v.resultTitle || "")}`}
                              style={{
                                minHeight: "44px",
                                boxSizing: "border-box",
                                padding: "0 16px",
                                borderRadius: "10px",
                                border: "1px solid #047857",
                                background: "#E7F6EE",
                                color: "#047857",
                                textDecoration: "none",
                                fontWeight: "700",
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                              }}
                            >
                              <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <circle cx="12" cy="12" r="10"></circle>
                                <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                                <line x1="9" y1="9" x2="9.01" y2="9"></line>
                                <line x1="15" y1="9" x2="15.01" y2="9"></line>
                              </svg>
                              {"React to this video"}
                            </SmartLink>
                            <SmartLink
                              href={`/app/smartsplit?url=${encodeURIComponent(v.url)}`}
                              style={{
                                minHeight: "44px",
                                boxSizing: "border-box",
                                padding: "0 16px",
                                borderRadius: "10px",
                                border: "1px solid #CBD2DC",
                                color: "#111827",
                                textDecoration: "none",
                                fontWeight: "500",
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                              }}
                            >
                              <svg
                                width="16"
                                height="16"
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
                              {"Send to SmartSplit"}
                            </SmartLink>
                          </div>
                        </div>
                      </div>{" "}
                      {this.state.downloadStatus && (
                        <div
                          style={{
                            margin: "16px 20px 0",
                            padding: "12px 16px",
                            borderRadius: "10px",
                            background: this.state.downloadStatus.type === "error" ? "#FEF2F2" : "#ECFDF5",
                            border: `1px solid ${this.state.downloadStatus.type === "error" ? "#FCA5A5" : "#A7F3D0"}`,
                            color: this.state.downloadStatus.type === "error" ? "#991B1B" : "#065F46",
                            fontSize: "14px",
                            fontWeight: "500",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                          }}
                        >
                          <span>{this.state.downloadStatus.message}</span>
                          {this.state.downloadStatus.type === "success" && (
                            <SmartLink
                              href={this.state.downloadStatus.jobUuid ? `/app/jobs?highlight=${this.state.downloadStatus.jobUuid}&autodownload=1` : "/app/jobs"}
                              style={{
                                padding: "6px 12px",
                                borderRadius: "6px",
                                background: "#047857",
                                color: "#FFFFFF",
                                textDecoration: "none",
                                fontSize: "12px",
                                fontWeight: "600",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {"Track & Auto-Download →"}
                            </SmartLink>
                          )}
                        </div>
                      )}{" "}
                      <div style={{ overflowX: "auto" }}>
                        <table
                          style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", fontSize: "14px" }}
                        >
                          <caption
                            style={{
                              textAlign: "left",
                              padding: "16px 20px 8px",
                              fontWeight: "600",
                              fontSize: "14px",
                              color: "#374151",
                            }}
                          >
                            {"Available media"}
                          </caption>
                          <thead>
                            <tr
                              style={{
                                color: "#6B7280",
                                fontSize: "12px",
                                textTransform: "uppercase",
                                letterSpacing: "0.06em",
                              }}
                            >
                              <th scope="col" style={{ textAlign: "left", padding: "10px 20px", fontWeight: "600" }}>
                                {"Format"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "10px 12px", fontWeight: "600" }}>
                                {"Quality"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "10px 12px", fontWeight: "600" }}>
                                {"Size"}
                              </th>
                              <th scope="col" style={{ textAlign: "left", padding: "10px 12px", fontWeight: "600" }}>
                                {"Notes"}
                              </th>
                              <th scope="col" style={{ textAlign: "right", padding: "10px 20px", fontWeight: "600" }}>
                                <span
                                  style={{
                                    position: "absolute",
                                    width: "1px",
                                    height: "1px",
                                    overflow: "hidden",
                                    clip: "rect(0 0 0 0)",
                                  }}
                                >
                                  {"Action"}
                                </span>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(v.formats || []).map((fmt, $index) => {
                              const isRec = Boolean(fmt.is_recommended);
                              return (
                                <tr
                                  key={fmt.format_id || $index}
                                  style={{
                                    borderTop: "1px solid #ECEEF2",
                                    background: isRec ? "#F1FAF5" : "transparent",
                                  }}
                                >
                                  <td style={{ padding: "14px 20px", fontWeight: "600" }}>
                                    {(fmt.ext || "MP4").toUpperCase()}
                                  </td>
                                  <td style={{ padding: "14px 12px" }}>
                                    {fmt.quality || fmt.resolution || "HD"}
                                  </td>
                                  <td
                                    style={{
                                      padding: "14px 12px",
                                      fontFamily: "'JetBrains Mono', monospace",
                                      color: "#374151",
                                    }}
                                  >
                                    {fmt.filesize_formatted || (fmt.filesize ? `${(fmt.filesize / 1048576).toFixed(1)} MB` : "—")}
                                  </td>
                                  <td style={{ padding: "14px 12px" }}>
                                    <span style={{ color: isRec ? "#15803D" : "#4B5563" }}>
                                      {fmt.note || (isRec ? "Best quality" : "Standard stream")}
                                    </span>
                                  </td>
                                  <td style={{ padding: "14px 20px", textAlign: "right" }}>
                                    <button
                                      type="button"
                                      disabled={this.state.downloading}
                                      onClick={() => this.handleDownload(fmt.format_id)}
                                      style={{
                                        minHeight: "40px",
                                        padding: "0 16px",
                                        borderRadius: "8px",
                                        border: isRec ? "0" : "1px solid #CBD2DC",
                                        background: isRec ? "#047857" : "transparent",
                                        color: isRec ? "#FFFFFF" : "#111827",
                                        boxShadow: isRec
                                          ? "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)"
                                          : "none",
                                        fontWeight: isRec ? "600" : "500",
                                        cursor: this.state.downloading ? "not-allowed" : "pointer",
                                        opacity: this.state.downloading ? 0.7 : 1,
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                      }}
                                    >
                                      <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
                                      </svg>
                                      {this.state.downloading ? "Starting..." : "Download"}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </>
                ) : null}{" "}
                <aside
                  aria-labelledby="recent-title"
                  style={{
                    flex: "1 1 300px",
                    minWidth: "0",
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2
                      id="recent-title"
                      style={{
                        margin: "0",
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: "800",
                        letterSpacing: "-0.02em",
                        fontSize: "18px",
                      }}
                    >
                      {"Recent downloads"}
                    </h2>{" "}
                    <SmartLink href="/app/jobs" style={{ fontSize: "13px" }}>
                      {"View all"}
                    </SmartLink>
                  </div>{" "}
                  {this.state.loadingRecent ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "6px 0" }}>
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} style={{ display: "flex", gap: "12px", alignItems: "center", padding: "8px 0" }}>
                          <Skeleton width="44px" height="44px" borderRadius="8px" />
                          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                            <Skeleton width="70%" height="14px" />
                            <Skeleton width="40%" height="11px" />
                          </div>
                          <Skeleton width="40px" height="20px" borderRadius="6px" />
                        </div>
                      ))}
                    </div>
                  ) : (!this.state.recentDownloads || this.state.recentDownloads.length === 0) ? (
                    <EmptyState
                      compact
                      type="downloads"
                      title="No recent downloads"
                      description="Paste a video link above to fetch, inspect, and download."
                    />
                  ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        margin: "0",
                        padding: "0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                      }}
                    >
                      {this.state.recentDownloads.slice(0, 5).map((item, idx) => {
                        const title = item.title || item.original_filename || item.name || "Downloaded Media";
                        const platform = item.platform || "Video";
                        const size = item.formatted_size || (item.size_bytes ? `${(item.size_bytes / 1048576).toFixed(1)} MB` : "MP4");
                        const isReady = item.status === "completed" || item.status === "ready" || !item.status;
                        const isFailed = item.status === "failed";
                        return (
                          <li
                            key={item.id || idx}
                            style={{
                              display: "flex",
                              gap: "12px",
                              alignItems: "center",
                              padding: "10px 0",
                              borderBottom: idx < 4 ? "1px solid #ECEEF2" : "0",
                            }}
                          >
                            <div
                              style={{
                                flex: "0 0 40px",
                                height: "56px",
                                borderRadius: "6px",
                                background: "#EDF0F5",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#047857",
                                fontWeight: "700",
                                fontSize: "11px",
                                overflow: "hidden",
                                position: "relative",
                              }}
                            >
                              {item.thumbnail_url ? (
                                <img
                                  src={item.thumbnail_url}
                                  alt=""
                                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              ) : null}
                              <span>{(platform[0] || "V").toUpperCase()}</span>
                            </div>{" "}
                            <div style={{ flex: "1", minWidth: "0" }}>
                              <p
                                style={{
                                  margin: "0",
                                  fontSize: "14px",
                                  fontWeight: "500",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {title}
                              </p>
                              <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                                {`${platform} · ${size}`}
                              </p>
                            </div>{" "}
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              {item.download_url && isReady && (
                                <a
                                  href={item.download_url}
                                  download
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: "6px",
                                    background: "#047857",
                                    color: "#FFFFFF",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    textDecoration: "none",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    boxShadow: "0 1px 2px rgba(6,95,70,0.2)",
                                    whiteSpace: "nowrap",
                                  }}
                                  title="Download video"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="7 10 12 15 17 10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                  </svg>
                                  {"Download"}
                                </a>
                              )}
                              <span
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "12px",
                                  color: isFailed ? "#B42318" : (isReady ? "#15803D" : "#D97706"),
                                  fontWeight: "600",
                                }}
                              >
                                {isReady ? (
                                  <>
                                    <svg
                                      width="14"
                                      height="14"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="M5 12l5 5 9-10"></path>
                                    </svg>
                                    {"Ready"}
                                  </>
                                ) : isFailed ? (
                                  "Failed"
                                ) : (
                                  "Processing"
                                )}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}{" "}
                  <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                    {"Files are deleted automatically after " +
                      getSetting("retention_free_clip_days", 7) +
                      " days on the Free plan."}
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
