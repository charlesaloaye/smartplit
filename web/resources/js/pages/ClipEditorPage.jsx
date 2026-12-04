import AppSidebar from "../components/AppSidebar.jsx";
import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ClipPlayer from "../components/ClipPlayer.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { Skeleton, SkeletonCard } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import api, { triggerFileDownload } from "../lib/api.js";
import auth from "../lib/auth.js";

/* SmartSplit - Clip Editor */
export default class ClipEditorPage extends React.Component {
  constructor(props) {
    super(props);
    this.videoRef = React.createRef();
    this.state = {
      splitId: null,
      split: null,
      clips: [],
      activeClipIndex: 0,
      loading: true,
      savingTitle: false,
      savingTrim: false,
      generatingAi: false,
      statusMessage: null,
      titleInput: "",
      startInput: "00:00:00.0",
      endInput: "00:01:00.0",
      user: auth.getUser(),
      extractedFrames: [],
      selectedFrameIndex: 0,
      isExtractingFrames: false,
      extractedForClipId: null,
      sourceDurationMs: null,
      playheadSec: 0,
      draggingHandle: null,
      voiceScript: "",
      voicePersona: "Kore",
      voiceStyle: "dramatic_hook",
      voiceDucking: true,
      voiceHumanizing: false,
      voiceSynthesizing: false,
      voiceMixing: false,
      voicePreviewUrl: null,
      voiceAssetId: null,
    };

    this.timelineRef = React.createRef();
    this.renderPollTimer = null;

    this.handleSelectClip = this.handleSelectClip.bind(this);
    this.handleToggleSelect = this.handleToggleSelect.bind(this);
    this.handleSelectAll = this.handleSelectAll.bind(this);
    this.handleSaveTitle = this.handleSaveTitle.bind(this);
    this.handlePickIdea = this.handlePickIdea.bind(this);
    this.handleGenerateAiTitles = this.handleGenerateAiTitles.bind(this);
    this.handleSaveTrim = this.handleSaveTrim.bind(this);
    this.handleResetTrim = this.handleResetTrim.bind(this);
    this.handleDownloadSelected = this.handleDownloadSelected.bind(this);
    this.handleDownloadSingleClip = this.handleDownloadSingleClip.bind(this);
    this.handleUseCurrentFrame = this.handleUseCurrentFrame.bind(this);
    this.handlePickFrame = this.handlePickFrame.bind(this);
    this.loadFramesForActiveClip = this.loadFramesForActiveClip.bind(this);
    this.pollRenderingClips = this.pollRenderingClips.bind(this);
    this.handleTimelinePointerDown = this.handleTimelinePointerDown.bind(this);
    this.handleTimelinePointerMove = this.handleTimelinePointerMove.bind(this);
    this.handleTimelinePointerUp = this.handleTimelinePointerUp.bind(this);
    this.handleHumanizeClipVoice = this.handleHumanizeClipVoice.bind(this);
    this.handlePreviewClipVoice = this.handlePreviewClipVoice.bind(this);
    this.handleMixClipVoiceover = this.handleMixClipVoiceover.bind(this);
  }

  async handleHumanizeClipVoice() {
    const raw = (this.state.voiceScript || this.state.titleInput || "").trim();
    if (!raw) return;
    this.setState({ voiceHumanizing: true, statusMessage: null });
    try {
      const res = await api.voice.humanize({
        text: raw,
        style: this.state.voiceStyle,
      });
      this.setState({
        voiceHumanizing: false,
        voiceScript: res.humanized_text || raw,
        statusMessage: { type: "success", text: "Voiceover script humanized with natural breath & pause cues!" },
      });
    } catch (err) {
      this.setState({
        voiceHumanizing: false,
        statusMessage: { type: "error", text: err.message || "Could not humanize script." },
      });
    }
  }

  async handlePreviewClipVoice() {
    const raw = (this.state.voiceScript || this.state.titleInput || "").trim();
    if (!raw) {
      this.setState({ statusMessage: { type: "error", text: "Enter a voiceover script first." } });
      return;
    }
    this.setState({ voiceSynthesizing: true, statusMessage: null });
    try {
      const res = await api.voice.synthesize({
        text: raw,
        voice: this.state.voicePersona,
        style: this.state.voiceStyle,
        title: `Clip Voiceover: ${this.state.titleInput || "Hook"}`,
      });
      this.setState({
        voiceSynthesizing: false,
        voicePreviewUrl: res.audio_url,
        voiceAssetId: res.asset?.id || null,
        voiceScript: res.script_text || raw,
        statusMessage: { type: "success", text: "Human voiceover synthesized! Listen below or mix into the clip." },
      });
    } catch (err) {
      this.setState({
        voiceSynthesizing: false,
        statusMessage: { type: "error", text: err.message || "Voice synthesis failed." },
      });
    }
  }

  async handleMixClipVoiceover() {
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip?.id) return;
    const raw = (this.state.voiceScript || this.state.titleInput || "").trim();
    if (!raw && !this.state.voiceAssetId) {
      this.setState({ statusMessage: { type: "error", text: "Enter a voiceover script first." } });
      return;
    }

