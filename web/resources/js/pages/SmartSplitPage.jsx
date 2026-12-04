import React from "react";
import AppSidebar from "../components/AppSidebar.jsx";
import SmartLink from "../components/SmartLink.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { Skeleton, SkeletonText } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api } from "../lib/api.js";

function fmtTime(sec) {
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  var pad = function (n) {
    return String(n).padStart(2, "0");
  };
  return (h > 0 ? pad(h) + ":" : "") + pad(m) + ":" + pad(s);
}

/* SmartSplit - Studio */
export default class SmartSplitPage extends React.Component {
  constructor(props) {
    super(props);
    this.fileInputRef = React.createRef();
    this.logoFrameRef = React.createRef();
    this.state = {
      sourceAsset: null,
      loadingSource: true,
      mode: "fixed",
      dur: 60,
      snapToPause: true,
      frame: "original",
      uploading: false,
      splitting: false,
      error: null,
      usage: null,
      user: api.auth.getUser(),
      logoRegions: [],
      logoDraft: null,
      rightsConfirmed: false,
      preparingFrame: false,
      autoCaptions: false,
      format: "mp4_720p",
      formatDisplay: "MP4 (H.264) · 720p",
    };
  }

  componentDidMount() {
    api.auth?.me?.().then((user) => this.setState({ user })).catch(() => {});
    api.jobs?.usage?.().then((usage) => this.setState({ usage })).catch(() => {});
    this.loadInitialSource();
  }

  loadInitialSource = async () => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const sourceUrl = params?.get("url");
    if (sourceUrl) {
      await this.loadSourceFromUrl(sourceUrl);
      return;
    }

