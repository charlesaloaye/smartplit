import React from "react";
import AppSidebar from "../components/AppSidebar.jsx";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ConfirmModal from "../components/ConfirmModal.jsx";
import { Skeleton, SkeletonTable, SkeletonStat } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { getSetting } from "../lib/settings.js";
import { api } from "../lib/api.js";

/* SmartSplit - Jobs */
export default class JobsPage extends React.Component {
  constructor(props) {
    super(props);
    const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const highlightUuid = urlParams ? urlParams.get("highlight") : null;
    const autoDownload = urlParams ? (urlParams.get("autodownload") === "1" || urlParams.get("auto") === "1") : false;

    this.state = {
      jobs: null,
      counts: { all: 0, processing: 0, completed: 0, failed: 0 },
      usage: null,
      filter: "all",
      loading: true,
      error: null,
      actionStatus: null,
      autoDownloadBanner: null,
      previewModalJob: null,
      user: api.auth.getUser(),
      confirmCancelJob: null,
      showCleanupModal: false,
      isCancelling: false,
      isCleaning: false,
      highlightedJobUuid: highlightUuid,
      pendingAutoDownload: autoDownload,
      downloadedJobUuids: new Set(),
      previouslyActiveUuids: new Set(),
    };
  }

  componentDidMount() {
    this.loadJobs();
    api.auth.me().then((user) => this.setState({ user })).catch(() => {});
    this.pollInterval = setInterval(this.checkAndPoll, 3000);
  }

  componentWillUnmount() {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  checkAndPoll = () => {
    const jobs = this.state.jobs || [];
    const hasActive = jobs.some(
      (j) => j.status === "running" || j.status === "queued" || (typeof j.status === "string" && j.status.includes("%"))
    );
    if (hasActive || this.state.pendingAutoDownload) {
      this.loadJobs(false);
    }
  };

  triggerDownload = (url, name) => {
    if (!url) return;
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = name ? `${name.replace(/[^a-zA-Z0-9_-]/g, "_")}.mp4` : "video.mp4";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      window.open(url, "_blank");
    }
  };

  loadJobs = async (showLoading = true) => {
    if (showLoading) this.setState({ loading: true, error: null });
    try {
      const res = await api.splits.listJobs({ filter: this.state.filter });
      const rawJobs = (res && res.jobs) || [];

      const { highlightedJobUuid, pendingAutoDownload, downloadedJobUuids, previouslyActiveUuids } = this.state;
      const currentlyActiveUuids = new Set();
      let autoDownloadJob = null;

      rawJobs.forEach((job) => {
        const isCompleted = job.status === "completed" || job.status === "done";
        const isActive = job.status === "running" || job.status === "queued" || (typeof job.status === "string" && job.status.includes("%"));
        const jobIdKey = job.uuid || String(job.id);

        if (isActive) {
          currentlyActiveUuids.add(jobIdKey);
        }

        if (isCompleted && job.download_url && !downloadedJobUuids.has(jobIdKey)) {
          const wasActive = previouslyActiveUuids.has(jobIdKey);
          const isTarget = highlightedJobUuid && (job.uuid === highlightedJobUuid || String(job.id) === String(highlightedJobUuid));
          if (wasActive || (isTarget && pendingAutoDownload)) {
            autoDownloadJob = job;
          }
        }
      });

      if (autoDownloadJob) {
        const idKey = autoDownloadJob.uuid || String(autoDownloadJob.id);
        const newDownloaded = new Set(downloadedJobUuids);
        newDownloaded.add(idKey);
        this.triggerDownload(autoDownloadJob.download_url, autoDownloadJob.name);
        this.setState({
          downloadedJobUuids: newDownloaded,
          pendingAutoDownload: false,
          autoDownloadBanner: {
            jobName: autoDownloadJob.name,
            downloadUrl: autoDownloadJob.download_url,
          },
        });
      }

      this.setState({
        jobs: rawJobs,
        counts: (res && res.counts) || this.state.counts,
        usage: (res && res.usage) || this.state.usage,
        previouslyActiveUuids: currentlyActiveUuids,
        loading: false,
      });
    } catch (err) {
      if (showLoading) {
        this.setState({ loading: false, jobs: this.state.jobs || [], error: err.message || "Could not load jobs." });
      }
    }
  };

  handleFilter = (filter) => {
    this.setState({ filter }, () => this.loadJobs(true));
  };