    this.setState({ voiceMixing: true, statusMessage: null });
    try {
      const payload = {
        voice: this.state.voicePersona,
        style: this.state.voiceStyle,
        ducking: this.state.voiceDucking,
      };
      if (this.state.voiceAssetId) {
        payload.voiceover_asset_id = this.state.voiceAssetId;
      } else {
        payload.text = raw;
        payload.humanize = true;
      }

      const res = await api.voice.applyToClip(activeClip.id, payload);
      const updatedClip = res.clip;
      const updatedClips = this.state.clips.map((c, idx) =>
        idx === this.state.activeClipIndex ? { ...c, ...updatedClip } : c
      );

      this.setState({
        voiceMixing: false,
        clips: updatedClips,
        voicePreviewUrl: res.voiceover?.audio_url || this.state.voicePreviewUrl,
        statusMessage: {
          type: "success",
          text: "Human voiceover mixed into clip with automatic studio audio ducking!",
        },
      });
    } catch (err) {
      this.setState({
        voiceMixing: false,
        statusMessage: { type: "error", text: err.message || "Could not mix voiceover into clip." },
      });
    }
  }

  componentWillUnmount() {
    clearTimeout(this.renderPollTimer);
  }

  /**
   * Timeline window in source milliseconds: the clip plus some room on each side to extend it.
   */
  getTimelineWindow(clip) {
    const startMs = clip?.start_ms || 0;
    const endMs = clip?.end_ms || startMs + 60000;
    const padMs = Math.max(5000, Math.round((endMs - startMs) * 0.25));
    const maxMs = this.state.sourceDurationMs || endMs + padMs;
    return {
      fromMs: Math.max(0, startMs - padMs),
      toMs: Math.min(maxMs, endMs + padMs),
    };
  }

  msFromTimelineX(clientX, clip) {
    const rect = this.timelineRef.current.getBoundingClientRect();
    const { fromMs, toMs } = this.getTimelineWindow(clip);
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round((fromMs + ratio * (toMs - fromMs)) / 100) * 100;
  }

  seekPlayerToSourceMs(ms, clip) {
    const video = this.videoRef.current;
    if (!video || !clip) return;
    const sec = (ms - clip.start_ms) / 1000;
    if (sec >= 0 && sec <= (video.duration || 0)) {
      video.currentTime = sec;
    }
  }

  handleTimelinePointerDown(e) {
    const clip = this.state.clips[this.state.activeClipIndex];
    if (!clip || !this.timelineRef.current || clip.render_status === "rendering") return;
    e.preventDefault();

    const ms = this.msFromTimelineX(e.clientX, clip);
    const handle = e.target.dataset?.handle;

    this.timelineRef.current.setPointerCapture?.(e.pointerId);

    if (handle === "start" || handle === "end") {
      this.setState({ draggingHandle: handle });
      return;
    }

    // Clicking the track seeks the player.
    this.setState({ draggingHandle: "playhead" });
    this.seekPlayerToSourceMs(ms, clip);
  }

  handleTimelinePointerMove(e) {
    const { draggingHandle } = this.state;
    const clip = this.state.clips[this.state.activeClipIndex];
    if (!draggingHandle || !clip) return;

    const ms = this.msFromTimelineX(e.clientX, clip);
    const startMs = this.formattedToMs(this.state.startInput);
    const endMs = this.formattedToMs(this.state.endInput);
    const minLengthMs = 1000;

    if (draggingHandle === "start") {
      const next = Math.min(ms, endMs - minLengthMs);
      this.setState({ startInput: this.msToFormatted(next) });
      this.seekPlayerToSourceMs(next, clip);
    } else if (draggingHandle === "end") {
      const next = Math.max(ms, startMs + minLengthMs);
      this.setState({ endInput: this.msToFormatted(next) });
      this.seekPlayerToSourceMs(next, clip);
    } else {
      this.seekPlayerToSourceMs(ms, clip);
    }
  }

  handleTimelinePointerUp(e) {
    this.timelineRef.current?.releasePointerCapture?.(e.pointerId);
    if (this.state.draggingHandle) {
      this.setState({ draggingHandle: null });
    }
  }

  pollRenderingClips() {
    clearTimeout(this.renderPollTimer);
    const busy = this.state.clips.some((c) => c.render_status === "rendering");
    if (!busy || !this.state.splitId) return;

    this.renderPollTimer = setTimeout(async () => {
      try {
        const res = await api.splits.getClips(this.state.splitId);
        const fresh = (res && res.clips) || [];
        const byId = new Map(fresh.map((c) => [c.id, c]));
        let finishedActive = null;
        let failed = false;

        const clips = this.state.clips.map((c, i) => {
          const next = byId.get(c.id);
          if (!next || c.render_status !== "rendering" || next.render_status === "rendering") return c;
          if (next.render_status === "failed") failed = true;
          if (i === this.state.activeClipIndex) finishedActive = next;
          return next;
        });

        this.setState(
          {
            clips,
            ...(failed
              ? { statusMessage: { type: "error", text: "Could not re-cut the clip. Try saving the trim again." } }
              : finishedActive
                ? { statusMessage: { type: "success", text: "Clip re-cut with your new trim." } }
                : {}),
          },
          () => {
            if (finishedActive && finishedActive.render_status !== "failed") {
              this.loadFramesForActiveClip(finishedActive);
            }
            this.pollRenderingClips();
          }
        );
      } catch (err) {
        this.pollRenderingClips();
      }
    }, 3000);
  }

  async componentDidMount() {
    const user = auth.getUser();
    this.setState({ user });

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
      } catch (e) {
        // ignore
      }
    }

    if (splitId) {
      this.loadClips(splitId);
    } else {
      this.setState({ loading: false, clips: [], split: null });
    }
  }

  msToFormatted(ms) {
    if (typeof ms !== "number" || isNaN(ms)) return "00:00:00.0";
    const totalSeconds = ms / 1000;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = (totalSeconds % 60).toFixed(1);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(hours)}:${pad(minutes)}:${seconds < 10 ? "0" + seconds : seconds}`;
  }

  formattedToMs(str) {
    if (!str) return 0;
    const parts = str.split(":");
    if (parts.length === 3) {
      const h = parseFloat(parts[0]) || 0;
      const m = parseFloat(parts[1]) || 0;
      const s = parseFloat(parts[2]) || 0;
      return Math.round((h * 3600 + m * 60 + s) * 1000);
    }
    if (parts.length === 2) {
      const m = parseFloat(parts[0]) || 0;
      const s = parseFloat(parts[1]) || 0;
      return Math.round((m * 60 + s) * 1000);
    }
    return 0;
  }

  async loadClips(splitId) {
    this.setState({ loading: true, statusMessage: null });
    try {
      const res = await api.splits.getClips(splitId);
      const clips = (res && res.clips) || [];
      const activeClip = clips[0] || {};
      this.setState({
        splitId,
        split: res?.split || null,
        sourceDurationMs: res?.source_duration_ms || null,
        clips,
        activeClipIndex: 0,
        titleInput: activeClip.title || "",
        startInput: this.msToFormatted(activeClip.start_ms || 0),
        endInput: this.msToFormatted(activeClip.end_ms || 60000),
        loading: false,
      }, () => {
        if (activeClip) {
          this.loadFramesForActiveClip(activeClip);
        }
        this.pollRenderingClips();
      });
    } catch (err) {
      console.warn("Could not fetch remote clips:", err);
      this.setState({
        splitId,
        split: null,
        clips: [],
        activeClipIndex: 0,
        titleInput: "",
        startInput: "00:00:00.0",
        endInput: "00:01:00.0",
        loading: false,
        statusMessage: { type: "error", text: err.message || "Could not load clips for this split." },
      });
    }
  }

  handleSelectClip(index) {
    const clip = this.state.clips[index];
    if (!clip) return;
    this.setState({
      activeClipIndex: index,
      titleInput: clip.title || "",
      startInput: this.msToFormatted(clip.start_ms),
      endInput: this.msToFormatted(clip.end_ms),
      statusMessage: null,
      playheadSec: 0,
    }, () => {
      this.loadFramesForActiveClip(clip);
    });
  }

  loadFramesForActiveClip(clip) {
    if (!clip) {
      this.setState({ extractedFrames: [], isExtractingFrames: false, extractedForClipId: null });
      return;
    }

    const clipId = clip.id;
    const initialThumb = clip.thumbnail_url || null;
    const initialFrames = initialThumb
      ? [initialThumb, initialThumb, initialThumb, initialThumb, initialThumb]
      : [];

    this.setState({
      selectedFrameIndex: 0,
      extractedFrames: initialFrames,
      isExtractingFrames: !!clip.video_url,
      extractedForClipId: clipId,
    });

    if (!clip.video_url) {
      this.setState({ isExtractingFrames: false });
      return;
    }

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    let isCancelled = false;

    const cleanup = () => {
      isCancelled = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };

    video.onloadedmetadata = async () => {
      const currentActive = this.state.clips[this.state.activeClipIndex];
      if (isCancelled || currentActive?.id !== clipId) {
        cleanup();
        return;
      }

      const dur = Math.max(0.5, video.duration || 10);
      const ratios = [0.08, 0.28, 0.50, 0.72, 0.92];
      const targetTimes = ratios.map((r) => Math.max(0, Math.min(dur - 0.05, dur * r)));
      const frames = [];

      for (let i = 0; i < targetTimes.length; i++) {
        const stillActive = this.state.clips[this.state.activeClipIndex];
        if (isCancelled || stillActive?.id !== clipId) break;

        try {
          const frameUrl = await new Promise((resolve) => {
            const timeout = setTimeout(() => {
              video.removeEventListener("seeked", onSeeked);
              resolve(initialThumb || null);
            }, 3000);

            const onSeeked = () => {
              clearTimeout(timeout);
              video.removeEventListener("seeked", onSeeked);
              try {
                const canvas = document.createElement("canvas");
                const w = 240;
                const h = Math.round(240 * ((video.videoHeight || 9) / (video.videoWidth || 16))) || 135;
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(video, 0, 0, w, h);
                resolve(canvas.toDataURL("image/jpeg", 0.75));
              } catch (e) {
                resolve(initialThumb || null);
              }
            };

            video.addEventListener("seeked", onSeeked);
            video.currentTime = targetTimes[i];
          });

          if (frameUrl) {
            frames.push(frameUrl);
          }
        } catch (e) {
          if (initialThumb) frames.push(initialThumb);
        }
      }

      cleanup();

      const finalActive = this.state.clips[this.state.activeClipIndex];
      if (!isCancelled && finalActive?.id === clipId) {
        if (frames.length > 0) {
          while (frames.length < 5) {
            frames.push(frames[frames.length - 1]);
          }
          this.setState({
            extractedFrames: frames.slice(0, 5),
            isExtractingFrames: false,
          });
        } else {
          this.setState({ isExtractingFrames: false });
        }
      }
    };

    video.onerror = () => {
      cleanup();
      const currentActive = this.state.clips[this.state.activeClipIndex];
      if (!isCancelled && currentActive?.id === clipId) {
        this.setState({ isExtractingFrames: false });
      }
    };

    video.src = clip.video_url;
  }

  async handleUseCurrentFrame() {
    const video = this.videoRef.current;
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip) return;

    if (!video) {
      this.setState({
        statusMessage: { type: "error", text: "Video player is not ready." },
      });
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      const w = 320;
      const h = Math.round(320 * ((video.videoHeight || 9) / (video.videoWidth || 16))) || 180;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, w, h);
      const frameData = canvas.toDataURL("image/jpeg", 0.85);

      const selIdx = this.state.selectedFrameIndex || 0;
      const extractedFrames = [...(this.state.extractedFrames || [])];
      while (extractedFrames.length < 5) {
        extractedFrames.push(frameData);
      }
      extractedFrames[selIdx] = frameData;

      const clips = [...this.state.clips];
      clips[this.state.activeClipIndex] = {
        ...activeClip,
        thumbnail_url: frameData,
      };

      this.setState({
        clips,
        extractedFrames,
        statusMessage: { type: "success", text: "Thumbnail updated to current frame." },
      });

      await api.splits.updateClip(activeClip.id, {
        thumbnail_data: frameData,
        cover_ms: Math.round((video.currentTime || 0) * 1000),
      });
    } catch (err) {
      console.warn("Could not capture frame from video:", err);
      this.setState({
        statusMessage: { type: "error", text: "Could not capture frame. Check browser permissions." },
      });
    }
  }

  async handlePickFrame(f) {
    const frameUrl = this.state.extractedFrames[f];
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip) return;

    this.setState({ selectedFrameIndex: f });

    if (frameUrl) {
      const clips = [...this.state.clips];
      clips[this.state.activeClipIndex] = {
        ...activeClip,
        thumbnail_url: frameUrl,
      };
      this.setState({
        clips,
        statusMessage: { type: "success", text: `Thumbnail updated to frame #${f + 1}.` },
      });

      if (frameUrl.startsWith("data:")) {
        try {
          await api.splits.updateClip(activeClip.id, {
            thumbnail_data: frameUrl,
          });
        } catch (err) {
          console.warn("Could not save frame selection to API:", err);
        }
      }
    }
  }

  async handleToggleSelect(index, e) {
    e.stopPropagation();
    const clips = [...this.state.clips];
    const clip = clips[index];
    if (!clip) return;
    const newSelected = !clip.selected;
    clip.selected = newSelected;
    this.setState({ clips });
    try {
      await api.splits.updateClip(clip.id, { selected: newSelected });
    } catch (err) {
      console.warn("Failed to persist clip selection:", err);
    }
  }

  async handleSelectAll() {
    const allSelected = this.state.clips.every((c) => c.selected);
    const newSelected = !allSelected;
    const clips = this.state.clips.map((c) => ({ ...c, selected: newSelected }));
    this.setState({ clips });
    for (const c of clips) {
      try {
        await api.splits.updateClip(c.id, { selected: newSelected });
      } catch (e) {}
    }
  }

  async handleSaveTitle() {
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip || !this.state.titleInput) return;
    this.setState({ savingTitle: true });
    try {
      await api.splits.updateClip(activeClip.id, { title: this.state.titleInput });
      const clips = [...this.state.clips];
      clips[this.state.activeClipIndex].title = this.state.titleInput;
      this.setState({
        clips,
        savingTitle: false,
        statusMessage: { type: "success", text: "Clip title saved!" },
      });
    } catch (err) {
      this.setState({
        savingTitle: false,
        statusMessage: { type: "error", text: "Failed to save title." },
      });
    }
  }

  handlePickIdea(idea) {
    this.setState({ titleInput: idea }, () => {
      this.handleSaveTitle();
    });
  }

  async handleGenerateAiTitles() {
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip) return;
    this.setState({ generatingAi: true, statusMessage: null });
    try {
      const res = await api.splits.generateClipAiTitles(activeClip.id);
      const ai = res.ai || {};
      const updatedClip = res.clip || {};
      const clips = [...this.state.clips];
      const newTitle = ai.title || updatedClip.title || activeClip.title;
      const newAlts = ai.title_alternatives || updatedClip.title_alternatives || [];
      const newTags = ai.hashtags || updatedClip.hashtags || [];

      clips[this.state.activeClipIndex] = {
        ...clips[this.state.activeClipIndex],
        title: newTitle,
        title_alternatives: newAlts,
        hashtags: newTags,
      };

      this.setState({
        clips,
        titleInput: newTitle,
        generatingAi: false,
        statusMessage: { type: "success", text: "New virality titles and hashtags generated!" },
      });
    } catch (err) {
      this.setState({
        generatingAi: false,
        statusMessage: { type: "error", text: err.message || "Failed to generate AI titles." },
      });
    }
  }

  async handleSaveTrim() {
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip) return;
    const start_ms = this.formattedToMs(this.state.startInput);
    const end_ms = this.formattedToMs(this.state.endInput);

    if (end_ms <= start_ms) {
      this.setState({ statusMessage: { type: "error", text: "End time must be greater than start time." } });
      return;
    }

    if (start_ms === activeClip.start_ms && end_ms === activeClip.end_ms) {
      this.setState({ statusMessage: { type: "info", text: "Trim has not changed." } });
      return;
    }

    this.setState({ savingTrim: true });
    try {
      const res = await api.splits.updateClip(activeClip.id, { start_ms, end_ms });
      const clips = [...this.state.clips];
      clips[this.state.activeClipIndex] = {
        ...clips[this.state.activeClipIndex],
        start_ms,
        end_ms,
        duration_ms: end_ms - start_ms,
        render_status: res?.clip?.render_status || "rendering",
      };
      this.setState({
        clips,
        savingTrim: false,
        statusMessage: { type: "info", text: "Trim saved. Re-cutting your clip..." },
      }, this.pollRenderingClips);
    } catch (err) {
      this.setState({
        savingTrim: false,
        statusMessage: { type: "error", text: err.message || "Failed to update trim times." },
      });
    }
  }

  handleResetTrim() {
    const activeClip = this.state.clips[this.state.activeClipIndex];
    if (!activeClip) return;
    this.setState({
      startInput: this.msToFormatted(activeClip.start_ms),
      endInput: this.msToFormatted(activeClip.end_ms),
      statusMessage: null,
    });
  }

  async handleDownloadSingleClip(clip, e) {
    if (e && e.stopPropagation) e.stopPropagation();
    if (!clip) return;
    this.setState({ statusMessage: { type: "info", text: `Starting download for ${clip.title || `Clip #${clip.index || 1}`}...` } });
    try {
      if (clip.download_url) {
        triggerFileDownload(clip.download_url, `clip_${clip.index || 1}.mp4`);
        this.setState({ statusMessage: { type: "success", text: `Download started for ${clip.title || `Clip #${clip.index || 1}`}!` } });
        return;
      }
      const res = await api.splits.downloadClip(clip.id);
      if (res && res.download_url) {
        triggerFileDownload(res.download_url, res.filename || `clip_${clip.index || 1}.mp4`);
        this.setState({ statusMessage: { type: "success", text: `Download started for ${clip.title || `Clip #${clip.index || 1}`}!` } });
      }
    } catch (err) {
      console.warn("Could not download clip:", clip.id, err);
      this.setState({ statusMessage: { type: "error", text: `Could not download clip: ${err.message || "Unknown error"}` } });
    }
  }

  async handleDownloadSelected() {
    const selectedClips = this.state.clips.filter((c) => c.selected);
    const targetClips = selectedClips.length > 0 ? selectedClips : [this.state.clips[this.state.activeClipIndex]].filter(Boolean);

    if (targetClips.length === 0) return;

    // If multiple clips are selected, download all clips bundled as a single clean ZIP archive
    if (targetClips.length > 1 && this.state.splitId) {
      this.setState({ statusMessage: { type: "info", text: `Packaging ${targetClips.length} clips into a ZIP archive...` } });
      try {
        const res = await api.splits.downloadZipUrl(this.state.splitId, targetClips.map((c) => c.id));
        if (res && res.download_url) {
          triggerFileDownload(res.download_url, res.filename || "clips.zip");
          this.setState({
            statusMessage: {
              type: "success",
              text: `Downloading all ${targetClips.length} clips as a ZIP archive! Check your browser downloads.`,
            },
          });
          return;
        }
      } catch (err) {
        console.warn("ZIP download failed, falling back to staggered individual downloads:", err);
      }
    }

    // Single clip or fallback: trigger direct file downloads without opening blank tabs
    this.setState({ statusMessage: { type: "info", text: `Starting download for ${targetClips.length} clip(s)...` } });

    for (let i = 0; i < targetClips.length; i++) {
      const c = targetClips[i];
      try {
        if (c.download_url) {
          setTimeout(() => {
            triggerFileDownload(c.download_url, `clip_${c.index || i + 1}.mp4`);
          }, i * 350);
        } else {
          const res = await api.splits.downloadClip(c.id);
          if (res && res.download_url) {
            setTimeout(() => {
              triggerFileDownload(res.download_url, res.filename || `clip_${c.index || i + 1}.mp4`);
            }, i * 350);
          }
        }
      } catch (err) {
        console.warn("Could not download clip:", c.id, err);
      }
    }

    this.setState({
      statusMessage: {
        type: "success",
        text: `Download started for ${targetClips.length} clip(s)! Check your browser downloads.`,
      },
    });
  }

  /**
   * Everything the player and timeline need to draw the current trim, as percentages of the timeline window.
   */
  getTrimView(clip) {
    const timelineWindow = this.getTimelineWindow(clip);
    const spanMs = Math.max(1, timelineWindow.toMs - timelineWindow.fromMs);
    const toPct = (ms) => Math.max(0, Math.min(100, ((ms - timelineWindow.fromMs) / spanMs) * 100));

    const clipStartMs = clip?.start_ms || 0;
    const clipEndMs = clip?.end_ms || clipStartMs;
    const startMs = this.formattedToMs(this.state.startInput);
    const endMs = Math.max(startMs, this.formattedToMs(this.state.endInput));
    const playheadMs = clipStartMs + Math.round((this.state.playheadSec || 0) * 1000);
    const lengthSec = Math.round((endMs - startMs) / 1000);

    return {
      window: timelineWindow,
      startSecInFile: (startMs - clipStartMs) / 1000,
      endSecInFile: (endMs - clipStartMs) / 1000,
      playheadMs,
      playheadPct: toPct(playheadMs),
      filePct: { left: toPct(clipStartMs), width: toPct(clipEndMs) - toPct(clipStartMs) },
      selPct: { left: toPct(startMs), width: toPct(endMs) - toPct(startMs) },
      changed: startMs !== clipStartMs || endMs !== clipEndMs,
      lengthLabel: `${String(Math.floor(lengthSec / 60)).padStart(2, "0")}:${String(lengthSec % 60).padStart(2, "0")}`,
      frames: this.state.extractedFrames || [],
    };
  }

  render() {
    const { clips, activeClipIndex, split, titleInput, startInput, endInput, generatingAi, savingTitle, savingTrim, statusMessage, user, loading, draggingHandle } = this.state;
    const activeClip = clips[activeClipIndex] || clips[0] || {};
    const trim = this.getTrimView(activeClip);
    const selectedCount = clips.filter((c) => c.selected).length;
    const chipBase = "font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; ";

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
          <AppSidebar current="clips" />

          {/* Main Workspace */}
          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "32px 40px 64px" }}
          >
            <div
              style={{ maxWidth: "1160px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}
            >
              {/* Status Alert Banner */}
              {statusMessage && (
                <div
                  style={{
                    padding: "12px 18px",
                    borderRadius: "12px",
                    background: statusMessage.type === "error" ? "#FEF2F2" : statusMessage.type === "info" ? "#EFF6FF" : "#ECFDF5",
                    border: `1px solid ${statusMessage.type === "error" ? "#FCA5A5" : statusMessage.type === "info" ? "#93C5FD" : "#6EE7B7"}`,
                    color: statusMessage.type === "error" ? "#991B1B" : statusMessage.type === "info" ? "#1E40AF" : "#065F46",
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

              {/* Breadcrumb & Top Action Header */}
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
                  <nav aria-label="Breadcrumb" style={{ fontSize: "13px", color: "#6B7280" }}>
                    <SmartLink href="Jobs.dc.html" style={{ color: "#4B5563" }}>
                      {"Jobs"}
                    </SmartLink>
                    {split?.title ? ` / ${split.title}` : ""}
                  </nav>
                  <h1
                    style={{
                      margin: "0",
                      fontFamily: "Manrope, sans-serif",
                      fontWeight: "800",
                      fontSize: "30px",
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {loading ? "Loading clips..." : `${clips.length} clips ready`}
                  </h1>
                  <p style={{ margin: "0", color: "#4B5563", fontSize: "14px" }}>
                    {"Smart highlights · scene and silence detection"}
                  </p>
                </div>

                {clips.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={this.handleDownloadSelected}
                      style={{
                        minHeight: "44px",
                        padding: "0 18px",
                        borderRadius: "10px",
                        border: "0",
                        background: "#047857",
                        color: "#FFFFFF",
                        boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
                      </svg>
                      {selectedCount > 1
                        ? `Download selected (${selectedCount}) · ZIP`
                        : selectedCount === 1
                        ? `Download selected (1)`
                        : `Download active clip`}
                    </button>

                    <SmartLink
                      href={`/app/reaction?clip_id=${activeClip?.id || ""}&split_id=${this.state.splitId || activeClip?.split_id || split?.id || ""}&title=${encodeURIComponent(activeClip?.title || "Split Clip")}`}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 18px",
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
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                        <line x1="9" y1="9" x2="9.01" y2="9"></line>
                        <line x1="15" y1="9" x2="15.01" y2="9"></line>
                      </svg>
                      {"React to clip"}
                    </SmartLink>

                    <SmartLink
                      href={`/app/publish?clip_id=${activeClip?.id || 1}`}
                      style={{
                        minHeight: "44px",
                        boxSizing: "border-box",
                        padding: "0 18px",
                        borderRadius: "10px",
                        background: "#111827",
                        color: "#FFFFFF",
                        textDecoration: "none",
                        fontWeight: "700",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 12l16-8-6 16-3-7z"></path>
                      </svg>
                      {"Publish"}
                    </SmartLink>
                  </div>
                )}
              </div>

              {loading ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
                  <div style={{ flex: "999 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ background: "#FFFFFF", border: "1px solid #EBEDF1", borderRadius: "20px", padding: "16px" }}>
                      <Skeleton height="380px" borderRadius="14px" dark />
                    </div>
                    <div style={{ background: "#FFFFFF", border: "1px solid #EBEDF1", borderRadius: "20px", padding: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                      <Skeleton width="40%" height="20px" />
                      <Skeleton height="40px" borderRadius="10px" />
                      <div style={{ display: "flex", gap: "12px" }}>
                        <Skeleton width="50%" height="42px" borderRadius="10px" />
                        <Skeleton width="50%" height="42px" borderRadius="10px" />
                      </div>
                    </div>
                  </div>
                  <div style={{ flex: "1 1 360px", minWidth: "300px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ background: "#FFFFFF", border: "1px solid #EBEDF1", borderRadius: "20px", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                      <Skeleton width="60%" height="20px" />
                      {[1, 2, 3, 4].map((k) => (
                        <div key={k} style={{ display: "flex", gap: "12px", alignItems: "center", padding: "8px", border: "1px solid #EBEDF1", borderRadius: "12px" }}>
                          <Skeleton width="64px" height="64px" borderRadius="8px" />
                          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                            <Skeleton width="80%" height="15px" />
                            <Skeleton width="45%" height="12px" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : clips.length === 0 ? (
                <div style={{ background: "#FFFFFF", borderRadius: "24px", padding: "40px 24px", border: "1px solid #EBEDF1" }}>
                  <EmptyState
                    type="clips"
                    title="No clips available"
                    description="You have not split any videos into clips yet. Go to SmartSplit Studio or Downloader to process a video and generate clips."
                    actionLabel="Split a video"
                    actionHref="SmartSplit.dc.html"
                    secondaryActionLabel="Open Downloader"
                    secondaryActionHref="Downloader.dc.html"
                  />
                </div>
              ) : (
              /* Main Content Layout */
              <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
                {/* Left Section: Video Preview & Trim & AI Tools */}
                <section
                  aria-label="Clip preview and trim"
                  style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}
                >
                  {/* Video Player Card */}
                  <div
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
                        aspectRatio: "16 / 9",
                        background: "#0F1A15",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        position: "relative",
                        overflow: "hidden",
                      }}
                    >
                      {activeClip?.video_url ? (
                        <ClipPlayer
                          ref={this.videoRef}
                          src={activeClip.video_url}
                          poster={activeClip.thumbnail_url}
                          label={`Clip ${String(activeClip?.index || activeClipIndex + 1).padStart(2, "0")}`}
                          trimStart={trim.startSecInFile}
                          trimEnd={trim.endSecInFile}
                          busy={activeClip.render_status === "rendering" ? "Re-cutting your clip with the new trim..." : null}
                          onTimeUpdate={(sec) => this.setState({ playheadSec: sec })}
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "repeating-linear-gradient(135deg, #182B22 0 18px, #13241C 18px 36px)",
                            color: "rgba(255,255,255,0.75)",
                            fontSize: "14px",
                            fontWeight: "600",
                          }}
                        >
                          {"No preview for this clip yet"}
                        </div>
                      )}
                    </div>

                    {/* Timeline & Scrubber Controls */}
                    <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                          gap: "12px",
                          flexWrap: "wrap",
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: "13px",
                        }}
                      >
                        <span style={{ fontWeight: "700", color: "#047857" }}>{this.msToFormatted(trim.playheadMs)}</span>
                        <span style={{ color: "#6B7280" }}>
                          {`${startInput} - ${endInput} · `}
                          <strong style={{ color: trim.changed ? "#047857" : "#374151" }}>{trim.lengthLabel}</strong>
                        </span>
                      </div>

                      <div
                        ref={this.timelineRef}
                        onPointerDown={this.handleTimelinePointerDown}
                        onPointerMove={this.handleTimelinePointerMove}
                        onPointerUp={this.handleTimelinePointerUp}
                        onPointerCancel={this.handleTimelinePointerUp}
                        role="group"
                        aria-label="Trim range on the timeline"
                        style={{
                          position: "relative",
                          height: "72px",
                          borderRadius: "12px",
                          background: "repeating-linear-gradient(135deg, #E6EAF0 0 8px, #EEF1F5 8px 16px)",
                          cursor: activeClip.render_status === "rendering" ? "progress" : "pointer",
                          touchAction: "none",
                          userSelect: "none",
                          overflow: "hidden",
                        }}
                      >
                        {/* Filmstrip over the part of the source that is in the current clip file */}
                        <div
                          style={{
                            position: "absolute",
                            top: "6px",
                            bottom: "6px",
                            left: `${trim.filePct.left}%`,
                            width: `${trim.filePct.width}%`,
                            display: "grid",
                            gridTemplateColumns: `repeat(${Math.max(1, trim.frames.length)}, minmax(0, 1fr))`,
                            gap: "2px",
                            borderRadius: "6px",
                            overflow: "hidden",
                            background: "#D5DCE4",
                            pointerEvents: "none",
                          }}
                        >
                          {(trim.frames.length ? trim.frames : [null]).map((f, i) => (
                            <div
                              key={i}
                              style={{
                                background: f ? `#1F2A24 url(${f}) center / cover no-repeat` : "#D5DCE4",
                              }}
                            ></div>
                          ))}
                        </div>

                        {/* Dimmed areas outside the trim */}
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: 0,
                            width: `${trim.selPct.left}%`,
                            background: "rgba(17,24,39,0.45)",
                            pointerEvents: "none",
                          }}
                        ></div>
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: `${trim.selPct.left + trim.selPct.width}%`,
                            right: 0,
                            background: "rgba(17,24,39,0.45)",
                            pointerEvents: "none",
                          }}
                        ></div>

                        {/* Selection frame */}
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: `${trim.selPct.left}%`,
                            width: `${trim.selPct.width}%`,
                            borderTop: "3px solid #047857",
                            borderBottom: "3px solid #047857",
                            boxSizing: "border-box",
                            pointerEvents: "none",
                          }}
                        ></div>

                        {["start", "end"].map((h) => (
                          <div
                            key={h}
                            data-handle={h}
                            role="slider"
                            aria-label={h === "start" ? "Trim start" : "Trim end"}
                            aria-valuetext={h === "start" ? startInput : endInput}
                            style={{
                              position: "absolute",
                              top: 0,
                              bottom: 0,
                              left: `calc(${h === "start" ? trim.selPct.left : trim.selPct.left + trim.selPct.width}% - ${h === "start" ? 14 : 0}px)`,
                              width: "14px",
                              background: draggingHandle === h ? "#065F46" : "#047857",
                              borderRadius: h === "start" ? "8px 0 0 8px" : "0 8px 8px 0",
                              cursor: "ew-resize",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              boxShadow: "0 2px 6px rgba(4,120,87,0.35)",
                              zIndex: 2,
                            }}
                          >
                            <span
                              style={{
                                width: "3px",
                                height: "22px",
                                borderRadius: "2px",
                                background: "rgba(255,255,255,0.85)",
                                pointerEvents: "none",
                              }}
                            ></span>
                          </div>
                        ))}

                        {/* Playhead */}
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: `calc(${trim.playheadPct}% - 1px)`,
                            width: "2px",
                            background: "#FFFFFF",
                            boxShadow: "0 0 0 1px rgba(17,24,39,0.6)",
                            pointerEvents: "none",
                            zIndex: 1,
                          }}
                        >
                          <span
                            style={{
                              position: "absolute",
                              top: "-1px",
                              left: "-5px",
                              width: "12px",
                              height: "8px",
                              background: "#FFFFFF",
                              clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                            }}
                          ></span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: "11px",
                          color: "#9CA3AF",
                          marginTop: "-6px",
                        }}
                      >
                        <span>{this.msToFormatted(trim.window.fromMs)}</span>
                        <span style={{ fontFamily: "Manrope, sans-serif", color: "#6B7280" }}>
                          {"Drag the green handles to trim. Click the strip to jump."}
                        </span>
                        <span>{this.msToFormatted(trim.window.toMs)}</span>
                      </div>

                      {/* Trim Inputs and Actions */}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "flex-end" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <label htmlFor="start" style={{ fontSize: "12px", fontWeight: "600", color: "#374151" }}>
                            {"Start"}
                          </label>
                          <input
                            id="start"
                            type="text"
                            value={startInput}
                            onChange={(e) => this.setState({ startInput: e.target.value })}
                            style={{
                              width: "132px",
                              minHeight: "44px",
                              boxSizing: "border-box",
                              padding: "0 12px",
                              borderRadius: "10px",
                              border: "1px solid #E3E6EC",
                              background: "#F7F8F7",
                              color: "#111827",
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: "13px",
                            }}
                          />
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <label htmlFor="end" style={{ fontSize: "12px", fontWeight: "600", color: "#374151" }}>
                            {"End"}
                          </label>
                          <input
                            id="end"
                            type="text"
                            value={endInput}
                            onChange={(e) => this.setState({ endInput: e.target.value })}
                            style={{
                              width: "132px",
                              minHeight: "44px",
                              boxSizing: "border-box",
                              padding: "0 12px",
                              borderRadius: "10px",
                              border: "1px solid #E3E6EC",
                              background: "#F7F8F7",
                              color: "#111827",
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: "13px",
                            }}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={this.handleSaveTrim}
                          disabled={savingTrim}
                          style={{
                            minHeight: "44px",
                            padding: "0 16px",
                            borderRadius: "10px",
                            border: "0",
                            background: "#047857",
                            color: "#FFFFFF",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          {savingTrim ? "Saving..." : "Save Trim"}
                        </button>

                        <button
                          type="button"
                          onClick={this.handleResetTrim}
                          style={{
                            minHeight: "44px",
                            padding: "0 14px",
                            borderRadius: "10px",
                            border: "0",
                            background: "transparent",
                            color: "#047857",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          {"Reset"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Title & AI virality card */}
                  <div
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
                  >
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <label
                        htmlFor="clip-title"
                        style={{ margin: "0", fontWeight: "800", fontSize: "17px", letterSpacing: "-0.02em" }}
                      >
                        {"Title"}
                      </label>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {savingTitle && (
                          <span style={{ fontSize: "12px", color: "#047857", fontWeight: "600" }}>Saving...</span>
                        )}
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
                          {"Written for this clip"}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        id="clip-title"
                        type="text"
                        value={titleInput}
                        onChange={(e) => this.setState({ titleInput: e.target.value })}
                        onBlur={this.handleSaveTitle}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            this.handleSaveTitle();
                          }
                        }}
                        style={{
                          flex: "1",
                          minHeight: "48px",
                          boxSizing: "border-box",
                          padding: "0 14px",
                          borderRadius: "12px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                          fontSize: "16px",
                          fontWeight: "700",
                        }}
                      />
                      <button
                        type="button"
                        onClick={this.handleSaveTitle}
                        style={{
                          minHeight: "48px",
                          padding: "0 16px",
                          borderRadius: "12px",
                          border: "1px solid #CBD2DC",
                          background: "#F7F8F7",
                          color: "#111827",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {"Save"}
                      </button>
                    </div>

                    <p style={{ margin: "0", fontSize: "13px", color: "#4B5563" }}>
                      {(activeClip?.hashtags && activeClip.hashtags.length > 0)
                        ? activeClip.hashtags.join(" ")
                        : "#breakthrough #faith #sermonclips"}
                    </p>

                    {/* AI Virality Suggestions */}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#6B7280" }}>{"Other ideas:"}</span>
                      {(activeClip?.title_alternatives || [
                        "Fear is a sign you are close",
                        "Watch this before you give up",
                      ]).map((alt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => this.handlePickIdea(alt)}
                          style={{
                            minHeight: "36px",
                            padding: "0 12px",
                            borderRadius: "999px",
                            border: "1px solid #E3E6EC",
                            background: "#F7F8F7",
                            color: "#111827",
                            fontSize: "13px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          {alt}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={this.handleGenerateAiTitles}
                        disabled={generatingAi}
                        style={{
                          minHeight: "36px",
                          padding: "0 12px",
                          borderRadius: "999px",
                          border: "0",
                          background: "transparent",
                          color: "#047857",
                          fontSize: "13px",
                          fontWeight: "800",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        {generatingAi ? (
                          <>
                            <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                              <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="0.75"></path>
                            </svg>
                            {"Generating..."}
                          </>
                        ) : (
                          <>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                              <path d="M12 3v4M12 17v4M3 12h4M17 12h4"></path>
                            </svg>
                            {"More ideas"}
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Human AI Voiceover (Pro) Card */}
                  <div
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
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <h2
                          style={{
                            margin: 0,
                            fontFamily: "Manrope, sans-serif",
                            fontWeight: "800",
                            letterSpacing: "-0.02em",
                            fontSize: "17px",
                          }}
                        >
                          {"Human AI Voiceover"}
                        </h2>
                        <span
                          style={{
                            background: "#ECFDF5",
                            color: "#047857",
                            border: "1px solid #A7F3D0",
                            fontSize: "10.5px",
                            fontWeight: "800",
                            padding: "2px 8px",
                            borderRadius: "999px",
                          }}
                        >
                          {"PRO · GEMINI 3.8 TTS"}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <button
                          type="button"
                          onClick={() =>
                            this.setState({
                              voiceScript: `<breath> ${this.state.titleInput || activeClip?.title || "Watch what happens right here."} <short pause>`,
                              voiceAssetId: null,
                            })
                          }
                          style={{
                            minHeight: "32px",
                            padding: "0 10px",
                            borderRadius: "8px",
                            border: "1px solid #CBD2DC",
                            background: "#F9FAFB",
                            color: "#374151",
                            fontSize: "12px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          {"Use Title as Spoken Hook"}
                        </button>
                        <SmartLink
                          href={`/app/voice?clip_id=${activeClip?.id || ""}&script=${encodeURIComponent(this.state.voiceScript || this.state.titleInput || "")}`}
                          style={{
                            fontSize: "12px",
                            fontWeight: "800",
                            color: "#047857",
                            textDecoration: "none",
                          }}
                        >
                          {"Open Full Voice Studio →"}
                        </SmartLink>
                      </div>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "#6B7280" }}>{"Add human sound:"}</span>
                      {[
                        { tag: "<breath>", label: "Breath" },
                        { tag: "<short pause>", label: "Pause" },
                        { tag: "<chuckle>", label: "Chuckle" },
                        { tag: "<gasp>", label: "Gasp" },
                        { tag: "<sigh>", label: "Sigh" },
                      ].map((t) => (
                        <button
                          key={t.tag}
                          type="button"
                          onClick={() =>
                            this.setState((prev) => ({
                              voiceScript: `${(prev.voiceScript || prev.titleInput || "").trim()} ${t.tag} `,
                              voiceAssetId: null,
                            }))
                          }
                          style={{
                            padding: "3px 8px",
                            borderRadius: "6px",
                            border: "1px solid #E5E7EB",
                            background: "#F9FAFB",
                            fontSize: "11px",
                            fontWeight: "700",
                            fontFamily: "'JetBrains Mono', monospace",
                            color: "#111827",
                            cursor: "pointer",
                          }}
                        >
                          {`+ ${t.label}`}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={this.handleHumanizeClipVoice}
                        disabled={this.state.voiceHumanizing}
                        style={{
                          marginLeft: "auto",
                          padding: "4px 10px",
                          borderRadius: "8px",
                          border: "1px solid #A7F3D0",
                          background: "#ECFDF5",
                          color: "#065F46",
                          fontSize: "11.5px",
                          fontWeight: "800",
                          cursor: "pointer",
                        }}
                      >
                        {this.state.voiceHumanizing ? "Humanizing..." : "✨ Humanize Script"}
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={this.state.voiceScript}
                      onChange={(e) => this.setState({ voiceScript: e.target.value, voiceAssetId: null })}
                      placeholder={`<breath> ${titleInput || "Wait <short pause> watch what happens right here..."}`}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "10px 12px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#F9FAFB",
                        fontSize: "13.5px",
                        color: "#111827",
                        fontFamily: "Manrope, sans-serif",
                        resize: "vertical",
                      }}
                    />

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                      <select
                        value={this.state.voicePersona}
                        onChange={(e) => this.setState({ voicePersona: e.target.value, voiceAssetId: null })}
                        style={{
                          flex: "1 1 180px",
                          minHeight: "40px",
                          padding: "0 10px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          fontSize: "13px",
                          fontWeight: "600",
                        }}
                      >
                        <option value="Kore">Maya · Warm Creator (Female)</option>
                        <option value="Puck">Liam · Upbeat Storyteller (Male)</option>
                        <option value="Charon">Marcus · Deep Documentary (Male)</option>
                        <option value="Aoede">Zara · Podcast Host (Female)</option>
                        <option value="Fenrir">Devon · Hype Reactor (Male)</option>
                        <option value="Leda">Elena · Intimate Explainer (Female)</option>
                      </select>

                      <select
                        value={this.state.voiceStyle}
                        onChange={(e) => this.setState({ voiceStyle: e.target.value, voiceAssetId: null })}
                        style={{
                          flex: "1 1 180px",
                          minHeight: "40px",
                          padding: "0 10px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          fontSize: "13px",
                          fontWeight: "600",
                        }}
                      >
                        <option value="dramatic_hook">Viral Curiosity Hook</option>
                        <option value="conversational">Natural Creator (Conversational)</option>
                        <option value="excited_reaction">Animated Reaction</option>
                        <option value="storyteller">Engaging Storyteller</option>
                        <option value="intimate_podcast">Late-Night Podcast</option>
                        <option value="documentary">Cinematic Documentary</option>
                      </select>

                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "700", color: "#374151", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={this.state.voiceDucking}
                          onChange={(e) => this.setState({ voiceDucking: e.target.checked })}
                        />
                        {"Auto-duck clip audio"}
                      </label>
                    </div>

                    {this.state.voicePreviewUrl && (
                      <audio controls src={this.state.voicePreviewUrl} style={{ width: "100%", height: "34px" }} />
                    )}

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                      <button
                        type="button"
                        onClick={this.handlePreviewClipVoice}
                        disabled={this.state.voiceSynthesizing}
                        style={{
                          minHeight: "40px",
                          padding: "0 14px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#F7F8F7",
                          color: "#111827",
                          fontSize: "13px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        {this.state.voiceSynthesizing ? "Synthesizing..." : "Preview Voiceover"}
                      </button>

                      <button
                        type="button"
                        onClick={this.handleMixClipVoiceover}
                        disabled={this.state.voiceMixing}
                        style={{
                          minHeight: "40px",
                          padding: "0 16px",
                          borderRadius: "10px",
                          border: 0,
                          background: "#047857",
                          color: "#FFFFFF",
                          fontSize: "13px",
                          fontWeight: "800",
                          cursor: "pointer",
                        }}
                      >
                        {this.state.voiceMixing ? "Mixing into Clip..." : "Mix Voiceover into Clip"}
                      </button>
                    </div>
                  </div>

                  {/* Thumbnail & Export Settings */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
                    <div
                      style={{
                        flex: "2 1 320px",
                        minWidth: "0",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        borderRadius: "20px",
                        boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                        padding: "20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h2
                          style={{
                            margin: "0",
                            fontFamily: "Manrope, sans-serif",
                            fontWeight: "800",
                            letterSpacing: "-0.02em",
                            fontSize: "17px",
                          }}
                        >
                          {"Thumbnail"}
                        </h2>
                        <button
                          type="button"
                          onClick={this.handleUseCurrentFrame}
                          style={{
                            minHeight: "36px",
                            padding: "0 12px",
                            borderRadius: "8px",
                            border: "1px solid #CBD2DC",
                            background: "transparent",
                            color: "#111827",
                            fontSize: "13px",
                            fontWeight: "600",
                            cursor: "pointer",
                            transition: "background 0.15s ease",
                          }}
                        >
                          {"Use current frame"}
                        </button>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "8px" }}>
                        {[0, 1, 2, 3, 4].map((f) => {
                          const frameUrl = this.state.extractedFrames[f] || (f === 0 ? activeClip?.thumbnail_url : null);
                          const isSelected = this.state.selectedFrameIndex === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              onClick={() => this.handlePickFrame(f)}
                              aria-label={`Frame ${f + 1}`}
                              style={{
                                aspectRatio: "16 / 9",
                                borderRadius: "8px",
                                border: isSelected ? "2.5px solid #047857" : "1px solid #D5DAE2",
                                background: isSelected ? "#DCE2EA" : "#EDF0F5",
                                cursor: "pointer",
                                overflow: "hidden",
                                padding: 0,
                                position: "relative",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                boxShadow: isSelected ? "0 0 0 2px rgba(4,120,87,0.2)" : "none",
                                transition: "all 0.15s ease",
                              }}
                            >
                              {frameUrl ? (
                                <img
                                  src={frameUrl}
                                  alt={`Frame ${f + 1}`}
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    display: "block",
                                  }}
                                />
                              ) : this.state.isExtractingFrames ? (
                                <div
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    border: "2px solid #CBD2DC",
                                    borderTopColor: "#047857",
                                    borderRadius: "50%",
                                    animation: "spin 1s linear infinite",
                                  }}
                                />
                              ) : (
                                <span style={{ fontSize: "11px", fontWeight: "700", color: "#9CA3AF" }}>
                                  {`F${f + 1}`}
                                </span>
                              )}
                              {isSelected && (
                                <div
                                  style={{
                                    position: "absolute",
                                    top: "4px",
                                    right: "4px",
                                    width: "16px",
                                    height: "16px",
                                    borderRadius: "50%",
                                    background: "#047857",
                                    color: "#FFFFFF",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                                  }}
                                >
                                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                  </svg>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        flex: "1 1 260px",
                        minWidth: "0",
                        background: "#FFFFFF",
                        border: "1px solid #EBEDF1",
                        borderRadius: "20px",
                        boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                        padding: "20px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      <h2
                        style={{
                          margin: "0",
                          fontFamily: "Manrope, sans-serif",
                          fontWeight: "800",
                          letterSpacing: "-0.02em",
                          fontSize: "17px",
                        }}
                      >
                        {"Export settings"}
                      </h2>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="ex-fmt" style={{ fontSize: "12px", fontWeight: "600", color: "#374151" }}>
                          {"Format"}
                        </label>
                        <SearchableSelect
                          id="ex-fmt"
                          defaultValue="MP4 · 1080p"
                          options={[
                            { value: "MP4 · 1080p", label: "MP4 · 1080p" },
                            { value: "MP4 · 720p", label: "MP4 · 720p" },
                          ]}
                          style={{
                            minHeight: "44px",
                            background: "#F7F8F7",
                            border: "1px solid #E3E6EC",
                          }}
                        />
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="ex-frame" style={{ fontSize: "12px", fontWeight: "600", color: "#374151" }}>
                          {"Frame"}
                        </label>
                        <SearchableSelect
                          id="ex-frame"
                          defaultValue="Vertical 9:16"
                          options={[
                            { value: "Vertical 9:16", label: "Vertical 9:16" },
                            { value: "Original 16:9", label: "Original 16:9" },
                            { value: "Square 1:1", label: "Square 1:1" },
                          ]}
                          style={{
                            minHeight: "44px",
                            background: "#F7F8F7",
                            border: "1px solid #E3E6EC",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Right Aside: Interactive Clips List */}
                <aside
                  aria-labelledby="clips-title"
                  style={{
                    flex: "1 1 320px",
                    minWidth: "0",
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2
                      id="clips-title"
                      style={{
                        margin: "0",
                        fontFamily: "Manrope, sans-serif",
                        fontWeight: "800",
                        letterSpacing: "-0.02em",
                        fontSize: "18px",
                      }}
                    >
                      {"Clips"}
                    </h2>
                    <button
                      type="button"
                      onClick={this.handleSelectAll}
                      style={{
                        minHeight: "36px",
                        padding: "0 10px",
                        border: "0",
                        background: "transparent",
                        color: "#047857",
                        fontSize: "13px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {clips.every((c) => c.selected) ? "Deselect all" : "Select all"}
                    </button>
                  </div>

                  <ul
                    style={{
                      listStyle: "none",
                      margin: "0",
                      padding: "0",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    {clips.map((c, index) => {
                      const isActive = index === activeClipIndex;
                      const reason = c.reason || (index % 2 === 0 ? "Scene" : "Pause");
                      const rowStyle = {
                        padding: "10px",
                        borderRadius: "10px",
                        background: isActive ? "#E7F6EE" : "transparent",
                        outline: isActive ? "2px solid #047857" : "none",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      };
                      const chipStyle = {
                        fontSize: "11px",
                        fontWeight: "600",
                        padding: "3px 8px",
                        borderRadius: "999px",
                        background: reason === "Scene" ? "#E5F5EA" : "#FDEEDC",
                        color: reason === "Scene" ? "#15803D" : "#9A4A0B",
                      };

                      return (
                        <li
                          key={c.id || index}
                          style={rowStyle}
                          onClick={() => this.handleSelectClip(index)}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <input
                              type="checkbox"
                              checked={!!c.selected}
                              onChange={(e) => this.handleToggleSelect(index, e)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Include Clip ${index + 1} in download`}
                              style={{ cursor: "pointer", width: "16px", height: "16px" }}
                            />
                            <div
                              style={{
                                flex: "0 0 36px",
                                height: "56px",
                                borderRadius: "6px",
                                background: "#DCE2EA",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#4B5563",
                                fontSize: "11px",
                                fontWeight: "700",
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
                            <div
                              style={{
                                flex: "1",
                                minWidth: "0",
                                display: "flex",
                                flexDirection: "column",
                                gap: "2px",
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: "800",
                                  fontSize: "13px",
                                  lineHeight: "1.3",
                                  display: "-webkit-box",
                                  WebkitLineClamp: "2",
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                  color: "#111827",
                                }}
                              >
                                {c.title}
                              </span>
                              <span style={{ fontSize: "12px", fontWeight: "700", color: "#4B5563" }}>
                                {`Clip ${String(index + 1).padStart(2, "0")}`}
                              </span>
                              <span
                                style={{
                                  fontFamily: "'JetBrains Mono', monospace",
                                  fontSize: "12px",
                                  color: "#4B5563",
                                }}
                              >
                                {`${this.msToFormatted(c.start_ms).substring(3)} · ${c.duration_formatted || "00:58"}`}
                              </span>
                            </div>
                            <span style={chipStyle}>{reason}</span>
                            <button
                              type="button"
                              title={`Download Clip ${index + 1}`}
                              aria-label={`Download Clip ${index + 1}`}
                              onClick={(e) => this.handleDownloadSingleClip(c, e)}
                              style={{
                                background: "transparent",
                                border: "0",
                                color: "#4B5563",
                                padding: "6px",
                                borderRadius: "6px",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                transition: "all 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = "#047857";
                                e.currentTarget.style.background = "#E7F6EE";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = "#4B5563";
                                e.currentTarget.style.background = "transparent";
                              }}
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
                              </svg>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </aside>
              </div>
              )}
            </div>
          </main>
        </div>
      </>
    );
  }
}