    try {
      const res = await api.media.recent();
      const assets = res.recent_downloads || [];
      if (assets.length > 0) {
        let selected = assets[0];
        const assetId = params?.get("source_asset_id");
        if (assetId) {
          const found = assets.find((a) => String(a.id) === String(assetId));
          if (found) selected = found;
        }
        if (selected && !selected.thumbnail_url && selected.uuid) {
          selected.thumbnail_url = `/api/assets/${selected.uuid}/thumbnail`;
        }
        this.setState({ sourceAsset: selected, loadingSource: false });
      } else {
        this.setState({ loadingSource: false });
      }
    } catch (e) {
      this.setState({ loadingSource: false });
    }
  };

  // A link sent from the downloader: show its details now, download it when the split starts.
  loadSourceFromUrl = async (url) => {
    try {
      const info = await api.media.inspect({ url });
      const platform = info.platform ? info.platform.charAt(0).toUpperCase() + info.platform.slice(1) : null;
      this.setState({
        sourceAsset: {
          id: null,
          source_url: url,
          title: info.title,
          duration: info.duration || 0,
          thumbnail_url: info.thumbnail_url || null,
          size_human: [platform, info.resolution].filter(Boolean).join(" · ") || "Link",
        },
        loadingSource: false,
      });
    } catch (err) {
      this.setState({
        loadingSource: false,
        error: err.message || "Could not read that link. Check it is a public video.",
      });
    }
  };

  downloadSource = async (url) => {
    const title = this.state.sourceAsset?.title || null;
    const res = await api.media.download({ url, format_id: "720p", title });
    const uuid = res.job?.uuid;
    if (!uuid) throw new Error("Could not start the download.");

    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const { job } = await api.jobs.get(uuid);
      this.setState({ downloadProgress: job.progress || 0 });
      if (job.status === "completed") {
        if (!job.output?.asset_id) throw new Error("The download finished without a file.");
        return { id: job.output.asset_id, uuid: job.output.asset_uuid };
      }
      if (job.status === "failed" || job.status === "cancelled") {
        throw new Error(job.error_message || "The download failed. Try again.");
      }
    }
  };

  withAssetThumbnail = (source, asset) => ({
    ...source,
    id: asset.id,
    uuid: asset.uuid,
    thumbnail_url: asset.uuid ? `/api/assets/${asset.uuid}/thumbnail` : source.thumbnail_url,
  });

  // Logo boxes are drawn on a frame from the video file itself, so a pasted link is downloaded first
  prepareLogoFrame = async () => {
    const source = this.state.sourceAsset;
    if (!source?.source_url || source.uuid) return;
    this.setState({ preparingFrame: true, error: null });
    try {
      const asset = await this.downloadSource(source.source_url);
      this.setState({ sourceAsset: this.withAssetThumbnail(source, asset), preparingFrame: false, downloadProgress: null });
    } catch (err) {
      this.setState({ preparingFrame: false, downloadProgress: null, error: err.message || "Could not get the video. Try again." });
    }
  };

  logoPoint = (e) => {
    const rect = this.logoFrameRef.current.getBoundingClientRect();
    const clamp = (n) => Math.min(1, Math.max(0, n));
    return { x: clamp((e.clientX - rect.left) / rect.width), y: clamp((e.clientY - rect.top) / rect.height) };
  };

  onLogoPointerDown = (e) => {
    if (this.state.logoRegions.length >= 4) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = this.logoPoint(e);
    this.setState({ logoDraft: { sx: p.x, sy: p.y, x: p.x, y: p.y, w: 0, h: 0 } });
  };

  onLogoPointerMove = (e) => {
    const d = this.state.logoDraft;
    if (!d) return;
    const p = this.logoPoint(e);
    this.setState({
      logoDraft: { ...d, x: Math.min(d.sx, p.x), y: Math.min(d.sy, p.y), w: Math.abs(p.x - d.sx), h: Math.abs(p.y - d.sy) },
    });
  };

  onLogoPointerUp = () => {
    const d = this.state.logoDraft;
    if (!d) return;
    const round = (n) => Math.round(n * 10000) / 10000;
    const regions = d.w > 0.01 && d.h > 0.01
      ? [...this.state.logoRegions, { x: round(d.x), y: round(d.y), w: round(d.w), h: round(d.h) }]
      : this.state.logoRegions;
    this.setState({ logoDraft: null, logoRegions: regions });
  };

  removeLogoRegion = (index) => {
    this.setState({ logoRegions: this.state.logoRegions.filter((_, i) => i !== index) });
  };

  renderLogoSection() {
    const plan = this.state.usage?.plan;
    const allowed = Boolean(plan?.logo_removal_allowed);
    const source = this.state.sourceAsset;
    const card = {
      background: "#FFFFFF",
      border: "1px solid #EBEDF1",
      borderRadius: "16px",
      padding: "20px 24px",
      display: "flex",
      flexDirection: "column",
      gap: "14px",
    };
    const heading = (
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <h2 style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontWeight: "800", fontSize: "18px" }}>
          {"Remove logos"}
        </h2>
        <span style={{ fontSize: "12px", fontWeight: "700", padding: "3px 10px", borderRadius: "999px", background: "#E7F6EE", color: "#047857" }}>
          {"Premium"}
        </span>
      </div>
    );

    if (!plan) return null;

    if (!allowed) {
      return (
        <section aria-label="Remove logos" style={card}>
          {heading}
          <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
            {"Blur out logos and watermarks on videos you own. "}
            {plan.clip_watermark ? "Clips on the Free plan carry a small SmartSplit mark in the corner. " : ""}
            <SmartLink href="/pricing" style={{ color: "#047857", fontWeight: "600" }}>
              {"Upgrade to Premium"}
            </SmartLink>
          </p>
        </section>
      );
    }

    if (!source) return null;

    if (!source.uuid) {
      return (
        <section aria-label="Remove logos" style={card}>
          {heading}
          <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
            {"To mark logos we need the video first. This uses one download."}
          </p>
          <div>
            <button
              type="button"
              onClick={this.prepareLogoFrame}
              disabled={this.state.preparingFrame}
              style={{ minHeight: "44px", padding: "0 16px", borderRadius: "10px", border: "1px solid #CBD2DC", background: "#FFFFFF", fontWeight: "600", cursor: this.state.preparingFrame ? "not-allowed" : "pointer" }}
            >
              {this.state.preparingFrame ? `Getting the video... ${this.state.downloadProgress || 0}%` : "Mark logos"}
            </button>
          </div>
        </section>
      );
    }

    const regions = this.state.logoRegions;
    const boxes = this.state.logoDraft ? [...regions, this.state.logoDraft] : regions;
    const pct = (n) => `${n * 100}%`;

    return (
      <section aria-label="Remove logos" style={card}>
        {heading}
        <p style={{ margin: "0", fontSize: "14px", color: "#4B5563" }}>
          {"Drag a box over each logo or watermark, up to 4. We blend that area out of every clip."}
        </p>
        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "flex-start" }}>
          <div
            ref={this.logoFrameRef}
            onPointerDown={this.onLogoPointerDown}
            onPointerMove={this.onLogoPointerMove}
            onPointerUp={this.onLogoPointerUp}
            style={{ position: "relative", display: "inline-block", lineHeight: "0", cursor: "crosshair", touchAction: "none", userSelect: "none", borderRadius: "8px", overflow: "hidden" }}
          >
            <img
              src={`/api/assets/${source.uuid}/thumbnail`}
              alt="Frame from your video"
              draggable={false}
              style={{ display: "block", maxHeight: "360px", maxWidth: "100%", width: "auto" }}
            />
            {boxes.map((b, i) => (
              <div
                key={i}
                style={{ position: "absolute", left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h), border: "2px solid #E8731A", background: "rgba(232,115,26,0.18)", boxSizing: "border-box", pointerEvents: "none" }}
              />
            ))}
          </div>
          <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {regions.length === 0 ? (
              <p style={{ margin: "0", fontSize: "13px", color: "#6B7280" }}>{"No logos marked yet. Drag a box over any watermark on the video."}</p>
            ) : (
              <>
                <p style={{ margin: "0", fontSize: "12px", color: "#047857", fontWeight: "600" }}>
                  {"✓ Logo marked — it will be blended out when splitting."}
                </p>
                {regions.map((r, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px", background: "#F9FAFB", padding: "4px 8px", borderRadius: "6px" }}>
                    <span>{`Box ${i + 1}`}</span>
                    <button type="button" onClick={() => this.removeLogoRegion(i)} title="Delete this selection box" style={{ minHeight: "30px", border: "0", background: "transparent", color: "#B42318", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                      {"Delete box"}
                    </button>
                  </div>
                ))}
              </>
            )}
            {regions.length > 0 ? (
              <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "13px", color: "#374151" }}>
                <input
                  type="checkbox"
                  checked={this.state.rightsConfirmed}
                  onChange={(e) => this.setState({ rightsConfirmed: e.target.checked })}
                  style={{ marginTop: "2px" }}
                />
                {"I own this video or have permission to edit it, including its logos."}
              </label>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    this.setState({ uploading: true, error: null });
    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await api.uploads.upload(formData);
      this.setState({
        uploading: false,
        logoRegions: [],
        rightsConfirmed: false,
        sourceAsset: {
          id: res.asset.id,
          uuid: res.asset.uuid,
          title: res.asset.title || file.name,
          duration: res.asset.duration || 120,
          resolution: `${res.asset.width || 1920} × ${res.asset.height || 1080}`,
          size_human: res.asset.size_human,
          thumbnail_url: res.asset.thumbnail_url || (res.asset.uuid ? `/api/assets/${res.asset.uuid}/thumbnail` : null),
        },
        error: null,
      });
    } catch (err) {
      this.setState({ uploading: false, error: err.message || "Failed to upload video." });
    }
  };

  handleStartSplit = async () => {
    this.setState({ splitting: true, error: null });
    try {
      const source = this.state.sourceAsset;
      let assetId = source?.id;
      if (!assetId && source?.source_url) {
        const asset = await this.downloadSource(source.source_url);
        assetId = asset.id;
        this.setState({ sourceAsset: this.withAssetThumbnail(source, asset), downloadProgress: null });
      }
      if (!assetId) {
        throw new Error("Choose a video first.");
      }
      const regions = this.state.logoRegions;
      if (regions.length > 0 && !this.state.rightsConfirmed) {
        throw new Error("Confirm you own this video or have permission to edit it before removing logos.");
      }
      await api.splits.create({
        source_asset_id: assetId,
        mode: this.state.mode || "fixed",
        clip_length: this.state.dur || 60,
        snap_to_pause: Boolean(this.state.snapToPause),
        keep_last_short: true,
        frame: this.state.frame || "original",
        format: this.state.format || "mp4_720p",
        ...(regions.length > 0 ? { logo_regions: regions, rights_confirmed: true } : {}),
        auto_captions: Boolean(this.state.autoCaptions && this.state.usage?.plan?.auto_captions_available),
      });

      window.location.href = "/app/jobs";
    } catch (err) {
      this.setState({ splitting: false, downloadProgress: null, error: err.message || "Could not start split job." });
    }
  };

  renderVals() {
    var self = this;
    var total = Math.max(0, Math.round(this.state.sourceAsset?.duration || 0));
    var mode = this.state.mode || "fixed";
    var dur = this.state.dur || 60;
    var isFixed = mode === "fixed";
    var cardBase =
      "display: flex; flex-direction: column; align-items: flex-start; gap: 4px; text-align: left; padding: 16px; border-radius: 12px; cursor: pointer; min-height: 88px; ";
    var on = cardBase + "background: #E7F6EE; border: 2px solid #047857;";
    var off = cardBase + "background: #FFFFFF; border: 2px solid #E3E6EC;";
    var pillBase =
      "min-height: 44px; padding: 0 18px; border-radius: 10px; font-family: JetBrains Mono, monospace; font-size: 14px; cursor: pointer; ";
    var durations = [15, 30, 60, 90].map(function (d) {
      return {
        label: d + "s",
        pressed: d === dur,
        style:
          pillBase +
          (d === dur
            ? "background: #047857; color: #FFFFFF; box-shadow: 0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18); border: 1px solid #047857; font-weight: 600;"
            : "background: transparent; color: #111827; border: 1px solid #CBD2DC;"),
        pick: function () {
          self.setState({ dur: d });
        },
      };
    });
    var clips = total > 0 ? Math.ceil(total / dur) : 0;
    var last = total - (clips - 1) * dur;
    var segments = [];
    for (var i = 0; i < clips; i++) {
      var w = ((i === clips - 1 ? last : dur) / total) * 100;
      segments.push({
        style:
          "flex: 0 0 " +
          w +
          "%; box-sizing: border-box; border-right: 1px solid #FFFFFF; background: " +
          (i % 2 ? "#C3EAD6" : "#9DDCBD") +
          ";",
      });
    }
    var pts = [
      [4, "s"],
      [11, "p"],
      [19, "s"],
      [26, "p"],
      [35, "p"],
      [43, "s"],
      [52, "p"],
      [61, "s"],
      [70, "p"],
      [79, "s"],
      [87, "p"],
      [95, "s"],
    ];
    var markers = pts.map(function (p) {
      return {
        style:
          "position: absolute; top: 0; bottom: 0; left: " +
          p[0] +
          "%; width: 3px; border-radius: 2px; background: " +
          (p[1] === "s" ? "#047857" : "#E8731A") +
          ";",
      };
    });
    return {
      isFixed: isFixed,
      isSmart: !isFixed,
      fixedCard: isFixed ? on : off,
      smartCard: isFixed ? off : on,
      pickFixed: function () {
        self.setState({ mode: "fixed" });
      },
      pickSmart: function () {
        self.setState({ mode: "smart" });
      },
      durations: durations,
      segments: segments,
      lastLen: last + "s",
      timelineLabel: clips + " equal segments across the video",
      markers: markers,
      summary: isFixed ? clips + (clips === 1 ? " clip" : " clips") : "Up to 12 clips",
      totalLabel: fmtTime(total),
      ticks: [0, 0.25, 0.5, 0.75, 1].map(function (f) {
        return fmtTime(Math.round(total * f));
      }),
      summaryNote: isFixed ? dur + "s each, last clip " + last + "s" : "Between 20s and 90s, cut at scenes and pauses",
    };
  }

  render() {
    const v = this.renderVals() || {};
    const thumbUrl = this.state.sourceAsset?.thumbnail_url || (this.state.sourceAsset?.uuid ? `/api/assets/${this.state.sourceAsset.uuid}/thumbnail` : null);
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
          <AppSidebar current="smartsplit" user={this.state.user} usage={this.state.usage} />
{" "}
          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "40px 40px 64px" }}
          >
            <div
              style={{ maxWidth: "1120px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  gap: "16px",
                }}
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
                    {"SmartSplit Studio"}
                  </h1>{" "}
                  <p style={{ margin: "0", color: "#4B5563" }}>{"Turn one long video into clips ready to post."}</p>
                </div>{" "}
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    type="file"
                    ref={this.fileInputRef}
                    onChange={this.handleFileUpload}
                    accept="video/mp4,video/quicktime,video/webm"
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    disabled={this.state.uploading}
                    onClick={() => this.fileInputRef.current?.click()}
                    style={{
                      minHeight: "44px",
                      padding: "0 16px",
                      borderRadius: "10px",
                      border: "1px solid #CBD2DC",
                      background: "transparent",
                      color: "#111827",
                      fontWeight: "500",
                      cursor: this.state.uploading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      opacity: this.state.uploading ? 0.7 : 1,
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
                      <path d="M12 20V9M7 14l5-5 5 5M5 4h14"></path>
                    </svg>
                    {this.state.uploading ? "Uploading video..." : "Upload video"}
                  </button>{" "}
                  <SmartLink
                    href="/app/downloader"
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
                    {"From downloads"}
                  </SmartLink>
                </div>
              </div>{" "}
              {this.state.error && (
                <div
                  style={{
                    padding: "12px 18px",
                    borderRadius: "12px",
                    background: "#FEF2F2",
                    border: "1px solid #FCA5A5",
                    color: "#991B1B",
                    fontSize: "14px",
                    fontWeight: "500",
                  }}
                >
                  {this.state.error}
                </div>
              )}
              <section
                aria-label="Source video"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #EBEDF1",
                  borderRadius: "20px",
                  boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                  padding: "16px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "16px",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    flex: "0 0 160px",
                    height: "90px",
                    borderRadius: "8px",
                    background: "repeating-linear-gradient(135deg, #E6EAF0 0 12px, #EDF0F5 12px 24px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={this.state.sourceAsset?.title || "Video preview"}
                      referrerPolicy="no-referrer"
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
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      background: thumbUrl ? "rgba(14, 16, 20, 0.65)" : "transparent",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      pointerEvents: "none",
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                      <path d="M7 4l13 8-13 8z"></path>
                    </svg>
                  </span>
                </div>{" "}
                <div style={{ flex: "1 1 240px", minWidth: "0" }}>
                  {this.state.loadingSource ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <Skeleton width="65%" height="16px" />
                      <Skeleton width="45%" height="13px" />
                    </div>
                  ) : this.state.sourceAsset ? (
                    <>
                      <p style={{ margin: "0", fontWeight: "600", fontSize: "16px" }}>
                        {this.state.sourceAsset.title || this.state.sourceAsset.original_filename || "Video asset"}
                      </p>
                      <p
                        style={{
                          margin: "0",
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: "13px",
                          color: "#4B5563",
                        }}
                      >
                        {`${Math.floor((this.state.sourceAsset.duration || 0) / 60)}m ${Math.floor((this.state.sourceAsset.duration || 0) % 60)}s · ${this.state.sourceAsset.size_human || "Ready"}`}
                      </p>
                    </>
                  ) : (
                    <>
                      <p style={{ margin: "0", fontWeight: "600", fontSize: "16px" }}>
                        {"No video selected"}
                      </p>
                      <p style={{ margin: "0", fontSize: "13px", color: "#6B7280" }}>
                        {"Upload a file or choose from your downloads"}
                      </p>
                    </>
                  )}
                </div>{" "}
                <button
                  type="button"
                  onClick={() => this.fileInputRef.current?.click()}
                  style={{
                    minHeight: "44px",
                    padding: "0 14px",
                    borderRadius: "10px",
                    border: "0",
                    background: "transparent",
                    color: "#047857",
                    fontWeight: "500",
                    cursor: "pointer",
                  }}
                >
                  {"Change source"}
                </button>
              </section>{" "}
              {this.renderLogoSection()}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
                <section
                  aria-labelledby="split-title"
                  style={{
                    flex: "999 1 560px",
                    minWidth: "0",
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
                  <h2
                    id="split-title"
                    style={{
                      margin: "0",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: "800",
                      letterSpacing: "-0.02em",
                      fontSize: "20px",
                    }}
                  >
                    {"How should we split it?"}
                  </h2>{" "}
                  <div
                    role="radiogroup"
                    aria-label="Split mode"
                    style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "12px" }}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={v.isFixed}
                      onClick={v.pickFixed}
                      style={css(v.fixedCard)}
                    >
                      <span
                        style={{
                          fontFamily: "Manrope, sans-serif",
                          fontWeight: "600",
                          fontSize: "17px",
                          color: "#111827",
                        }}
                      >
                        {"Fixed duration"}
                      </span>{" "}
                      <span style={{ fontSize: "13px", color: "#4B5563" }}>
                        {"Equal clips of a length you choose."}
                      </span>
                    </button>{" "}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={v.isSmart}
                      onClick={v.pickSmart}
                      style={css(v.smartCard)}
                    >
                      <span
                        style={{
                          fontFamily: "Manrope, sans-serif",
                          fontWeight: "600",
                          fontSize: "17px",
                          color: "#111827",
                        }}
                      >
                        {"Smart highlights"}
                      </span>{" "}
                      <span style={{ fontSize: "13px", color: "#4B5563" }}>
                        {"Cut points suggested from scene changes and pauses."}
                      </span>
                    </button>
                  </div>{" "}
                  {v.isFixed ? (
                    <>
                      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                          <p
                            id="dur-label"
                            style={{ margin: "0", fontSize: "13px", fontWeight: "600", color: "#374151" }}
                          >
                            {"Clip length"}
                          </p>{" "}
                          <div
                            role="group"
                            aria-labelledby="dur-label"
                            style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                          >
                            {(v.durations || []).map((d, $index) => (
                              <React.Fragment key={$index}>
                                <button type="button" aria-pressed={d.pressed} onClick={d.pick} style={css(d.style)}>
                                  {d.label}
                                </button>
                              </React.Fragment>
                            ))}{" "}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                minHeight: "44px",
                                padding: "0 12px",
                                borderRadius: "10px",
                                border: "1px dashed #CBD2DC",
                              }}
                            >
                              <label htmlFor="custom-dur" style={{ fontSize: "14px", color: "#4B5563" }}>
                                {"Custom"}
                              </label>{" "}
                              <input
                                id="custom-dur"
                                type="number"
                                placeholder="45"
                                style={{
                                  width: "56px",
                                  border: "0",
                                  background: "transparent",
                                  color: "#111827",
                                  fontFamily: "'JetBrains Mono', monospace",
                                  outline: "none",
                                }}
                              />{" "}
                              <span style={{ fontSize: "13px", color: "#6B7280" }}>{"sec"}</span>
                            </div>
                          </div>
                        </div>{" "}
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "14px",
                              minHeight: "32px",
                            }}
                          >
                            <input type="checkbox" defaultChecked={true} />
                            {"Keep the last, shorter clip ("}
                            {v.lastLen}
                            {")"}
                          </label>{" "}
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "14px",
                              minHeight: "32px",
                            }}
                          >
                            <input type="checkbox" defaultChecked={true} />
                            {"Snap each cut to the nearest pause (up to 3s)"}
                          </label>
                        </div>
                      </div>
                    </>
                  ) : null}{" "}
                  {v.isSmart ? (
                    <>
                      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                        <fieldset
                          style={{
                            border: "0",
                            margin: "0",
                            padding: "0",
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
                          <legend
                            style={{
                              fontSize: "13px",
                              fontWeight: "600",
                              color: "#374151",
                              padding: "0",
                              marginBottom: "10px",
                            }}
                          >
                            {"Signals to use"}
                          </legend>{" "}
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "14px",
                              minHeight: "32px",
                            }}
                          >
                            <input type="checkbox" defaultChecked={true} />
                            <span
                              style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#047857" }}
                            ></span>
                            {"Scene changes"}
                          </label>{" "}
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "14px",
                              minHeight: "32px",
                            }}
                          >
                            <input type="checkbox" defaultChecked={true} />
                            <span
                              style={{ width: "10px", height: "10px", borderRadius: "2px", background: "#E8731A" }}
                            ></span>
                            {"Silence and pauses"}
                          </label>{" "}
                          <label
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              fontSize: "14px",
                              minHeight: "32px",
                              color: "#6B7280",
                            }}
                          >
                            <input type="checkbox" disabled={true} />
                            {"Speech analysis with AI"}
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                background: "#EEF0F4",
                                color: "#374151",
                              }}
                            >
                              {"Coming later"}
                            </span>
                          </label>
                        </fieldset>{" "}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label htmlFor="min-len" style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                              {"Shortest clip"}
                            </label>
                            <input
                              id="min-len"
                              type="text"
                              defaultValue="20s"
                              style={{
                                width: "120px",
                                minHeight: "44px",
                                boxSizing: "border-box",
                                padding: "0 12px",
                                borderRadius: "10px",
                                border: "1px solid #E3E6EC",
                                background: "#F7F8F7",
                                color: "#111827",
                                fontFamily: "'JetBrains Mono', monospace",
                              }}
                            />
                          </div>{" "}
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label htmlFor="max-len" style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                              {"Longest clip"}
                            </label>
                            <input
                              id="max-len"
                              type="text"
                              defaultValue="90s"
                              style={{
                                width: "120px",
                                minHeight: "44px",
                                boxSizing: "border-box",
                                padding: "0 12px",
                                borderRadius: "10px",
                                border: "1px solid #E3E6EC",
                                background: "#F7F8F7",
                                color: "#111827",
                                fontFamily: "'JetBrains Mono', monospace",
                              }}
                            />
                          </div>{" "}
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label
                              htmlFor="max-clips"
                              style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}
                            >
                              {"Suggest up to"}
                            </label>
                            <SearchableSelect
                              id="max-clips"
                              defaultValue="12 clips"
                              options={[
                                { value: "12 clips", label: "12 clips" },
                                { value: "24 clips", label: "24 clips" },
                                { value: "All found", label: "All found" },
                              ]}
                              style={{
                                width: "140px",
                                minHeight: "44px",
                                background: "#F7F8F7",
                                border: "1px solid #E3E6EC",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  ) : null}{" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                      <span style={{ fontWeight: "600", color: "#374151" }}>{"Preview of cut points"}</span>{" "}
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", color: "#4B5563" }}>
                        {`00:00 - ${v.totalLabel}`}
                      </span>
                    </div>{" "}
                    {v.isFixed ? (
                      <>
                        <div
                          role="img"
                          aria-label={v.timelineLabel}
                          style={{
                            height: "56px",
                            borderRadius: "10px",
                            background: "#E6EAF0",
                            display: "flex",
                            overflow: "hidden",
                          }}
                        >
                          {(v.segments || []).map((s, $index) => (
                            <React.Fragment key={$index}>
                              <div style={css(s.style)}></div>
                            </React.Fragment>
                          ))}
                        </div>
                      </>
                    ) : null}{" "}
                    {v.isSmart ? (
                      <>
                        <div
                          role="img"
                          aria-label="Twelve suggested cut points across the video"
                          style={{
                            height: "56px",
                            borderRadius: "10px",
                            background: "#E6EAF0",
                            position: "relative",
                            overflow: "hidden",
                          }}
                        >
                          {(v.markers || []).map((m, $index) => (
                            <React.Fragment key={$index}>
                              <div style={css(m.style)}></div>
                            </React.Fragment>
                          ))}
                        </div>
                      </>
                    ) : null}{" "}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: "11px",
                        color: "#6B7280",
                      }}
                    >
                      {(v.ticks || []).map((t, $index) => (
                        <span key={$index}>{t}</span>
                      ))}
                    </div>
                  </div>
                </section>{" "}
                <aside
                  aria-labelledby="out-title"
                  style={{
                    flex: "1 1 300px",
                    minWidth: "0",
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
                  <h2
                    id="out-title"
                    style={{
                      margin: "0",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: "800",
                      letterSpacing: "-0.02em",
                      fontSize: "20px",
                    }}
                  >
                    {"Output"}
                  </h2>{" "}
                  <div
                    style={{
                      background: "#FFFFFF",
                      borderRadius: "12px",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"You will get"}</p>{" "}
                    <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "32px", fontWeight: "700" }}>
                      {v.summary}
                    </p>{" "}
                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{v.summaryNote}</p>
                  </div>{" "}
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
                        fontSize: "13px",
                        fontWeight: "600",
                        color: "#374151",
                        padding: "0",
                        marginBottom: "8px",
                      }}
                    >
                      {"Frame"}
                    </legend>{" "}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        minHeight: "36px",
                        fontSize: "14px",
                      }}
                    >
                      <input type="radio" name="aspect" defaultChecked={true} />
                      {"Original (16:9)"}
                    </label>{" "}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        minHeight: "36px",
                        fontSize: "14px",
                      }}
                    >
                      <input type="radio" name="aspect" />
                      {"Vertical 9:16, centre crop"}
                    </label>{" "}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        minHeight: "36px",
                        fontSize: "14px",
                      }}
                    >
                      <input type="radio" name="aspect" />
                      {"Square 1:1"}
                    </label>
                  </fieldset>{" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label htmlFor="fmt" style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                      {"Format"}
                    </label>{" "}
                    <SearchableSelect
                      id="fmt"
                      defaultValue="MP4 (H.264) · 720p"
                      value={this.state.formatDisplay || "MP4 (H.264) · 720p"}
                      onChange={(val) => {
                        const fmtKey = val.includes("720p") ? "mp4_720p" : (val.includes("WebM") ? "webm_1080p" : "mp4_1080p");
                        this.setState({ format: fmtKey, formatDisplay: val });
                      }}
                      options={[
                        { value: "MP4 (H.264) · 720p", label: "MP4 (H.264) · 720p" },
                        { value: "MP4 (H.264) · 1080p", label: "MP4 (H.264) · 1080p" },
                        { value: "WebM · 1080p", label: "WebM · 1080p" },
                      ]}
                      style={{
                        minHeight: "44px",
                        background: "#F7F8F7",
                        border: "1px solid #E3E6EC",
                      }}
                    />
                  </div>{" "}
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "10px",
                      fontSize: "14px",
                      padding: "12px",
                      borderRadius: "12px",
                      background: "#E7F6EE",
                    }}
                  >
                    <input type="checkbox" defaultChecked={true} style={{ marginTop: "2px" }} />
                    <span>
                      <span style={{ display: "block", fontWeight: "800" }}>
                        {"Write a catchy title for every clip"}
                      </span>
                      <span style={{ display: "block", fontSize: "12px", color: "#374151" }}>
                        {"Based on what is said in each clip, with hashtags. Edit them before you post."}
                      </span>
                    </span>
                  </label>{" "}
                  {(() => {
                    const captionsReady = Boolean(this.state.usage?.plan?.auto_captions_available);
                    return (
                      <label
                        style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "14px", color: captionsReady ? "#111827" : "#6B7280" }}
                      >
                        <input
                          type="checkbox"
                          disabled={!captionsReady}
                          checked={captionsReady && this.state.autoCaptions}
                          onChange={(e) => this.setState({ autoCaptions: e.target.checked })}
                          style={{ marginTop: "2px" }}
                        />
                        <span>
                          <span style={{ display: "block", fontWeight: "600" }}>{"Auto captions"}</span>
                          <span style={{ display: "block", fontSize: "12px", color: "#4B5563" }}>
                            {captionsReady
                              ? "Burn spoken words into every clip. Uses AI minutes."
                              : "Not set up on this server yet."}
                          </span>
                        </span>
                      </label>
                    );
                  })()}{" "}
                  <button
                    type="button"
                    disabled={this.state.splitting}
                    onClick={this.handleStartSplit}
                    style={{
                      minHeight: "52px",
                      width: "100%",
                      boxSizing: "border-box",
                      borderRadius: "10px",
                      border: "0",
                      background: "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      fontWeight: "600",
                      fontSize: "15px",
                      cursor: this.state.splitting ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      opacity: this.state.splitting ? 0.7 : 1,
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
                      <circle cx="6" cy="6" r="3"></circle>
                      <circle cx="6" cy="18" r="3"></circle>
                      <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
                    </svg>
                    {this.state.splitting ? "Queuing split job..." : "Start splitting"}
                  </button>{" "}
                  <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                    {`Uses about ${Math.ceil((this.state.sourceAsset?.duration || 161) / 60)} of your processing minutes. Runs in the background, so you can leave this page.`}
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