  handleRetry = async (uuid) => {
    this.setState({ actionStatus: { type: "info", message: "Retrying job..." } });
    try {
      await api.splits.retryJob(uuid);
      this.setState({ actionStatus: { type: "success", message: "Job queued for retry." } });
      await this.loadJobs(false);
    } catch (err) {
      this.setState({ actionStatus: { type: "error", message: err.message || "Failed to retry job." } });
    }
    setTimeout(() => this.setState({ actionStatus: null }), 3500);
  };

  handleCancelClick = (job) => {
    this.setState({ confirmCancelJob: job });
  };

  handleConfirmCancel = async () => {
    const { confirmCancelJob } = this.state;
    if (!confirmCancelJob) return;
    const uuid = confirmCancelJob.uuid || confirmCancelJob.id;
    this.setState({ isCancelling: true });
    try {
      await api.splits.cancelJob(uuid);
      this.setState({
        actionStatus: { type: "success", message: `Job "${confirmCancelJob.name || "Job"}" removed.` },
        confirmCancelJob: null,
        isCancelling: false,
      });
      await this.loadJobs(false);
    } catch (err) {
      this.setState({
        actionStatus: { type: "error", message: err.message || "Failed to cancel job." },
        confirmCancelJob: null,
        isCancelling: false,
      });
    }
    setTimeout(() => this.setState({ actionStatus: null }), 3500);
  };

  handleCleanupClick = () => {
    this.setState({ showCleanupModal: true });
  };

  handleConfirmCleanup = async (days = 7) => {
    this.setState({ isCleaning: true });
    try {
      const res = await api.splits.cleanupFiles(days);
      this.setState({
        actionStatus: { type: "success", message: (res && res.message) || "Cleanup complete." },
        showCleanupModal: false,
        isCleaning: false,
      });
      await this.loadJobs(false);
    } catch (err) {
      this.setState({
        actionStatus: { type: "error", message: err.message || "Failed to cleanup files." },
        showCleanupModal: false,
        isCleaning: false,
      });
    }
    setTimeout(() => this.setState({ actionStatus: null }), 3500);
  };

