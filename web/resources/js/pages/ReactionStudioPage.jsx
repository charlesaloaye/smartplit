import AppSidebar from "../components/AppSidebar.jsx";
import ClipPlayer from "../components/ClipPlayer.jsx";
import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api } from "../lib/api.js";
import { auth } from "../lib/auth.js";
import {
  enumerateDevicesWithPermission,
  getLiveStream,
  attachStreamToVideo,
  createAudioLevelMeter,
  LiveMediaRecorder,
} from "../lib/media.js";

/* SmartSplit - Reaction Studio */
export default class ReactionStudioPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      layout: "split",
      corner: "br",
      sync: true,
      ducking: true,
      face_centre: true,
      recording: false,
      recordingSeconds: 0,
      sourceMode: "clip", // "clip" | "upload" | "url"
      sourceClipId: null,
      sourceClipTitle: "Select a clip to react to",
      sourceClipDuration: null,
      sourceAssetId: null,
      sourceUrl: "",
      sourceUrlInput: "",
      sourceVideoUrl: null,
      sourceThumbnailUrl: null,
      sourcePlatform: null,
      sourceVideoError: false,
      uploadingSource: false,
      inspectingUrl: false,
      showClipPickerModal: false,
      clipSearchTerm: "",
      userClips: [],
      loadingClips: false,
      recordingAssetId: null,
      submitting: false,
      statusMessage: null,
      user: auth.getUser(),

      // Real Media Devices State
      cameras: [],
      microphones: [],
      selectedCameraId: "default",
      selectedMicrophoneId: "default",
      hasMediaPermission: false,
      mediaError: null,
      enablingCamera: false,
      micLevel: 0,
      recordedBlobUrl: null,
      recordedBlob: null,
      uploadingTake: false,

      // AI Human Voice Reaction (Pro)
      reactionInputMode: "camera", // "camera" | "ai_voice"
      aiVoiceScript: "<gasp> Hold on, did you see that right there?! <short pause> <breath> Nobody expected this clip to end like THAT. <chuckle>",
      aiVoicePersona: "Fenrir",
      aiVoiceStyle: "excited_reaction",
      aiVoiceHumanizing: false,
      aiVoiceSynthesizing: false,
      aiVoiceAudioUrl: null,
    };

    this.cameraVideoRef = React.createRef();
    this.recordedVideoRef = React.createRef();
    this.sourceVideoRef = React.createRef();
    this.mediaStream = null;
    this.recorder = null;
    this.audioMeter = null;

    this.handleCreateReaction = this.handleCreateReaction.bind(this);
    this.handleToggleRecord = this.handleToggleRecord.bind(this);
    this.handleFileUpload = this.handleFileUpload.bind(this);
    this.handleSourceFileUpload = this.handleSourceFileUpload.bind(this);
    this.handleInspectSourceUrl = this.handleInspectSourceUrl.bind(this);
    this.handleSelectClip = this.handleSelectClip.bind(this);
    this.loadUserClips = this.loadUserClips.bind(this);
    this.handleCameraChange = this.handleCameraChange.bind(this);
    this.handleMicrophoneChange = this.handleMicrophoneChange.bind(this);
    this.initMediaDevices = this.initMediaDevices.bind(this);
    this.playSourceVideo = this.playSourceVideo.bind(this);
    this.pauseSourceVideo = this.pauseSourceVideo.bind(this);
    this.handleHumanizeReactionVoice = this.handleHumanizeReactionVoice.bind(this);
    this.handleSynthesizeReactionVoice = this.handleSynthesizeReactionVoice.bind(this);
    this.fileInputRef = React.createRef();
    this.sourceFileInputRef = React.createRef();
    this.recordTimer = null;
  }

  async handleHumanizeReactionVoice() {
    const raw = (this.state.aiVoiceScript || "").trim();
    if (!raw) return;
    this.setState({ aiVoiceHumanizing: true, statusMessage: null });
    try {
      const res = await api.voice.humanize({
        text: raw,
        style: this.state.aiVoiceStyle,
      });
      this.setState({
        aiVoiceHumanizing: false,
        aiVoiceScript: res.humanized_text || raw,
        statusMessage: { type: "success", text: "Reaction script humanized with spontaneous breath & vocal tags!" },
      });
    } catch (err) {
      this.setState({
        aiVoiceHumanizing: false,
        statusMessage: { type: "error", text: err.message || "Could not humanize reaction script." },
      });
    }
  }

  async handleSynthesizeReactionVoice() {
    const raw = (this.state.aiVoiceScript || "").trim();
    if (!raw) {
      this.setState({ statusMessage: { type: "error", text: "Write your reaction script first." } });
      return;
    }

    this.setState({ aiVoiceSynthesizing: true, statusMessage: null });
    try {
      const res = await api.voice.synthesize({
        text: raw,
        voice: this.state.aiVoicePersona,
        style: this.state.aiVoiceStyle,
        for_reaction: true,
        title: `AI Reaction to ${this.state.sourceClipTitle || "Clip"}`,
      });

      this.setState({
        aiVoiceSynthesizing: false,
        aiVoiceScript: res.script_text || raw,
        aiVoiceAudioUrl: res.audio_url || null,
        recordingAssetId: res.reaction_recording_asset_id || res.asset?.id || null,
        recordedBlobUrl: res.reaction_video_url || null,
        recordingSeconds: Math.round(res.duration || 5),
        statusMessage: {
          type: "success",
          text: `Human AI Reaction Take synthesized (${res.duration || 5}s)! Click "Create reaction video" below to merge.`,
        },
      });
    } catch (err) {
      this.setState({
        aiVoiceSynthesizing: false,
        statusMessage: { type: "error", text: err.message || "Could not synthesize AI voice reaction." },
      });
    }
  }

  async componentDidMount() {
    this.setState({ user: auth.getUser() });
    const params = new URLSearchParams(window.location.search);
    const clipId = params.get("clip_id");
    const clipTitle = params.get("title");
    const urlParam = params.get("url");
    const splitId = params.get("split_id");
    const recordingAssetParam = params.get("recording_asset_id");

    if (recordingAssetParam) {
      this.setState({
        reactionInputMode: "ai_voice",
        recordingAssetId: Number(recordingAssetParam) || recordingAssetParam,
        statusMessage: {
          type: "success",
          text: `Loaded AI Voice Reaction Take (#${recordingAssetParam}) from Voice Studio. Ready to merge!`,
        },
      });
    }

    if (urlParam) {
      this.setState({
        sourceMode: "url",
        sourceUrl: urlParam,
        sourceUrlInput: urlParam,
        sourceClipTitle: clipTitle || urlParam,
      });
      this.handleInspectSourceUrl(urlParam);
    } else if (clipId) {
      this.setState({
        sourceMode: "clip",
        sourceClipTitle: clipTitle || `Clip ${clipId} · Selected Highlight`,
      });
    }

    this.loadUserClips(splitId, clipId);
    this.initMediaDevices();
  }

  async loadUserClips(preferredSplitId = null, preferredClipId = null) {
    this.setState({ loadingClips: true });
    try {
      let clips = [];
      try {
        const res = await api.splits.getAllClips();
        if (res && Array.isArray(res.clips)) {
          clips = res.clips;
        }
      } catch (err) {
        const jobsRes = await api.splits.listJobs();
        const jobs = (jobsRes && jobsRes.jobs) || (Array.isArray(jobsRes) ? jobsRes : []);
        const completed = jobs.filter((j) => j.status === "completed" || j.status === "done");
        for (const job of completed.slice(0, 5)) {
          try {
            const cRes = await api.splits.getClips(job.split_id || job.id);
            const cList = (cRes && cRes.clips) || [];
            clips = clips.concat(cList.map((c) => ({ ...c, split_title: job.name || job.title })));
          } catch (e) {}
        }
      }

      if (preferredSplitId) {
        try {
          const splitClipsRes = await api.splits.getClips(preferredSplitId);
          if (splitClipsRes && Array.isArray(splitClipsRes.clips) && splitClipsRes.clips.length > 0) {
            const existingIds = new Set(clips.map((c) => String(c.id)));
            const newClips = splitClipsRes.clips.filter((c) => !existingIds.has(String(c.id)));
            clips = [...newClips, ...clips];
          }
        } catch (e) {}
      }

      this.setState({ userClips: clips, loadingClips: false });

      let chosen = null;
      if (preferredClipId) {
        chosen = clips.find((c) => String(c.id) === String(preferredClipId));
        if (!chosen) {
          try {
            const singleClipRes = await api.splits.getClip(preferredClipId);
            if (singleClipRes && singleClipRes.clip) {
              chosen = singleClipRes.clip;
              clips = [chosen, ...clips];
              this.setState({ userClips: clips });
            }
          } catch (e) {}
        }
      } else if (preferredSplitId) {
        chosen = clips.find((c) => String(c.split_id) === String(preferredSplitId));
      }

      if (!chosen && !this.state.sourceUrl && !this.state.sourceAssetId && clips.length > 0) {
        chosen = clips[0];
      }

      if (chosen) {
        this.setState({
          sourceMode: "clip",
          sourceClipId: chosen.id,
          sourceClipTitle: chosen.title || `Clip #${chosen.id}`,
          sourceClipDuration: chosen.duration_formatted || (chosen.duration_ms ? `${Math.round(chosen.duration_ms / 1000)}s` : null),
          sourceVideoUrl: chosen.video_url || null,
          sourceThumbnailUrl: chosen.thumbnail_url || null,
          sourceAssetId: chosen.asset_id || null,
          sourceVideoError: false,
          statusMessage: {
            type: "success",
            text: `Loaded clip: "${chosen.title || `Clip #${chosen.id}`}". Ready for reaction!`,
          },
        });
      }
    } catch (e) {
      console.warn("Could not load user clips:", e);
      this.setState({ loadingClips: false });
    }
  }

  async handleInspectSourceUrl(urlToInspect) {
    const url = urlToInspect || this.state.sourceUrlInput;
    if (!url) return;

    this.setState({
      inspectingUrl: true,
      sourceMode: "url",
      sourceUrl: url,
      statusMessage: { type: "info", text: "Inspecting video URL..." },
    });

    try {
      const data = await api.media.inspect({ url });
      this.setState({
        inspectingUrl: false,
        sourceClipTitle: data.title || url,
        sourceClipDuration: data.duration_formatted || (data.duration ? `${data.duration}s` : null),
        sourceThumbnailUrl: data.thumbnail_url || null,
        sourcePlatform: data.platform || null,
        sourceClipId: null,
        statusMessage: {
          type: "success",
          text: `Loaded video: "${data.title || url}". Ready for reaction!`,
        },
      });

      // Background download to prepare local asset
      api.media.download({ url })
        .then((res) => {
          if (res?.job?.output?.asset_id) {
            this.setState({ sourceAssetId: res.job.output.asset_id });
          }
        })
        .catch(() => {});
    } catch (err) {
      this.setState({
        inspectingUrl: false,
        statusMessage: {
          type: "error",
          text: err.message || "Could not inspect video link. Check that it is public and accessible.",
        },
      });
    }
  }

  async handleSourceFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    this.setState({
      uploadingSource: true,
      sourceMode: "upload",
      sourceVideoUrl: previewUrl,
      sourceThumbnailUrl: null,
      sourceVideoError: false,
      sourceClipTitle: file.name,
      sourceClipId: null,
      sourceUrl: null,
      statusMessage: { type: "info", text: `Uploading source video "${file.name}" to react to...` },
    });

    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await api.uploads.upload(formData);
      if (res.asset?.id) {
        this.setState({
          sourceAssetId: res.asset.id,
          uploadingSource: false,
          sourceClipDuration: res.asset.duration_formatted || `${Math.round(res.asset.duration || 60)}s`,
          statusMessage: {
            type: "success",
            text: `Source video "${file.name}" uploaded successfully! Ready to react.`,
          },
        });
      } else {
        this.setState({
          uploadingSource: false,
          statusMessage: { type: "success", text: `Source video "${file.name}" ready!` },
        });
      }
    } catch (err) {
      this.setState({
        uploadingSource: false,
        statusMessage: { type: "error", text: err.message || "Failed to upload source video." },
      });
    }
  }

  handleSelectClip(clip) {
    this.setState({
      sourceMode: "clip",
      sourceClipId: clip.id,
      sourceAssetId: null,
      sourceUrl: null,
      sourceClipTitle: clip.title || `Clip #${clip.id}`,
      sourceClipDuration: clip.duration_formatted || (clip.duration_ms ? `${Math.round(clip.duration_ms / 1000)}s` : null),
      sourceVideoUrl: clip.video_url || null,
      sourceThumbnailUrl: clip.thumbnail_url || null,
      sourceVideoError: false,
      showClipPickerModal: false,
      statusMessage: {
        type: "success",
        text: `Selected clip: "${clip.title || `Clip #${clip.id}`}"`,
      },
    });
  }

  componentDidUpdate(prevProps, prevState) {
    if (
      this.mediaStream &&
      this.cameraVideoRef.current &&
      this.cameraVideoRef.current.srcObject !== this.mediaStream
    ) {
      attachStreamToVideo(this.cameraVideoRef.current, this.mediaStream);
    }
  }

  componentWillUnmount() {
    if (this.recordTimer) clearInterval(this.recordTimer);
    this.pauseSourceVideo();
    if (this.audioMeter) this.audioMeter.stop();
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
    }
    if (this.state.recordedBlobUrl) {
      URL.revokeObjectURL(this.state.recordedBlobUrl);
    }
  }

  playSourceVideo() {
    if (this.sourceVideoRef && this.sourceVideoRef.current) {
      try {
        const p = this.sourceVideoRef.current.play();
        if (p && typeof p.catch === "function") {
          p.catch((e) => {
            console.info("Source video auto-play prevented or user interaction required:", e);
          });
        }
      } catch (err) {
        console.warn("Could not play source video:", err);
      }
    }
  }

  pauseSourceVideo() {
    if (this.sourceVideoRef && this.sourceVideoRef.current) {
      try {
        this.sourceVideoRef.current.pause();
      } catch (err) {
        console.warn("Could not pause source video:", err);
      }
    }
  }

  async initMediaDevices() {
    try {
      const res = await enumerateDevicesWithPermission({ video: true, audio: true, onlyIfGranted: true });
      const defaultCam = res.cameras[0]?.value || "default";
      const defaultMic = res.microphones[0]?.value || "default";

      this.setState({
        cameras: res.cameras,
        microphones: res.microphones,
        selectedCameraId: defaultCam,
        selectedMicrophoneId: defaultMic,
        hasMediaPermission: !!res.stream,
      });

      if (res.stream) {
        this.setMediaStream(res.stream);
      }
    } catch (err) {
      console.warn("Could not initialize media devices in reaction studio:", err);
      this.setState({ mediaError: err.message });
    }
  }

  handleEnableCamera = async () => {
    this.setState({
      enablingCamera: true,
      mediaError: null,
      statusMessage: { type: "info", text: "Connecting to camera & microphone..." },
    });

    try {
      const stream = await getLiveStream({
        videoDeviceId: this.state.selectedCameraId,
        audioDeviceId: this.state.selectedMicrophoneId,
        video: true,
        audio: true,
      });

      this.setMediaStream(stream);
      this.setState({
        hasMediaPermission: true,
        enablingCamera: false,
        mediaError: null,
        statusMessage: { type: "success", text: "Camera connected successfully! Ready to record your reaction take." },
      });

      // Refresh real hardware device lists now that permission is granted
      const res = await enumerateDevicesWithPermission({ video: true, audio: true, onlyIfGranted: true });
      if (res.cameras && res.cameras.length > 0) {
        this.setState({
          cameras: res.cameras,
          microphones: res.microphones,
          selectedCameraId: res.cameras[0].value,
          selectedMicrophoneId: res.microphones[0]?.value || "default",
        });
      }
    } catch (err) {
      const isDenied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";
      if (isDenied) {
        console.info("Camera permission prompt cancelled or blocked by browser.");
      } else {
        console.warn("Failed to enable camera:", err);
      }
      let errorMsg = "Could not access camera. Please check your browser permissions.";
      if (isDenied) {
        errorMsg = "Camera access was blocked by your browser. Please click the lock or camera icon in your address bar (URL bar), set Camera and Microphone to 'Allow', and click Enable Camera again.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errorMsg = "No webcam or microphone detected. Please connect a camera and try again.";
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        errorMsg = "Camera is currently in use by another application (e.g. Zoom, FaceTime, or another browser window). Please close it and retry.";
      } else if (err.message) {
        errorMsg = `Camera error: ${err.message}`;
      }

      this.setState({
        enablingCamera: false,
        hasMediaPermission: false,
        mediaError: errorMsg,
        statusMessage: { type: "error", text: errorMsg },
      });
    }
  }

  async startMediaStream(camId, micId) {
    try {
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
      }
      if (this.audioMeter) {
        this.audioMeter.stop();
      }

      const stream = await getLiveStream({
        videoDeviceId: camId || this.state.selectedCameraId,
        audioDeviceId: micId || this.state.selectedMicrophoneId,
      });

      this.setMediaStream(stream);
      this.setState({ hasMediaPermission: true, mediaError: null });
    } catch (err) {
      const isDenied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";
      if (isDenied) {
        console.info("Camera/microphone permission not granted or cancelled by user:", err.message);
      } else {
        console.warn("Failed to start media stream in reaction studio:", err);
      }
      this.setState({
        hasMediaPermission: false,
        mediaError: isDenied
          ? "Camera access is not permitted. Click 'Enable Camera' to grant access."
          : err.message,
      });
    }
  }

  setMediaStream(stream) {
    this.mediaStream = stream;
    if (this.cameraVideoRef.current) {
      attachStreamToVideo(this.cameraVideoRef.current, stream);
    }
    if (this.audioMeter) {
      this.audioMeter.stop();
    }
    this.audioMeter = createAudioLevelMeter(stream, (level) => {
      this.setState({ micLevel: level });
    });
  }

  handleCameraChange(e) {
    const val = typeof e === "string" ? e : e?.target?.value || e?.value;
    if (!val) return;
    this.setState({ selectedCameraId: val });
    if (this.mediaStream) {
      this.startMediaStream(val, this.state.selectedMicrophoneId);
    }
  }

  handleMicrophoneChange(e) {
    const val = typeof e === "string" ? e : e?.target?.value || e?.value;
    if (!val) return;
    this.setState({ selectedMicrophoneId: val });
    if (this.mediaStream) {
      this.startMediaStream(this.state.selectedCameraId, val);
    }
  }

  async handleToggleRecord() {
    if (!this.state.recording) {
      if (!this.mediaStream) {
        await this.handleEnableCamera();
        if (!this.mediaStream) {
          return;
        }
      }

      try {
        this.recorder = new LiveMediaRecorder(this.mediaStream);
        this.recorder.start();
        this.playSourceVideo();
        this.setState({
          recording: true,
          recordingSeconds: 0,
          recordedBlobUrl: null,
          statusMessage: { type: "info", text: "Recording reaction take from your live camera..." },
        });

        this.recordTimer = setInterval(() => {
          this.setState((prev) => ({ recordingSeconds: prev.recordingSeconds + 1 }));
        }, 1000);
      } catch (err) {
        this.pauseSourceVideo();
        this.setState({ statusMessage: { type: "error", text: err.message || "Failed to start camera recording." } });
      }
    } else {
      if (this.recordTimer) clearInterval(this.recordTimer);
      this.pauseSourceVideo();
      this.setState({
        recording: false,
        uploadingTake: true,
        statusMessage: { type: "info", text: "Finalizing and uploading reaction take..." },
      });

      try {
        const take = await this.recorder.stop();
        const blobUrl = URL.createObjectURL(take.blob);
        this.setState({
          recordedBlobUrl: blobUrl,
          recordedBlob: take.blob,
          recordingSeconds: take.durationSec,
        });

        // Automatically upload the real recorded video
        const formData = new FormData();
        formData.append("video", take.file);
        const res = await api.uploads.upload(formData);

        if (res.asset?.id) {
          this.setState({
            recordingAssetId: res.asset.id,
            uploadingTake: false,
            statusMessage: {
              type: "success",
              text: `Take recorded (${take.durationSec}s, ${(take.sizeBytes / 1024 / 1024).toFixed(1)}MB) and saved as Asset #${res.asset.id}! Ready for composition.`,
            },
          });
        } else {
          this.setState({
            uploadingTake: false,
            statusMessage: { type: "success", text: `Take recorded (${take.durationSec}s). Ready for composition!` },
          });
        }
      } catch (err) {
        this.setState({
          uploadingTake: false,
          statusMessage: { type: "error", text: err.message || "Could not finalize recording take." },
        });
      }
    }
  }

  async handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    this.setState({
      recordedBlobUrl: previewUrl,
      uploadingTake: true,
      statusMessage: { type: "info", text: `Uploading reaction recording "${file.name}"...` },
    });
    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await api.uploads.upload(formData);
      if (res.asset?.id) {
        this.setState({
          recordingAssetId: res.asset.id,
          uploadingTake: false,
          statusMessage: { type: "success", text: `Reaction video "${file.name}" uploaded successfully! Ready for composition.` },
        });
      } else {
        this.setState({
          uploadingTake: false,
          statusMessage: { type: "success", text: `Reaction video "${file.name}" ready!` },
        });
      }
    } catch (err) {
      this.setState({
        uploadingTake: false,
        statusMessage: { type: "error", text: err.message || "Failed to upload reaction recording." },
      });
    }
  }

  async handleCreateReaction() {
    this.setState({ submitting: true, statusMessage: null });
    try {
      if (!this.state.recordingAssetId) {
        throw new Error("Please record your reaction take with the camera or upload a reaction video first.");
      }

      const payload = {
        layout: this.state.layout,
        bubble_corner: this.state.corner,
        ducking: this.state.ducking,
        face_centre: this.state.face_centre,
        recording_asset_id: this.state.recordingAssetId,
      };

      if (this.state.sourceMode === "upload") {
        if (!this.state.sourceAssetId && this.state.uploadingSource) {
          throw new Error("Source video is still uploading. Please wait a moment.");
        }
        if (!this.state.sourceAssetId) {
          throw new Error("Please upload a video to react to.");
        }
        payload.source_asset_id = this.state.sourceAssetId;
      } else if (this.state.sourceMode === "url") {
        const url = this.state.sourceUrl || this.state.sourceUrlInput;
        if (!url) {
          throw new Error("Please paste a valid video URL to react to.");
        }
        if (this.state.sourceAssetId) {
          payload.source_asset_id = this.state.sourceAssetId;
        } else {
          payload.source_url = url;
        }
      } else {
        if (this.state.sourceClipId) {
          payload.source_clip_id = this.state.sourceClipId;
        } else if (this.state.sourceAssetId) {
          payload.source_asset_id = this.state.sourceAssetId;
        } else if (this.state.userClips && this.state.userClips.length > 0) {
          payload.source_clip_id = this.state.userClips[0].id;
        } else {
          throw new Error("Please select a clip to react to.");
        }
      }

      const res = await api.reactions.create(payload);

      this.setState({
        submitting: false,
        statusMessage: { type: "success", text: res.message || "Reaction composition job started! Redirecting to Jobs..." },
      });

      const jobUuid = (res && res.job && res.job.uuid) ? res.job.uuid : "";
      setTimeout(() => {
        window.location.href = jobUuid
          ? `/app/jobs?highlight=${encodeURIComponent(jobUuid)}&autodownload=1`
          : "/app/jobs";
      }, 1200);
    } catch (err) {
      this.setState({
        submitting: false,
        statusMessage: { type: "error", text: err.message || "Failed to create reaction video." },
      });
    }
  }

  renderSourcePreview(customStyle = {}) {
    const { sourceVideoUrl, sourceThumbnailUrl, sourceClipTitle, sourceClipDuration, sourceVideoError } = this.state;
    if (sourceVideoUrl && !sourceVideoError) {
      return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#0F1A15", ...customStyle }}>
          <ClipPlayer
            ref={this.sourceVideoRef}
            src={sourceVideoUrl}
            poster={sourceThumbnailUrl}
            label={sourceClipTitle || "Reaction Source"}
            onError={() => this.setState({ sourceVideoError: true })}
          />
        </div>
      );
    }
    if (sourceThumbnailUrl) {
      return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#0F1A15", ...customStyle }}>
          <img
            src={sourceThumbnailUrl}
            alt={sourceClipTitle}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              left: "8px",
              right: "8px",
              background: "rgba(0, 0, 0, 0.72)",
              backdropFilter: "blur(6px)",
              padding: "6px 10px",
              borderRadius: "8px",
              color: "#FFFFFF",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: "12px", fontWeight: "700", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {sourceClipTitle}
            </span>
            {sourceClipDuration && (
              <span style={{ fontSize: "11px", color: "#34D399", fontWeight: "700", marginLeft: "6px" }}>
                {sourceClipDuration}
              </span>
            )}
          </div>
        </div>
      );
    }
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #13241C 0%, #0F1A15 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#FFFFFF",
          padding: "20px",
          textAlign: "center",
          gap: "8px",
          ...customStyle,
        }}
      >
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: "rgba(52, 211, 153, 0.15)",
            border: "1px solid rgba(52, 211, 153, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#34D399",
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
        </div>
        <span style={{ fontSize: "13px", fontWeight: "700", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "90%", color: "#FFFFFF" }}>
          {sourceClipTitle || "Select a clip to react to"}
        </span>
        {sourceClipDuration && (
          <span style={{ fontSize: "11px", color: "#34D399", fontFamily: "'JetBrains Mono', monospace", fontWeight: "600" }}>
            {sourceClipDuration}
          </span>
        )}
      </div>
    );
  }

  renderReactionPreview(borderRadius = null) {
    const { recordedBlobUrl, recording, hasMediaPermission, enablingCamera, mediaError } = this.state;
    if (recordedBlobUrl && !recording) {
      return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", borderRadius: borderRadius || 0 }}>
          <video
            src={recordedBlobUrl}
            autoPlay
            loop
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: borderRadius || 0,
            }}
          />
          <span
            style={{
              position: "absolute",
              bottom: "8px",
              left: "8px",
              background: "rgba(6, 95, 70, 0.88)",
              backdropFilter: "blur(4px)",
              color: "#FFFFFF",
              fontSize: "10px",
              fontWeight: "700",
              padding: "2px 7px",
              borderRadius: "6px",
              letterSpacing: "0.02em",
              pointerEvents: "none",
              zIndex: 5,
            }}
          >
            {"Take ready"}
          </span>
        </div>
      );
    }

    return (
      <>
        <video
          ref={this.cameraVideoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            borderRadius: borderRadius || 0,
            display: hasMediaPermission ? "block" : "none",
          }}
        />
        {!hasMediaPermission && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", padding: borderRadius ? "8px" : "16px", textAlign: "center" }}>
            <button
              type="button"
              onClick={this.handleEnableCamera}
              disabled={enablingCamera}
              title="Click to enable camera"
              style={
                borderRadius
                  ? {
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "4px",
                    }
                  : {
                      padding: "9px 18px",
                      borderRadius: "10px",
                      border: "none",
                      background: "#047857",
                      color: "#FFFFFF",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      boxShadow: "0 2px 8px rgba(4,120,87,0.35)",
                    }
              }
            >
              <svg width={borderRadius ? "24" : "15"} height={borderRadius ? "24" : "15"} viewBox="0 0 24 24" fill="none" stroke={borderRadius ? "#34D399" : "currentColor"} strokeWidth="2">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              <span style={{ color: borderRadius ? "#34D399" : "#FFFFFF", fontSize: borderRadius ? "10px" : "13px", fontWeight: "700" }}>
                {enablingCamera ? "Connecting..." : borderRadius ? "Enable" : "Enable Camera"}
              </span>
            </button>
            {!borderRadius && mediaError && (
              <span style={{ fontSize: "11px", color: "#FCA5A5", maxWidth: "260px", lineHeight: "1.3" }}>
                {mediaError}
              </span>
            )}
          </div>
        )}
      </>
    );
  }

  renderVals() {
    var self = this;
    var layout = this.state.layout || "split";
    var corner = this.state.corner || "br";
    var cardBase =
      "display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 6px; border-radius: 14px; cursor: pointer; ";
    var on = cardBase + "background: #E7F6EE; border: 2px solid #047857;";
    var off = cardBase + "background: #FFFFFF; border: 2px solid #E3E6EC;";
    var dark = "background: #4B5563; border-radius: 2px;";
    var mint = "background: #6CC39C; border-radius: 2px;";

    var iconCornerPos = {
      tl: "top: 2px; left: 2px; bottom: auto; right: auto;",
      tr: "top: 2px; right: 2px; bottom: auto; left: auto;",
      bl: "bottom: 2px; left: 2px; top: auto; right: auto;",
      br: "bottom: 2px; right: 2px; top: auto; left: auto;",
    };

    var defs = [
      {
        id: "pip",
        label: "Bubble (9:16)",
        sublabel: "Vertical · Shorts/Reels",
        icon: "width: 24px; height: 40px; position: relative; " + dark,
        a: "",
        b:
          "position: absolute; " +
          (iconCornerPos[corner] || iconCornerPos.br) +
          " width: 10px; height: 10px; border-radius: 5px; background: #6CC39C;",
      },
      {
        id: "bubble_horizontal",
        label: "Bubble (16:9)",
        sublabel: "Landscape · YouTube",
        icon: "width: 44px; height: 26px; margin: 7px 0; position: relative; " + dark,
        a: "",
        b:
          "position: absolute; " +
          (iconCornerPos[corner] || iconCornerPos.br) +
          " width: 9px; height: 9px; border-radius: 5px; background: #6CC39C;",
      },
      {
        id: "split",
        label: "Stacked (9:16)",
        sublabel: "Vertical · Top/Bottom",
        icon: "width: 24px; height: 40px; display: flex; flex-direction: column; gap: 2px;",
        a: "flex: 1; " + dark,
        b: "flex: 1; " + mint,
      },
      {
        id: "side",
        label: "Side by Side (16:9)",
        sublabel: "Landscape · Left/Right",
        icon: "width: 44px; height: 26px; margin: 7px 0; display: flex; gap: 2px;",
        a: "flex: 1; " + dark,
        b: "flex: 1; " + mint,
      },
    ];
    var layouts = defs.map(function (d) {
      return {
        label: d.label,
        sublabel: d.sublabel,
        on: d.id === layout,
        style: d.id === layout ? on : off,
        iconStyle: d.icon,
        a: d.a,
        b: d.b,
        pick: function () {
          self.setState({ layout: d.id });
        },
      };
    });
    var pos = {
      tl: "top: 14px; left: 14px; bottom: auto; right: auto;",
      tr: "top: 14px; right: 14px; bottom: auto; left: auto;",
      bl: "bottom: 40px; left: 14px; top: auto; right: auto;",
      br: "bottom: 40px; right: 14px; top: auto; left: auto;",
    };
    var names = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
    var dotPos = {
      tl: "top: 4px; left: 4px; bottom: auto; right: auto;",
      tr: "top: 4px; right: 4px; bottom: auto; left: auto;",
      bl: "bottom: 4px; left: 4px; top: auto; right: auto;",
      br: "bottom: 4px; right: 4px; top: auto; left: auto;",
    };
    var corners = ["tl", "tr", "bl", "br"].map(function (k) {
      var sel = k === corner;
      return {
        id: k,
        label: names[k],
        on: sel,
        style:
          "position: relative; width: 44px; height: 44px; border-radius: 10px; cursor: pointer; " +
          (sel ? "background: #E7F6EE; border: 2px solid #047857;" : "background: #FFFFFF; border: 1.5px solid #CBD2DC;"),
        dot:
          "position: absolute; " +
          dotPos[k] +
          " width: 10px; height: 10px; border-radius: 5px; background: " +
          (sel ? "#047857" : "#9AA3AF") +
          ";",
        pick: function () {
          self.setState({ corner: k });
        },
      };
    });
    var isLandscape = layout === "side" || layout === "bubble_horizontal";
    var isSide = layout === "side";
    var isPip = layout === "pip" || layout === "bubble_horizontal";
    var frameStyle =
      "position: relative; overflow: hidden; border-radius: 16px; box-shadow: 0 20px 40px -12px rgba(16,24,40,0.35); background: #111827; " +
      (isLandscape ? "width: 520px; max-width: 100%; aspect-ratio: 16 / 9;" : "width: 300px; aspect-ratio: 9 / 16;");
    return {
      layouts: layouts,
      corners: corners,
      selectedCornerLabel: names[corner] || "Bottom right",
      isSplit: layout === "split",
      isPip: isPip,
      isSide: isSide,
      isLandscape: isLandscape,
      frameStyle: frameStyle,
      pipStyle:
        "position: absolute; " +
        pos[corner] +
        " width: " + (isLandscape ? "96px;" : "88px;") +
        " height: " + (isLandscape ? "96px;" : "88px;") +
        " border-radius: 50%; overflow: hidden; border: 3px solid #FFFFFF; box-shadow: 0 4px 12px rgba(0,0,0,0.25); background: #CFEFDF; display: flex; align-items: center; justify-content: center;",
      frameLabel: isLandscape ? "16:9 · 1080p Landscape" : "9:16 · Vertical",
      previewLabel: "Reaction preview in " + (isSide ? "side by side 16:9" : isPip ? (isLandscape ? "bubble 16:9" : "bubble 9:16") : "stacked 9:16") + " layout",
    };
  }

  render() {
    const v = this.renderVals() || {};
    const { recording, recordingSeconds, submitting, statusMessage, user, sourceClipTitle } = this.state;

    return (
      <>
        <input
          type="file"
          ref={this.fileInputRef}
          onChange={this.handleFileUpload}
          accept="video/*"
          style={{ display: "none" }}
        />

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
          <AppSidebar current="reaction" />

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
                  <h1 style={{ margin: "0", fontWeight: "800", fontSize: "34px", letterSpacing: "-0.03em" }}>
                    {"Reaction Studio"}
                  </h1>
                  <p style={{ margin: "0", color: "#4B5563" }}>
                    {"Record yourself once. We lay it out, sync the audio and export a ready-to-post reaction."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={this.handleCreateReaction}
                  disabled={submitting}
                  style={{
                    minHeight: "48px",
                    boxSizing: "border-box",
                    padding: "0 22px",
                    borderRadius: "12px",
                    border: "0",
                    background: "#047857",
                    color: "#FFFFFF",
                    boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                    fontWeight: "700",
                    fontSize: "15px",
                    cursor: submitting ? "wait" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" strokeOpacity="0.25"></circle>
                        <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="0.75"></path>
                      </svg>
                      {"Queuing reaction..."}
                    </>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9"></circle>
                        <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"></path>
                      </svg>
                      {"Create reaction video"}
                    </>
                  )}
                </button>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
                {/* Preview Frame */}
                <section
                  aria-label="Preview"
                  style={{
                    flex: "999 1 520px",
                    minWidth: "0",
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "24px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 style={{ margin: "0", fontWeight: "800", fontSize: "18px", letterSpacing: "-0.02em" }}>
                      {"Preview"}
                    </h2>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", color: "#4B5563" }}>
                      {v.frameLabel}
                    </span>
                  </div>

                  <div
                    style={{
                      background: "#F2F4F3",
                      borderRadius: "18px",
                      padding: "28px",
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      role="img"
                      aria-label={v.previewLabel}
                      style={{
                        ...css(v.frameStyle),
                        display: "flex",
                        flexDirection: v.isSplit ? "column" : "row",
                        position: "relative",
                      }}
                    >
                      {/* Persistent Source Video Container */}
                      <div
                        style={{
                          width: v.isSide ? "50%" : "100%",
                          height: v.isSplit ? "50%" : "100%",
                          position: "relative",
                          overflow: "hidden",
                          transition: "width 0.2s ease, height 0.2s ease",
                          flexShrink: 0,
                        }}
                      >
                        {this.renderSourcePreview()}
                      </div>

                      {/* Persistent Reaction Camera / Bubble Container */}
                      <div
                        style={{
                          ...(v.isPip
                            ? {
                                ...css(v.pipStyle),
                                zIndex: 5,
                              }
                            : {
                                width: v.isSide ? "50%" : "100%",
                                height: v.isSplit ? "50%" : "100%",
                                position: "relative",
                                overflow: "hidden",
                                background: "#0F1A15",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                transition: "width 0.2s ease, height 0.2s ease",
                                flexShrink: 0,
                              }),
                        }}
                      >
                        {this.renderReactionPreview(v.isPip ? "50%" : "0")}
                      </div>

                      {recording && (
                        <span
                          style={{
                            position: "absolute",
                            top: "12px",
                            right: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            background: "#DC2626",
                            color: "#FFFFFF",
                            fontSize: "11px",
                            fontWeight: "800",
                            padding: "3px 8px",
                            borderRadius: "999px",
                            zIndex: 10,
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "3px",
                              background: "#FFFFFF",
                              animation: "ss-pulse 1s infinite",
                            }}
                          />
                          {`REC ${recordingSeconds}s`}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                {/* Controls & Configuration Steps */}
                <aside
                  aria-label="Reaction controls"
                  style={{
                    flex: "1 1 360px",
                    minWidth: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                  }}
                >
                  {/* Step 1: Video to React To */}
                  <section
                    aria-labelledby="r-step1"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h2
                        id="r-step1"
                        style={{
                          margin: "0",
                          fontSize: "13px",
                          fontWeight: "800",
                          color: "#4B5563",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        {"1 · Video to react to"}
                      </h2>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          background: "#E7F6EE",
                          color: "#047857",
                        }}
                      >
                        {this.state.sourceMode === "upload" ? "Uploaded Video" : this.state.sourceMode === "url" ? "Pasted Link" : "Split Clip"}
                      </span>
                    </div>

                    {/* Mode selector pills */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "4px", background: "#F3F4F6", padding: "3px", borderRadius: "12px" }}>
                      <button
                        type="button"
                        onClick={() => this.setState({ sourceMode: "clip" })}
                        style={{
                          padding: "7px 4px",
                          borderRadius: "9px",
                          border: "none",
                          background: this.state.sourceMode === "clip" ? "#FFFFFF" : "transparent",
                          color: this.state.sourceMode === "clip" ? "#111827" : "#4B5563",
                          fontWeight: this.state.sourceMode === "clip" ? "700" : "500",
                          fontSize: "11.5px",
                          letterSpacing: "-0.01em",
                          whiteSpace: "nowrap",
                          minWidth: "0",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                          boxShadow: this.state.sourceMode === "clip" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                          <circle cx="6" cy="6" r="3"></circle>
                          <circle cx="6" cy="18" r="3"></circle>
                          <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
                        </svg>
                        <span>{"Split Clip"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => this.setState({ sourceMode: "upload" })}
                        style={{
                          padding: "7px 4px",
                          borderRadius: "9px",
                          border: "none",
                          background: this.state.sourceMode === "upload" ? "#FFFFFF" : "transparent",
                          color: this.state.sourceMode === "upload" ? "#111827" : "#4B5563",
                          fontWeight: this.state.sourceMode === "upload" ? "700" : "500",
                          fontSize: "11.5px",
                          letterSpacing: "-0.01em",
                          whiteSpace: "nowrap",
                          minWidth: "0",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                          boxShadow: this.state.sourceMode === "upload" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                          <polyline points="17 8 12 3 7 8"></polyline>
                          <line x1="12" y1="3" x2="12" y2="15"></line>
                        </svg>
                        <span>{"Upload Video"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => this.setState({ sourceMode: "url" })}
                        style={{
                          padding: "7px 4px",
                          borderRadius: "9px",
                          border: "none",
                          background: this.state.sourceMode === "url" ? "#FFFFFF" : "transparent",
                          color: this.state.sourceMode === "url" ? "#111827" : "#4B5563",
                          fontWeight: this.state.sourceMode === "url" ? "700" : "500",
                          fontSize: "11.5px",
                          letterSpacing: "-0.01em",
                          whiteSpace: "nowrap",
                          minWidth: "0",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "4px",
                          boxShadow: this.state.sourceMode === "url" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                        </svg>
                        <span>{"Paste Link"}</span>
                      </button>
                    </div>

                    {/* Mode 1: Split Clip */}
                    {this.state.sourceMode === "clip" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <div style={{ display: "flex", gap: "12px", alignItems: "center", background: "#F9FAFB", padding: "10px", borderRadius: "12px", border: "1px solid #E5E7EB" }}>
                          {this.state.sourceThumbnailUrl ? (
                            <img
                              src={this.state.sourceThumbnailUrl}
                              alt=""
                              style={{ width: "42px", height: "56px", borderRadius: "6px", objectFit: "cover" }}
                            />
                          ) : (
                            <div
                              style={{
                                flex: "0 0 42px",
                                height: "56px",
                                borderRadius: "6px",
                                background: "repeating-linear-gradient(135deg, #2B3340 0 8px, #313A48 8px 16px)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6CC39C" strokeWidth="2">
                                <circle cx="6" cy="6" r="3"></circle>
                                <circle cx="6" cy="18" r="3"></circle>
                                <path d="M8.1 8.1 20 20M8.1 15.9 20 4"></path>
                              </svg>
                            </div>
                          )}
                          <div style={{ flex: "1", minWidth: "0" }}>
                            <p style={{ margin: "0", fontWeight: "700", fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {this.state.sourceClipTitle}
                            </p>
                            <p
                              style={{
                                margin: "2px 0 0",
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: "12px",
                                color: "#4B5563",
                              }}
                            >
                              {this.state.sourceClipDuration ? `${this.state.sourceClipDuration} · Split Clip` : "SmartSplit Clip"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => this.setState({ showClipPickerModal: true })}
                            style={{
                              minHeight: "36px",
                              padding: "0 12px",
                              borderRadius: "8px",
                              border: "1px solid #CBD2DC",
                              background: "#FFFFFF",
                              color: "#111827",
                              fontSize: "13px",
                              fontWeight: "700",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            {"Browse"}
                          </button>
                        </div>
                        {this.state.userClips.length > 0 && (
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <span style={{ fontSize: "12px", color: "#6B7280" }}>
                              {`${this.state.userClips.length} split clips available in library`}
                            </span>
                            <button
                              type="button"
                              onClick={() => this.setState({ showClipPickerModal: true })}
                              style={{
                                background: "none",
                                border: "none",
                                color: "#047857",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                padding: 0,
                              }}
                            >
                              {"View all clips →"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Mode 2: Upload Video to React To */}
                    {this.state.sourceMode === "upload" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <input
                          type="file"
                          ref={this.sourceFileInputRef}
                          accept="video/mp4,video/quicktime,video/webm"
                          onChange={this.handleSourceFileUpload}
                          style={{ display: "none" }}
                        />
                        {this.state.sourceAssetId || this.state.sourceVideoUrl ? (
                          <div style={{ display: "flex", gap: "12px", alignItems: "center", background: "#ECFDF5", padding: "12px", borderRadius: "12px", border: "1px solid #A7F3D0" }}>
                            <div style={{ width: "36px", height: "36px", borderRadius: "18px", background: "#047857", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ margin: 0, fontWeight: "700", fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#065F46" }}>
                                {this.state.sourceClipTitle}
                              </p>
                              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#047857", fontWeight: "600" }}>
                                {this.state.uploadingSource ? "Uploading & verifying..." : "Ready to react to"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => this.sourceFileInputRef.current?.click()}
                              style={{
                                minHeight: "34px",
                                padding: "0 12px",
                                borderRadius: "8px",
                                border: "1px solid #047857",
                                background: "#FFFFFF",
                                color: "#047857",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                              }}
                            >
                              {"Replace"}
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => this.sourceFileInputRef.current?.click()}
                            style={{
                              border: "2px dashed #CBD2DC",
                              borderRadius: "14px",
                              padding: "20px 16px",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "8px",
                              cursor: "pointer",
                              background: "#F9FAFB",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <div style={{ width: "40px", height: "40px", borderRadius: "20px", background: "#E5E7EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="2">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <polyline points="17 8 12 3 7 8"></polyline>
                                <line x1="12" y1="3" x2="12" y2="15"></line>
                              </svg>
                            </div>
                            <div style={{ textAlign: "center" }}>
                              <p style={{ margin: 0, fontWeight: "700", fontSize: "13px", color: "#111827" }}>
                                {"Click to upload video to react to"}
                              </p>
                              <p style={{ margin: "2px 0 0", fontSize: "11px", color: "#6B7280" }}>
                                {"MP4, MOV, or WebM · up to 500MB"}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Mode 3: Paste Link */}
                    {this.state.sourceMode === "url" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <input
                            type="url"
                            placeholder="Paste YouTube, TikTok, Instagram, Twitter link..."
                            value={this.state.sourceUrlInput}
                            onChange={(e) => this.setState({ sourceUrlInput: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                this.handleInspectSourceUrl(this.state.sourceUrlInput);
                              }
                            }}
                            style={{
                              flex: 1,
                              minHeight: "40px",
                              padding: "0 12px",
                              borderRadius: "10px",
                              border: "1px solid #CBD2DC",
                              fontSize: "13px",
                              outline: "none",
                            }}
                          />
                          <button
                            type="button"
                            disabled={this.state.inspectingUrl || !this.state.sourceUrlInput}
                            onClick={() => this.handleInspectSourceUrl(this.state.sourceUrlInput)}
                            style={{
                              minHeight: "40px",
                              padding: "0 14px",
                              borderRadius: "10px",
                              border: "none",
                              background: "#047857",
                              color: "#FFFFFF",
                              fontWeight: "700",
                              fontSize: "13px",
                              cursor: this.state.inspectingUrl ? "not-allowed" : "pointer",
                              opacity: this.state.inspectingUrl || !this.state.sourceUrlInput ? 0.6 : 1,
                            }}
                          >
                            {this.state.inspectingUrl ? "Loading..." : "Load"}
                          </button>
                        </div>
                        {this.state.sourceUrl && (
                          <div style={{ display: "flex", gap: "10px", alignItems: "center", background: "#F9FAFB", padding: "10px", borderRadius: "10px", border: "1px solid #E5E7EB" }}>
                            {this.state.sourceThumbnailUrl && (
                              <img src={this.state.sourceThumbnailUrl} alt="" style={{ width: "42px", height: "42px", borderRadius: "6px", objectFit: "cover" }} />
                            )}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ margin: 0, fontWeight: "700", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {this.state.sourceClipTitle}
                              </p>
                              <p style={{ margin: "2px 0 0", fontSize: "11px", color: "#6B7280" }}>
                                {this.state.sourcePlatform ? `${this.state.sourcePlatform.toUpperCase()} · ` : ""}
                                {this.state.sourceClipDuration || "Direct Video Source"}
                              </p>
                            </div>
                          </div>
                        )}
                        <p style={{ margin: 0, fontSize: "11px", color: "#6B7280" }}>
                          {"No download or splitting required. SmartSplit fetches the video automatically for your reaction."}
                        </p>
                      </div>
                    )}
                  </section>

                  {/* Step 2: Your Reaction Recording & Real Devices */}
                  <section
                    aria-labelledby="r-step2"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                      <h2
                        id="r-step2"
                        style={{
                          margin: "0",
                          fontSize: "13px",
                          fontWeight: "800",
                          color: "#4B5563",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        {"2 · Your reaction recording"}
                      </h2>
                      <div
                        style={{
                          display: "inline-flex",
                          background: "#F3F4F6",
                          padding: "3px",
                          borderRadius: "10px",
                          gap: "3px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => this.setState({ reactionInputMode: "camera" })}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "8px",
                            border: 0,
                            background: this.state.reactionInputMode === "camera" ? "#FFFFFF" : "transparent",
                            color: this.state.reactionInputMode === "camera" ? "#111827" : "#6B7280",
                            fontSize: "11.5px",
                            fontWeight: "800",
                            cursor: "pointer",
                            boxShadow: this.state.reactionInputMode === "camera" ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
                          }}
                        >
                          {"Camera / Upload"}
                        </button>
                        <button
                          type="button"
                          onClick={() => this.setState({ reactionInputMode: "ai_voice" })}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "8px",
                            border: 0,
                            background: this.state.reactionInputMode === "ai_voice" ? "#047857" : "transparent",
                            color: this.state.reactionInputMode === "ai_voice" ? "#FFFFFF" : "#047857",
                            fontSize: "11.5px",
                            fontWeight: "800",
                            cursor: "pointer",
                          }}
                        >
                          {"AI Human Voice · PRO"}
                        </button>
                      </div>
                    </div>

                    {this.state.reactionInputMode === "ai_voice" ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                          padding: "12px",
                          borderRadius: "14px",
                          background: "#F7FAF8",
                          border: "1px solid #D1FAE5",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                          <span style={{ fontSize: "12px", fontWeight: "800", color: "#065F46" }}>
                            {"No mic or camera needed · Human-like reaction voiceover"}
                          </span>
                          <button
                            type="button"
                            onClick={this.handleHumanizeReactionVoice}
                            disabled={this.state.aiVoiceHumanizing}
                            style={{
                              padding: "4px 9px",
                              borderRadius: "8px",
                              border: "1px solid #A7F3D0",
                              background: "#FFFFFF",
                              color: "#047857",
                              fontSize: "11px",
                              fontWeight: "800",
                              cursor: "pointer",
                            }}
                          >
                            {this.state.aiVoiceHumanizing ? "Humanizing..." : "✨ Humanize"}
                          </button>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                          {["<gasp>", "<laugh>", "<chuckle>", "<breath>", "<short pause>", "<sigh>"].map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                this.setState((prev) => ({
                                  aiVoiceScript: `${(prev.aiVoiceScript || "").trim()} ${tag} `,
                                }))
                              }
                              style={{
                                padding: "3px 7px",
                                borderRadius: "6px",
                                border: "1px solid #CBD5E1",
                                background: "#FFFFFF",
                                fontSize: "10.5px",
                                fontWeight: "700",
                                fontFamily: "'JetBrains Mono', monospace",
                                cursor: "pointer",
                              }}
                            >
                              {`+ ${tag.replace(/[<>]/g, "")}`}
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={3}
                          value={this.state.aiVoiceScript}
                          onChange={(e) => this.setState({ aiVoiceScript: e.target.value })}
                          placeholder="Write your reaction commentary..."
                          style={{
                            width: "100%",
                            boxSizing: "border-box",
                            padding: "10px",
                            borderRadius: "10px",
                            border: "1px solid #CBD2DC",
                            background: "#FFFFFF",
                            fontSize: "13px",
                            fontFamily: "Manrope, sans-serif",
                          }}
                        />

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                          <select
                            value={this.state.aiVoicePersona}
                            onChange={(e) => this.setState({ aiVoicePersona: e.target.value })}
                            style={{
                              minHeight: "38px",
                              padding: "0 8px",
                              borderRadius: "8px",
                              border: "1px solid #CBD2DC",
                              background: "#FFFFFF",
                              fontSize: "12px",
                              fontWeight: "700",
                            }}
                          >
                            <option value="Fenrir">Devon · Hype Reactor</option>
                            <option value="Kore">Maya · Warm Creator</option>
                            <option value="Puck">Liam · Upbeat Storyteller</option>
                            <option value="Aoede">Zara · Podcast Host</option>
                            <option value="Charon">Marcus · Deep Narrator</option>
                            <option value="Leda">Elena · Calm Explainer</option>
                          </select>

                          <select
                            value={this.state.aiVoiceStyle}
                            onChange={(e) => this.setState({ aiVoiceStyle: e.target.value })}
                            style={{
                              minHeight: "38px",
                              padding: "0 8px",
                              borderRadius: "8px",
                              border: "1px solid #CBD2DC",
                              background: "#FFFFFF",
                              fontSize: "12px",
                              fontWeight: "700",
                            }}
                          >
                            <option value="excited_reaction">Animated Reaction</option>
                            <option value="conversational">Natural Creator</option>
                            <option value="dramatic_hook">Viral Curiosity Hook</option>
                            <option value="storyteller">Storyteller</option>
                          </select>
                        </div>

                        {this.state.aiVoiceAudioUrl && (
                          <audio controls src={this.state.aiVoiceAudioUrl} style={{ width: "100%", height: "32px" }} />
                        )}

                        <button
                          type="button"
                          onClick={this.handleSynthesizeReactionVoice}
                          disabled={this.state.aiVoiceSynthesizing}
                          style={{
                            minHeight: "44px",
                            borderRadius: "10px",
                            border: 0,
                            background: "#047857",
                            color: "#FFFFFF",
                            fontWeight: "800",
                            fontSize: "13px",
                            cursor: this.state.aiVoiceSynthesizing ? "wait" : "pointer",
                          }}
                        >
                          {this.state.aiVoiceSynthesizing ? "Synthesizing Human Reaction..." : "Synthesize AI Voice Reaction Take"}
                        </button>
                      </div>
                    ) : (
                      <>
                    {/* Camera & Microphone Selection */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="react-cam" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Camera"}
                        </label>
                        <SearchableSelect
                          id="react-cam"
                          value={this.state.selectedCameraId}
                          options={this.state.cameras.length > 0 ? this.state.cameras : [{ value: "default", label: "Default Camera" }]}
                          onChange={this.handleCameraChange}
                          style={{ minHeight: "40px" }}
                        />
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        <label htmlFor="react-mic" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Microphone"}
                        </label>
                        <SearchableSelect
                          id="react-mic"
                          value={this.state.selectedMicrophoneId}
                          options={this.state.microphones.length > 0 ? this.state.microphones : [{ value: "default", label: "Default Microphone" }]}
                          onChange={this.handleMicrophoneChange}
                          style={{ minHeight: "40px" }}
                        />
                      </div>

                      {/* Live Audio Meter */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: "#4B5563" }}>{"Mic input:"}</span>
                        <div
                          aria-label={`Microphone level: ${this.state.micLevel}%`}
                          role="progressbar"
                          aria-valuenow={this.state.micLevel}
                          aria-valuemin="0"
                          aria-valuemax="100"
                          style={{ flex: "1", display: "flex", gap: "3px", height: "12px", alignItems: "center" }}
                        >
                          {[
                            { thresh: 5, activeColor: "#10B981" },
                            { thresh: 15, activeColor: "#10B981" },
                            { thresh: 28, activeColor: "#10B981" },
                            { thresh: 42, activeColor: "#34D399" },
                            { thresh: 58, activeColor: "#34D399" },
                            { thresh: 72, activeColor: "#F59E0B" },
                            { thresh: 85, activeColor: "#F59E0B" },
                            { thresh: 95, activeColor: "#EF4444" },
                          ].map((bar, idx) => {
                            const isActive = this.state.micLevel >= bar.thresh;
                            return (
                              <span
                                key={idx}
                                style={{
                                  flex: "1",
                                  height: isActive ? "12px" : "6px",
                                  borderRadius: "2px",
                                  background: isActive ? bar.activeColor : "#E3E6EC",
                                  transition: "height 0.08s ease, background 0.08s ease",
                                }}
                              />
                            );
                          })}
                        </div>
                        <span style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#6B7280" }}>
                          {`${this.state.micLevel}%`}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px", marginTop: "4px" }}>
                      <button
                        type="button"
                        onClick={this.handleToggleRecord}
                        disabled={this.state.uploadingTake}
                        style={{
                          minHeight: "48px",
                          borderRadius: "12px",
                          border: recording ? "2px solid #DC2626" : "2px solid #047857",
                          background: recording ? "#FEE2E2" : "#E7F6EE",
                          color: recording ? "#DC2626" : "#065F46",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <span
                          style={{
                            width: "10px",
                            height: "10px",
                            borderRadius: "5px",
                            background: "#DC2626",
                            animation: recording ? "ss-pulse 1s infinite" : "none",
                          }}
                        ></span>
                        {recording ? `Stop (${recordingSeconds}s)` : "Record live take"}
                      </button>

                      <button
                        type="button"
                        onClick={() => this.fileInputRef.current?.click()}
                        style={{
                          minHeight: "48px",
                          borderRadius: "12px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                          fontWeight: "700",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {"Upload file"}
                      </button>
                    </div>
                    <p style={{ margin: "0", fontSize: "12px", color: "#4B5563" }}>
                      {"Record live from your camera or upload a pre-recorded reaction video."}
                    </p>
                      </>
                    )}

                    {/* Take Preview & Saved Asset Card */}
                    {(this.state.recordedBlobUrl || this.state.recordingAssetId) && (
                      <div
                        style={{
                          marginTop: "8px",
                          padding: "16px",
                          borderRadius: "14px",
                          background: "#F0FDF4",
                          border: "1.5px solid #86EFAC",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                          <span style={{ fontSize: "13px", fontWeight: "800", color: "#166534", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            {`Webcam Take Recorded (${this.state.recordingSeconds}s)`}
                          </span>
                          <span style={{ fontSize: "11px", fontWeight: "700", color: "#B45309", background: "#FEF3C7", padding: "2px 8px", borderRadius: "999px", border: "1px solid #FCD34D" }}>
                            {"Raw webcam take (not merged yet)"}
                          </span>
                        </div>

                        {this.state.recordedBlobUrl && (
                          <video
                            src={this.state.recordedBlobUrl}
                            controls
                            playsInline
                            style={{
                              width: "100%",
                              maxHeight: "150px",
                              borderRadius: "8px",
                              background: "#0F1A15",
                              objectFit: "contain",
                            }}
                          />
                        )}

                        <div style={{ background: "#DCFCE7", padding: "10px 12px", borderRadius: "10px", border: "1px solid #BBF7D0", fontSize: "12px", color: "#14532D", lineHeight: "1.4" }}>
                          <strong>Notice:</strong> The video above is only your isolated camera recording. To combine it with the video you are reacting to (<em>{this.state.sourceClipTitle}</em>) in your chosen layout (<strong>{v.selectedLayoutLabel || this.state.layout}</strong>) with audio ducking, click <strong>Create reaction video</strong> below!
                        </div>

                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            onClick={this.handleCreateReaction}
                            disabled={submitting}
                            style={{
                              flex: "2 1 180px",
                              minHeight: "40px",
                              borderRadius: "10px",
                              border: "none",
                              background: "#047857",
                              color: "#FFFFFF",
                              fontWeight: "800",
                              fontSize: "13px",
                              cursor: submitting ? "wait" : "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "8px",
                              boxShadow: "0 2px 6px rgba(4,120,87,0.3)",
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                            {submitting ? "Synthesizing Reaction..." : "Create Reaction Video (Merge Now)"}
                          </button>

                          {this.state.recordedBlobUrl && (
                            <a
                              href={this.state.recordedBlobUrl}
                              download={`webcam-take-${Date.now()}.webm`}
                              title="Download isolated webcam recording only"
                              style={{
                                flex: "1 1 140px",
                                minHeight: "40px",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "6px",
                                borderRadius: "10px",
                                border: "1px solid #A7F3D0",
                                background: "#FFFFFF",
                                color: "#166534",
                                fontSize: "12px",
                                fontWeight: "700",
                                textDecoration: "none",
                              }}
                            >
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                              </svg>
                              {"Download raw webcam only"}
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Step 3: Layout */}
                  <section
                    aria-labelledby="r-step3"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <h2
                      id="r-step3"
                      style={{
                        margin: "0",
                        fontSize: "13px",
                        fontWeight: "800",
                        color: "#4B5563",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {"3 · Layout & Aspect Ratio"}
                    </h2>
                    <div
                      role="radiogroup"
                      aria-label="Layout"
                      style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}
                    >
                      {(v.layouts || []).map((l, $index) => (
                        <button key={$index} type="button" role="radio" aria-checked={l.on} onClick={l.pick} style={css(l.style)}>
                          <span aria-hidden="true" style={css(l.iconStyle)}>
                            <span style={css(l.a)}></span>
                            <span style={css(l.b)}></span>
                          </span>
                          <span style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>{l.label}</span>
                          <span style={{ fontSize: "11px", fontWeight: "600", color: l.on ? "#047857" : "#6B7280" }}>{l.sublabel}</span>
                        </button>
                      ))}
                    </div>

                    {v.isPip && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "16px",
                          padding: "12px 14px",
                          borderRadius: "14px",
                          background: "#F9FAFB",
                          border: "1px solid #E5E7EB",
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <span id="corner-label" style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>
                            {"Bubble position"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#047857", fontWeight: "600" }}>
                            {v.selectedCornerLabel || "Bottom right"}
                          </span>
                        </div>
                        <div
                          role="group"
                          aria-labelledby="corner-label"
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(2, 44px)",
                            gridTemplateRows: "repeat(2, 44px)",
                            gap: "6px",
                          }}
                        >
                          {(v.corners || []).map((c, $index) => (
                            <button
                              key={$index}
                              type="button"
                              aria-label={c.label}
                              aria-pressed={c.on}
                              onClick={c.pick}
                              style={css(c.style)}
                              title={c.label}
                            >
                              <span style={css(c.dot)}></span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Step 4: Automatic Features */}
                  <section
                    aria-labelledby="r-step4"
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <h2
                      id="r-step4"
                      style={{
                        margin: "0",
                        fontSize: "13px",
                        fontWeight: "800",
                        color: "#4B5563",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {"4 · Automatic"}
                    </h2>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        fontSize: "14px",
                        minHeight: "32px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={this.state.sync}
                        onChange={(e) => this.setState({ sync: e.target.checked })}
                      />
                      {"Sync my reaction to the original"}
                    </label>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        fontSize: "14px",
                        minHeight: "32px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={this.state.ducking}
                        onChange={(e) => this.setState({ ducking: e.target.checked })}
                      />
                      {"Turn the original down while I talk (Audio Ducking)"}
                    </label>

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        fontSize: "14px",
                        minHeight: "32px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={this.state.face_centre}
                        onChange={(e) => this.setState({ face_centre: e.target.checked })}
                      />
                      {"Keep my face centred in frame"}
                    </label>
                  </section>

                  {/* Bottom Generate Button for easy access */}
                  <button
                    type="button"
                    onClick={this.handleCreateReaction}
                    disabled={submitting}
                    style={{
                      minHeight: "48px",
                      borderRadius: "12px",
                      border: "0",
                      background: "#047857",
                      color: "#FFFFFF",
                      boxShadow: "0 1px 2px rgba(6,95,70,0.25), inset 0 1px 0 rgba(255,255,255,0.18)",
                      fontWeight: "700",
                      fontSize: "15px",
                      cursor: submitting ? "wait" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "0 16px",
                    }}
                  >
                    {submitting ? (
                      <>
                        <span style={{ width: "14px", height: "14px", borderRadius: "50%", border: "2px solid #FFFFFF", borderTopColor: "transparent", animation: "ss-spin 0.8s linear infinite" }}></span>
                        {"Queueing reaction..."}
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                        {"Create reaction video"}
                      </>
                    )}
                  </button>
                </aside>
              </div>
            </div>
          </main>
        </div>
        {this.state.showClipPickerModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 26, 21, 0.75)",
              backdropFilter: "blur(6px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              boxSizing: "border-box",
            }}
            onClick={() => this.setState({ showClipPickerModal: false })}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "840px",
                maxHeight: "88vh",
                background: "#FFFFFF",
                borderRadius: "20px",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                border: "1px solid #E5E7EB",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                style={{
                  padding: "18px 24px",
                  borderBottom: "1px solid #E5E7EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#FAFCFA",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 4px 0", fontSize: "17px", fontWeight: "800", color: "#111827" }}>
                    Select a Split Clip
                  </h3>
                  <p style={{ margin: 0, fontSize: "13px", color: "#6B7280" }}>
                    Choose any clip from your SmartSplit projects to react to
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => this.setState({ showClipPickerModal: false })}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    border: "1px solid #E5E7EB",
                    background: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#6B7280",
                  }}
                  title="Close"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>

              {/* Search & Actions Bar */}
              <div
                style={{
                  padding: "14px 24px",
                  borderBottom: "1px solid #F3F4F6",
                  background: "#FFFFFF",
                  display: "flex",
                  gap: "12px",
                  alignItems: "center",
                }}
              >
                <div style={{ flex: 1, position: "relative" }}>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9CA3AF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }}
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <input
                    type="text"
                    value={this.state.clipSearchTerm}
                    onChange={(e) => this.setState({ clipSearchTerm: e.target.value })}
                    placeholder="Search clips by title or project name..."
                    style={{
                      width: "100%",
                      padding: "10px 14px 10px 40px",
                      borderRadius: "10px",
                      border: "1px solid #D1D5DB",
                      fontSize: "13.5px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => this.loadUserClips()}
                  disabled={this.state.loadingClips}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "10px",
                    border: "1px solid #E5E7EB",
                    background: "#F9FAFB",
                    color: "#374151",
                    fontSize: "13px",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: this.state.loadingClips ? "wait" : "pointer",
                  }}
                  title="Reload clips"
                >
                  <svg
                    className={this.state.loadingClips ? "animate-spin" : ""}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                  </svg>
                  {"Refresh"}
                </button>
              </div>

              {/* Clips Body */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "20px 24px",
                  background: "#F9FAFB",
                  minHeight: "300px",
                }}
              >
                {this.state.loadingClips && (!this.state.userClips || this.state.userClips.length === 0) ? (
                  <div style={{ padding: "40px 20px", textAlign: "center", color: "#6B7280" }}>
                    <div
                      className="animate-spin"
                      style={{
                        width: "32px",
                        height: "32px",
                        border: "3px solid #E5E7EB",
                        borderTopColor: "#047857",
                        borderRadius: "50%",
                        margin: "0 auto 12px",
                      }}
                    />
                    <p style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>Loading your split clips...</p>
                  </div>
                ) : (() => {
                  const filtered = (this.state.userClips || []).filter((clip) => {
                    if (!this.state.clipSearchTerm) return true;
                    const term = this.state.clipSearchTerm.toLowerCase();
                    const title = (clip.title || "").toLowerCase();
                    const splitTitle = (clip.split_title || "").toLowerCase();
                    return title.includes(term) || splitTitle.includes(term);
                  });

                  if (filtered.length === 0) {
                    return (
                      <div
                        style={{
                          padding: "48px 24px",
                          textAlign: "center",
                          background: "#FFFFFF",
                          borderRadius: "16px",
                          border: "1px dashed #D1D5DB",
                        }}
                      >
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            borderRadius: "16px",
                            background: "#ECFDF5",
                            color: "#047857",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 14px",
                          }}
                        >
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
                            <line x1="7" y1="2" x2="7" y2="22"></line>
                            <line x1="17" y1="2" x2="17" y2="22"></line>
                            <line x1="2" y1="12" x2="22" y2="12"></line>
                          </svg>
                        </div>
                        <h4 style={{ margin: "0 0 6px 0", fontSize: "16px", fontWeight: "800", color: "#111827" }}>
                          {this.state.clipSearchTerm ? "No matching clips found" : "No split clips yet"}
                        </h4>
                        <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#6B7280", maxWidth: "420px", marginLeft: "auto", marginRight: "auto" }}>
                          {this.state.clipSearchTerm
                            ? `Try clearing your search term "${this.state.clipSearchTerm}".`
                            : "You don't have any clips from SmartSplit splits yet. You can upload any video directly or paste a video link instead!"}
                        </p>
                        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                          <button
                            type="button"
                            onClick={() => this.setState({ showClipPickerModal: false, sourceMode: "upload" })}
                            style={{
                              padding: "10px 16px",
                              borderRadius: "10px",
                              border: "none",
                              background: "#047857",
                              color: "#FFFFFF",
                              fontWeight: "700",
                              fontSize: "13px",
                              cursor: "pointer",
                            }}
                          >
                            Upload Video Instead
                          </button>
                          <button
                            type="button"
                            onClick={() => this.setState({ showClipPickerModal: false, sourceMode: "url" })}
                            style={{
                              padding: "10px 16px",
                              borderRadius: "10px",
                              border: "1px solid #D1D5DB",
                              background: "#FFFFFF",
                              color: "#374151",
                              fontWeight: "700",
                              fontSize: "13px",
                              cursor: "pointer",
                            }}
                          >
                            Paste Link Instead
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                        gap: "16px",
                      }}
                    >
                      {filtered.map((clip) => {
                        const isSelected = String(clip.id) === String(this.state.sourceClipId);
                        const duration = clip.duration_formatted || (clip.duration_ms ? `${Math.round(clip.duration_ms / 1000)}s` : null);
                        return (
                          <div
                            key={clip.id}
                            onClick={() => this.handleSelectClip(clip)}
                            style={{
                              background: "#FFFFFF",
                              borderRadius: "14px",
                              border: isSelected ? "2.5px solid #047857" : "1px solid #E5E7EB",
                              overflow: "hidden",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                              boxShadow: isSelected
                                ? "0 4px 14px rgba(4, 120, 87, 0.2)"
                                : "0 1px 3px rgba(0,0,0,0.06)",
                              display: "flex",
                              flexDirection: "column",
                            }}
                          >
                            <div
                              style={{
                                width: "100%",
                                aspectRatio: "16/9",
                                background: "#111827",
                                position: "relative",
                                overflow: "hidden",
                              }}
                            >
                              {clip.thumbnail_url ? (
                                <img
                                  src={clip.thumbnail_url}
                                  alt={clip.title || `Clip #${clip.id}`}
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: "linear-gradient(135deg, #1E293B, #0F172A)",
                                    color: "#94A3B8",
                                  }}
                                >
                                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                                  </svg>
                                </div>
                              )}
                              {duration && (
                                <span
                                  style={{
                                    position: "absolute",
                                    bottom: "6px",
                                    right: "6px",
                                    padding: "2px 6px",
                                    borderRadius: "4px",
                                    background: "rgba(0,0,0,0.75)",
                                    color: "#FFFFFF",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    letterSpacing: "0.02em",
                                  }}
                                >
                                  {duration}
                                </span>
                              )}
                              {isSelected && (
                                <div
                                  style={{
                                    position: "absolute",
                                    top: "6px",
                                    left: "6px",
                                    padding: "3px 8px",
                                    borderRadius: "6px",
                                    background: "#047857",
                                    color: "#FFFFFF",
                                    fontSize: "11px",
                                    fontWeight: "800",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                >
                                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                  </svg>
                                  Active
                                </div>
                              )}
                            </div>
                            <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: "13.5px",
                                  fontWeight: "700",
                                  color: "#111827",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                                title={clip.title || `Clip #${clip.id}`}
                              >
                                {clip.title || `Clip #${clip.id}`}
                              </p>
                              {clip.split_title && (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "12px",
                                    color: "#6B7280",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {clip.split_title}
                                </p>
                              )}
                              <div style={{ marginTop: "auto", paddingTop: "8px" }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    this.handleSelectClip(clip);
                                  }}
                                  style={{
                                    width: "100%",
                                    padding: "6px 10px",
                                    borderRadius: "8px",
                                    border: isSelected ? "1px solid #047857" : "1px solid #D1D5DB",
                                    background: isSelected ? "#ECFDF5" : "#FFFFFF",
                                    color: isSelected ? "#047857" : "#374151",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                >
                                  {isSelected ? "Selected" : "Select Clip"}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: "14px 24px",
                  borderTop: "1px solid #E5E7EB",
                  background: "#FAFCFA",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "12px", color: "#6B7280" }}>
                  {(this.state.userClips || []).length} total clips loaded
                </span>
                <button
                  type="button"
                  onClick={() => this.setState({ showClipPickerModal: false })}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "10px",
                    border: "1px solid #D1D5DB",
                    background: "#FFFFFF",
                    color: "#374151",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
}