  renderVals() {
    var chip =
      "display: inline-flex; align-items: center; width: fit-content; max-width: 100%; white-space: nowrap; font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; ";
    var tones = {
      run: chip + "background: #FDEEDC; color: #9A4A0B;",
      queue: chip + "background: #EEF0F4; color: #374151;",
      done: chip + "background: #E5F5EA; color: #15803D;",
      fail: chip + "background: #FDE8E6; color: #B42318;",
    };

    var rawJobs = Array.isArray(this.props.jobs)
      ? this.props.jobs
      : Array.isArray(this.state.jobs)
      ? this.state.jobs
      : [];

    var filter = this.state.filter || "all";

    return {
      filter,
      totalCount: rawJobs.length,
      usage: this.state.usage,
      counts: this.state.counts,
      jobs: rawJobs.map((r) => {
        var tone = r.tone;
        if (!tone) {
          if (r.status === "completed") tone = "done";
          else if (r.status === "failed") tone = "fail";
          else if (r.status === "running") tone = "run";
          else tone = "queue";
        }
        var statusLabel = r.status;
        var errorMessage = null;
        if (r.status === "completed") {
          statusLabel = "Completed";
        } else if (r.status === "failed") {
          statusLabel = "Failed";
          errorMessage = (r.error_message || "Processing failed")
            .replace(/\bffmpeg\s*/gi, "")
            .replace(/\s*\(source.*?\)/gi, "")
            .trim();
        } else if (r.status === "running") {
          statusLabel = (r.stage_label || "Processing") + (r.progress ? " · " + r.progress + "%" : "");
        } else if (r.status === "queued") {
          statusLabel = "Queued";
        }

        // Remove any #numbers (e.g. "Reaction Job #13" -> "Reaction Video")
        var cleanName = (r.name || "").replace(/\s*#\d+/g, "").trim();
        if (!cleanName || cleanName.toLowerCase() === "job") {
          cleanName = r.type ? `${r.type} Job` : "Job";
        }
        if (cleanName.toLowerCase() === "reaction job") {
          cleanName = "Reaction Video";
        }

        var isHighlighted = Boolean(
          this.state.highlightedJobUuid &&
            (r.uuid === this.state.highlightedJobUuid || String(r.id) === String(this.state.highlightedJobUuid))
        );

        return {
          id: r.id,
          uuid: r.uuid,
          name: cleanName,
          meta: r.meta || (r.stage_label ? r.stage_label : (r.type + " · " + (r.queue || "default"))),
          type: r.type || "Split",
          status: statusLabel,
          errorMessage: errorMessage,
          when: r.when || r.finished_at || r.started_at || "Recently",
          statusStyle: tones[tone] || tones.done,
          showBar: tone === "run" || tone === "queue",
          bar: "width: " + (r.progress || r.pct || 0) + "%; height: 6px; border-radius: 3px; background: #E8731A;",
          canOpen: Boolean(r.can_open || r.open),
          canDownload: Boolean(r.can_download && r.download_url),
          downloadUrl: r.download_url,
          previewUrl: r.preview_url,
          thumbnailUrl: r.thumbnail_url,
          canRetry: r.can_retry || r.retry,
          canCancel: r.can_cancel || tone === "run" || tone === "queue",
          splitId: r.split_id,
          openUrl: r.open_url || (r.split_id ? `/app/clips?split_id=${r.split_id}` : "/app/clips"),
          deleteLabel: "Delete " + cleanName,
          isHighlighted: isHighlighted,
        };
      }),
    };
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
          <AppSidebar current="jobs" user={this.state.user} usage={this.state.usage} />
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
                    {"Jobs"}
                  </h1>{" "}
                  <p style={{ margin: "0", color: "#4B5563" }}>
                    {"Every download and split you have started, newest first."}
                  </p>
                </div>{" "}
                <SmartLink
                  href="SmartSplit.dc.html"
                  style={{
                    minHeight: "44px",
                    boxSizing: "border-box",
                    padding: "0 18px",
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
                  {"New job"}
                </SmartLink>
              </div>{" "}
              {this.state.autoDownloadBanner && (
                <div
                  style={{
                    padding: "16px 20px",
                    borderRadius: "14px",
                    background: "linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)",
                    border: "1px solid #6EE7B7",
                    color: "#065F46",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    boxShadow: "0 4px 12px rgba(16, 185, 129, 0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "50%",
                        background: "#059669",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "18px",
                        fontWeight: "700",
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div>
                      <p style={{ margin: "0", fontWeight: "800", fontSize: "15px", color: "#064E3B" }}>
                        {`"${this.state.autoDownloadBanner.jobName}" is finished!`}
                      </p>
                      <p style={{ margin: "3px 0 0", fontSize: "13px", color: "#047857" }}>
                        {"Your video download has started automatically. If it didn't trigger, click Download Video."}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <a
                      href={this.state.autoDownloadBanner.downloadUrl}
                      download
                      style={{
                        padding: "8px 18px",
                        borderRadius: "8px",
                        background: "#059669",
                        color: "#FFFFFF",
                        fontWeight: "700",
                        fontSize: "13px",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        boxShadow: "0 2px 4px rgba(6, 95, 70, 0.2)",
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      {"Download Video"}
                    </a>
                    <button
                      type="button"
                      onClick={() => this.setState({ autoDownloadBanner: null })}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: "transparent",
                        border: "1px solid rgba(6, 95, 70, 0.25)",
                        color: "#065F46",
                        fontWeight: "600",
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      {"Dismiss"}
                    </button>
                  </div>
                </div>
              )}
              {this.state.actionStatus && (
                <div
                  style={{
                    padding: "12px 18px",
                    borderRadius: "12px",
                    background: this.state.actionStatus.type === "error" ? "#FEF2F2" : "#ECFDF5",
                    border: `1px solid ${this.state.actionStatus.type === "error" ? "#FCA5A5" : "#A7F3D0"}`,
                    color: this.state.actionStatus.type === "error" ? "#991B1B" : "#065F46",
                    fontSize: "14px",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {this.state.actionStatus.type === "error" ? (
                      <path d="M18 6L6 18M6 6l12 12"></path>
                    ) : (
                      <path d="M20 6L9 17l-5-5"></path>
                    )}
                  </svg>
                  {this.state.actionStatus.message}
                </div>
              )}
              <section
                aria-label="Plan usage"
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}
              >
                {this.state.loading && !v.usage ? (
                  <>
                    <SkeletonStat />
                    <SkeletonStat />
                    <SkeletonStat />
                    <SkeletonStat />
                  </>
                ) : (
                  <>
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "18px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Downloads today"}</p>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "26px", fontWeight: "700" }}>
                    {`${v.usage?.downloads_today ?? 0} `}
                    <span style={{ fontSize: "15px", fontWeight: "500", color: "#6B7280" }}>{`of ${getSetting("daily_download_limit_free", 5)}`}</span>
                  </p>
                  <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.round(((v.usage?.downloads_today ?? 0) / (getSetting("daily_download_limit_free", 5) || 1)) * 100))}%`,
                        height: "6px",
                        borderRadius: "3px",
                        background: "#047857",
                      }}
                    ></div>
                  </div>
                </div>{" "}
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "18px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Processing minutes"}</p>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "26px", fontWeight: "700" }}>
                    {`${v.usage?.minutes_used ?? 0} `}
                    <span style={{ fontSize: "15px", fontWeight: "500", color: "#6B7280" }}>{`of ${getSetting("free_tier_minutes", 30)} this month`}</span>
                  </p>
                  <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.round(((v.usage?.minutes_used ?? 0) / (getSetting("free_tier_minutes", 30) || 1)) * 100))}%`,
                        height: "6px",
                        borderRadius: "3px",
                        background: "#047857",
                      }}
                    ></div>
                  </div>
                </div>{" "}
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "18px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"Storage"}</p>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "26px", fontWeight: "700" }}>
                    {`${v.usage?.storage_gb ? Number(v.usage.storage_gb).toFixed(1) : "0.0"} GB `}
                    <span style={{ fontSize: "15px", fontWeight: "500", color: "#6B7280" }}>{`of ${getSetting("storage_limit_pro_gb", 10)} GB`}</span>
                  </p>
                  <div style={{ height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.round(((v.usage?.storage_gb ?? 0) / (getSetting("storage_limit_pro_gb", 10) || 1)) * 100))}%`,
                        height: "6px",
                        borderRadius: "3px",
                        background: "#D97706",
                      }}
                    ></div>
                  </div>
                </div>{" "}
                <div
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "18px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>{"AI transcription"}</p>
                  <p style={{ margin: "0", fontFamily: "Manrope, sans-serif", fontSize: "26px", fontWeight: "700" }}>
                    {v.usage?.ai_tokens_left ? `${v.usage.ai_tokens_left} left` : "Trial "}
                    <span style={{ fontSize: "15px", fontWeight: "500", color: "#6B7280" }}>{v.usage?.ai_minutes_left ? `${v.usage.ai_minutes_left} min left` : "10 min left"}</span>
                  </p>
                  <p style={{ margin: "0", fontSize: "12px", color: "#6B7280" }}>
                    {"Billed separately from processing."}
                  </p>
                </div>
                </>
                )}
              </section>{" "}
              <section
                aria-labelledby="jobs-title"
                style={{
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
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "16px 20px",
                    borderBottom: "1px solid #ECEEF2",
                  }}
                >
                  <h2
                    id="jobs-title"
                    style={{
                      margin: "0",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: "800",
                      letterSpacing: "-0.02em",
                      fontSize: "18px",
                    }}
                  >
                    {"All jobs"}
                  </h2>{" "}
                  <div
                    role="tablist"
                    aria-label="Filter jobs"
                    style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}
                  >
                    {[
                      { id: "all", label: `All ${v.counts?.all ?? v.totalCount}` },
                      { id: "processing", label: `Processing ${v.counts?.processing ?? 0}` },
                      { id: "completed", label: `Completed ${v.counts?.completed ?? 0}` },
                      { id: "failed", label: `Failed ${v.counts?.failed ?? 0}` },
                    ].map((tab) => {
                      const isActive = (v.filter || "all") === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => this.handleFilter(tab.id)}
                          style={{
                            minHeight: "36px",
                            padding: "0 12px",
                            borderRadius: "8px",
                            border: "0",
                            background: isActive ? "#EEF0F4" : "transparent",
                            color: isActive ? "#111827" : "#4B5563",
                            fontSize: "13px",
                            fontWeight: isActive ? "700" : "500",
                            cursor: "pointer",
                          }}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {this.state.loading ? (
                  <div style={{ padding: "10px 0" }}>
                    <SkeletonTable rows={5} cols={5} />
                  </div>
                ) : (!v.jobs || v.jobs.length === 0) ? (
                  <div style={{ padding: "40px 20px" }}>
                    <EmptyState
                      type="jobs"
                      title={v.filter && v.filter !== "all" ? `No ${v.filter} jobs` : "No processing jobs yet"}
                      description={
                        v.filter && v.filter !== "all"
                          ? `You don't have any jobs matching the '${v.filter}' filter right now.`
                          : "Upload a video or download from any social platform to split and transform your clips."
                      }
                      actionLabel={v.filter && v.filter !== "all" ? "Show all jobs" : "Split a video"}
                      actionHref={v.filter && v.filter !== "all" ? undefined : "SmartSplit.dc.html"}
                      onAction={v.filter && v.filter !== "all" ? () => this.setState({ filter: "all" }) : undefined}
                      secondaryActionLabel="Open Downloader"
                      secondaryActionHref="Downloader.dc.html"
                    />
                  </div>
                ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: "920px", borderCollapse: "collapse", fontSize: "14px" }}>
                    <thead>
                      <tr
                        style={{
                          color: "#6B7280",
                          fontSize: "12px",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        <th scope="col" style={{ textAlign: "left", padding: "14px 20px", fontWeight: "600", minWidth: "240px", maxWidth: "420px" }}>
                          {"Job"}
                        </th>
                        <th scope="col" style={{ textAlign: "left", padding: "14px 12px", fontWeight: "600", width: "110px", minWidth: "90px", whiteSpace: "nowrap" }}>
                          {"Type"}
                        </th>
                        <th
                          scope="col"
                          style={{ textAlign: "left", padding: "14px 12px", fontWeight: "600", width: "240px", minWidth: "220px", whiteSpace: "nowrap" }}
                        >
                          {"Status"}
                        </th>
                        <th scope="col" style={{ textAlign: "left", padding: "14px 12px", fontWeight: "600", width: "130px", minWidth: "110px", whiteSpace: "nowrap" }}>
                          {"Started"}
                        </th>
                        <th scope="col" style={{ textAlign: "right", padding: "14px 20px", fontWeight: "600", width: "170px", minWidth: "150px", whiteSpace: "nowrap" }}>
                          {"Actions"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(v.jobs || []).map((j, $index) => (
                        <React.Fragment key={$index}>
                          <tr
                            style={{
                              borderTop: "1px solid #ECEEF2",
                              background: j.isHighlighted ? "rgba(4, 120, 87, 0.08)" : "transparent",
                              transition: "background 0.3s ease",
                            }}
                          >
                            <td style={{ padding: "14px 20px", minWidth: "240px", maxWidth: "420px" }}>
                              <p
                                title={j.name}
                                style={{
                                  margin: "0",
                                  fontWeight: "600",
                                  color: "#111827",
                                  lineHeight: "1.4",
                                  whiteSpace: "normal",
                                  wordBreak: "break-word",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {j.name}
                              </p>
                              <p
                                title={j.meta}
                                style={{
                                  margin: "4px 0 0",
                                  fontSize: "12px",
                                  color: "#6B7280",
                                  lineHeight: "1.4",
                                  whiteSpace: "normal",
                                  wordBreak: "break-word",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {j.meta}
                              </p>
                            </td>
                            <td style={{ padding: "14px 12px", color: "#374151", whiteSpace: "nowrap" }}>{j.type}</td>
                            <td style={{ padding: "14px 12px", minWidth: "220px" }}>
                              <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-start" }}>
                                <span style={css(j.statusStyle)} title={j.errorMessage || j.status}>{j.status}</span>
                                {j.errorMessage ? (
                                  <span
                                    style={{
                                      fontSize: "12px",
                                      color: "#B42318",
                                      lineHeight: "1.4",
                                      whiteSpace: "nowrap",
                                      maxWidth: "280px",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                    }}
                                    title={j.errorMessage}
                                  >
                                    {j.errorMessage}
                                  </span>
                                ) : null}
                                {j.showBar ? (
                                  <div style={{ width: "100%", maxWidth: "160px", height: "6px", borderRadius: "3px", background: "#EEF0F4" }}>
                                    <div style={css(j.bar)}></div>
                                  </div>
                                ) : null}
                              </div>
                            </td>
                            <td style={{ padding: "14px 12px", color: "#4B5563", whiteSpace: "nowrap" }}>{j.when}</td>
                            <td style={{ padding: "14px 20px" }}>
                              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "6px" }}>
                                {j.canDownload && j.downloadUrl ? (
                                  <a
                                    href={j.downloadUrl}
                                    download
                                    style={{
                                      minHeight: "36px",
                                      boxSizing: "border-box",
                                      padding: "0 13px",
                                      borderRadius: "8px",
                                      background: "#047857",
                                      color: "#FFFFFF",
                                      textDecoration: "none",
                                      fontSize: "13px",
                                      fontWeight: "700",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      boxShadow: "0 1px 2px rgba(6,95,70,0.25)",
                                      cursor: "pointer",
                                      whiteSpace: "nowrap",
                                    }}
                                    title={`Download ${j.name}`}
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
                                      aria-hidden="true"
                                    >
                                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                      <polyline points="7 10 12 15 17 10"></polyline>
                                      <line x1="12" y1="15" x2="12" y2="3"></line>
                                    </svg>
                                    {"Download"}
                                  </a>
                                ) : null}

                                {j.canOpen ? (
                                  <>
                                    {j.openUrl && (j.openUrl.startsWith("http") || j.openUrl.startsWith("/api/")) ? (
                                      <button
                                        type="button"
                                        onClick={() => this.setState({ previewModalJob: j })}
                                        style={{
                                          minHeight: "36px",
                                          boxSizing: "border-box",
                                          padding: "0 12px",
                                          borderRadius: "8px",
                                          border: "1px solid #CBD2DC",
                                          background: "#FFFFFF",
                                          color: "#111827",
                                          fontSize: "13px",
                                          fontWeight: "600",
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "5px",
                                          cursor: "pointer",
                                          whiteSpace: "nowrap",
                                        }}
                                        title="Preview video"
                                      >
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                                          <polygon points="5 3 19 12 5 21 5 3"></polygon>
                                        </svg>
                                        {"Preview"}
                                      </button>
                                    ) : (
                                      <SmartLink
                                        href={j.openUrl || "/app/clips"}
                                        style={{
                                          minHeight: "36px",
                                          boxSizing: "border-box",
                                          padding: "0 12px",
                                          borderRadius: "8px",
                                          border: "1px solid #CBD2DC",
                                          color: "#111827",
                                          textDecoration: "none",
                                          fontSize: "13px",
                                          fontWeight: "500",
                                          display: "flex",
                                          alignItems: "center",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {"Open"}
                                      </SmartLink>
                                    )}
                                    {j.splitId && (
                                      <SmartLink
                                        href={`/app/reaction?split_id=${j.splitId}`}
                                        style={{
                                          minHeight: "36px",
                                          boxSizing: "border-box",
                                          padding: "0 12px",
                                          borderRadius: "8px",
                                          border: "1px solid #047857",
                                          background: "#E7F6EE",
                                          color: "#047857",
                                          textDecoration: "none",
                                          fontSize: "13px",
                                          fontWeight: "600",
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "4px",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {"React"}
                                      </SmartLink>
                                    )}
                                  </>
                                ) : null}{" "}
                                {j.canRetry ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => this.handleRetry(j.uuid || j.id)}
                                      style={{
                                        minHeight: "36px",
                                        padding: "0 12px",
                                        borderRadius: "8px",
                                        border: "1px solid #CBD2DC",
                                        background: "transparent",
                                        color: "#111827",
                                        fontSize: "13px",
                                        fontWeight: "500",
                                        cursor: "pointer",
                                        display: "flex",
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
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                      >
                                        <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"></path>
                                      </svg>
                                      {"Retry"}
                                    </button>
                                  </>
                                ) : null}{" "}
                                <button
                                  type="button"
                                  aria-label={j.deleteLabel}
                                  onClick={() => this.handleCancelClick(j)}
                                  title={j.canCancel ? "Cancel or delete job" : "Delete job record"}
                                  style={{
                                    width: "36px",
                                    height: "36px",
                                    borderRadius: "8px",
                                    border: "1px solid #CBD2DC",
                                    background: "transparent",
                                    color: "#4B5563",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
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
                                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
                )}{" "}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "16px 20px",
                    borderTop: "1px solid #ECEEF2",
                    fontSize: "13px",
                    color: "#6B7280",
                  }}
                >
                  <span>{`Files are removed automatically after ${getSetting("retention_period_days_free", 7)} days. Clip history stays.`}</span>{" "}
                  <button
                    type="button"
                    onClick={this.handleCleanupClick}
                    style={{
                      minHeight: "40px",
                      padding: "0 14px",
                      borderRadius: "8px",
                      border: "1px solid #CBD2DC",
                      background: "transparent",
                      color: "#111827",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    {"Remove files older than 7 days"}
                  </button>
                </div>
              </section>
            </div>
          </main>
        </div>

        {/* Modern Confirmation Modal for Job Removal/Cancellation */}
        <ConfirmModal
          isOpen={!!this.state.confirmCancelJob}
          title={this.state.confirmCancelJob?.canCancel ? "Cancel or Remove Job?" : "Remove Job Record?"}
          message="Are you sure you want to cancel or remove this job? Any in-progress processing will be stopped and this action cannot be undone."
          confirmLabel={this.state.confirmCancelJob?.canCancel ? "Yes, Cancel Job" : "Yes, Remove"}
          cancelLabel="Keep Job"
          tone="danger"
          icon="trash"
          loading={this.state.isCancelling}
          onConfirm={this.handleConfirmCancel}
          onCancel={() => !this.state.isCancelling && this.setState({ confirmCancelJob: null })}
        >
          {this.state.confirmCancelJob && (
            <div
              style={{
                padding: "12px 16px",
                background: "#F9FAFB",
                border: "1px solid #E5E7EB",
                borderRadius: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                <span
                  style={{
                    fontWeight: "700",
                    color: "#111827",
                    fontSize: "14px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {this.state.confirmCancelJob.name}
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#374151",
                    background: "#E5E7EB",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {this.state.confirmCancelJob.type}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#6B7280" }}>
                <span>Status: <strong style={{ color: "#1F2937" }}>{this.state.confirmCancelJob.status}</strong></span>
                <span>•</span>
                <span>{this.state.confirmCancelJob.when}</span>
              </div>
            </div>
          )}
        </ConfirmModal>

        {/* Modern Confirmation Modal for Cleaning Up Old Files */}
        <ConfirmModal
          isOpen={this.state.showCleanupModal}
          title="Clean Up Older Temporary Files?"
          message={`This will purge temporary downloaded and intermediate split files older than ${getSetting("retention_period_days_free", 7)} days to free up storage space. Your generated clips, export history, and titles will stay safe.`}
          confirmLabel="Remove Files"
          cancelLabel="Keep Files"
          tone="warning"
          icon="warning"
          loading={this.state.isCleaning}
          onConfirm={() => this.handleConfirmCleanup(7)}
          onCancel={() => !this.state.isCleaning && this.setState({ showCleanupModal: false })}
        />

        {/* Video Preview Modal for Completed Reaction & Downloaded Videos */}
        {this.state.previewModalJob && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.75)",
              backdropFilter: "blur(4px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
            onClick={() => this.setState({ previewModalJob: null })}
          >
            <div
              style={{
                background: "#111827",
                borderRadius: "16px",
                padding: "20px",
                maxWidth: "600px",
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, color: "#FFFFFF", fontSize: "16px", fontWeight: "700", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "80%" }}>
                  {this.state.previewModalJob.name}
                </h3>
                <button
                  type="button"
                  onClick={() => this.setState({ previewModalJob: null })}
                  style={{
                    background: "transparent",
                    border: 0,
                    color: "#9CA3AF",
                    fontSize: "20px",
                    cursor: "pointer",
                    padding: "4px 8px",
                  }}
                >
                  ✕
                </button>
              </div>
              <div style={{ width: "100%", borderRadius: "10px", overflow: "hidden", background: "#000000", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <video
                  src={this.state.previewModalJob.previewUrl || this.state.previewModalJob.openUrl}
                  controls
                  autoPlay
                  playsInline
                  style={{ width: "100%", maxHeight: "65vh", objectFit: "contain" }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "10px" }}>
                {this.state.previewModalJob.downloadUrl && (
                  <a
                    href={this.state.previewModalJob.downloadUrl}
                    download
                    style={{
                      padding: "9px 18px",
                      borderRadius: "8px",
                      background: "#047857",
                      color: "#FFFFFF",
                      textDecoration: "none",
                      fontWeight: "700",
                      fontSize: "14px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 4px rgba(6,95,70,0.3)",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    {"Download Video"}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => this.setState({ previewModalJob: null })}
                  style={{
                    padding: "9px 16px",
                    borderRadius: "8px",
                    background: "rgba(255,255,255,0.1)",
                    border: 0,
                    color: "#FFFFFF",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  {"Close"}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
}
