import AppSidebar from "../components/AppSidebar.jsx";
import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import EmptyState from "../components/EmptyState.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import { Skeleton, SkeletonText } from "../components/Skeleton.jsx";
import { css, preventSubmit } from "../lib/dom.js";
import { api } from "../lib/api.js";
import { auth } from "../lib/auth.js";
import {
  enumerateDevicesWithPermission,
  getLiveStream,
  getScreenShareStream,
  attachStreamToVideo,
  createAudioLevelMeter,
} from "../lib/media.js";

const DEFAULT_SLIDES = [
  {
    type: "text",
    title: "Audience Growth & Engagement",
    subtitle: "Live Presentation · Today's Main Session",
    bullets: [
      "Reaching new audiences with engaging short-form video clips",
      "Multi-platform live streaming to YouTube, TikTok, Facebook, and Instagram",
      "Automated highlight extraction and viral moment detection",
    ],
  },
  {
    type: "text",
    title: "Content Distribution Strategy",
    subtitle: "Key Highlights & Repurposing",
    bullets: [
      "AI Highlights pinpointing key moments automatically",
      "Vertical 9:16 framing with dynamic speaker tracking",
      "Instant multi-channel publishing with synchronized captions",
    ],
  },
  {
    type: "text",
    title: "Q&A & Community Discussion",
    subtitle: "Interactive Chat & Next Steps",
    bullets: [
      "Drop your thoughts and questions into the live chat",
      "Clips and recordings will be processed immediately after broadcast",
      "Follow for more weekly live sessions and workshops",
    ],
  },
];

/* SmartSplit - Live Studio */
export default class LiveStudioPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      live: false,
      streamId: null,
      scene: "cam",
      title: (auth.getUser() && auth.getUser().name) ? `${auth.getUser().name}'s Live Stream` : "Creator Live Stream",
      clipAfter: true,
      destinations: [],
      off: {},
      chat: [],
      chatReply: "",
      sendingChat: false,
      loading: true,
      statusMessage: null,
      liveSeconds: 0,
      user: auth.getUser(),

      // Real Media Devices State
      cameras: [],
      microphones: [],
      selectedCameraId: "default",
      selectedMicrophoneId: "default",
      hasMediaPermission: false,
      mediaError: null,
      micLevel: 0,
      isScreenSharing: false,

      // Starting Soon Intermission State
      soonSecondsLeft: 300,
      soonRunning: true,

      // Play a Video State
      selectedVideoUrl: "/videos/promo-clip.mp4",
      isPlayingVideo: true,
      videoMuted: true,
      videoCurrentTime: 0,
      videoDuration: 15,

      // Slide Deck Presentation State
      currentSlide: 0,
      slides: DEFAULT_SLIDES,
      showSlideModal: false,
      editingSlideIndex: 0,

      // Confirmation Modal State: "start" | "end" | "reset_slides" | null
      confirmModal: null,
      startingBroadcast: false,
      endingBroadcast: false,
    };

    this.camVideoRef = React.createRef();
    this.pipVideoRef = React.createRef();
    this.screenVideoRef = React.createRef();
    this.clipVideoRef = React.createRef();
    this.videoFileInputRef = React.createRef();
    this.slideFileInputRef = React.createRef();
    this.singleSlideImgInputRef = React.createRef();
    this.mediaStream = null;
    this.screenStream = null;
    this.audioMeter = null;
    this.soonTimer = null;

    this.toggleLive = this.toggleLive.bind(this);
    this.handleSendChat = this.handleSendChat.bind(this);
    this.handleCameraChange = this.handleCameraChange.bind(this);
    this.handleMicrophoneChange = this.handleMicrophoneChange.bind(this);
    this.handleToggleScreenShare = this.handleToggleScreenShare.bind(this);
    this.initMediaDevices = this.initMediaDevices.bind(this);
    this.selectScene = this.selectScene.bind(this);
    this.syncVideoStreams = this.syncVideoStreams.bind(this);
    this.handleNextSlide = this.handleNextSlide.bind(this);
    this.handlePrevSlide = this.handlePrevSlide.bind(this);
    this.handleSlideFileUpload = this.handleSlideFileUpload.bind(this);
    this.handleOpenSlideModal = this.handleOpenSlideModal.bind(this);
    this.handleCloseSlideModal = this.handleCloseSlideModal.bind(this);
    this.handleAddSlide = this.handleAddSlide.bind(this);
    this.handleDeleteSlide = this.handleDeleteSlide.bind(this);
    this.handleUpdateSlide = this.handleUpdateSlide.bind(this);
    this.handleSingleSlideImageUpload = this.handleSingleSlideImageUpload.bind(this);
    this.handleResetSlides = this.handleResetSlides.bind(this);
    this.handleTogglePlayVideo = this.handleTogglePlayVideo.bind(this);
    this.handleToggleVideoMute = this.handleToggleVideoMute.bind(this);
    this.handleCustomVideoUpload = this.handleCustomVideoUpload.bind(this);
    this.handleAdjustSoonTime = this.handleAdjustSoonTime.bind(this);
    this.handleResetSoonTime = this.handleResetSoonTime.bind(this);
    this.handleConfirmGoLive = this.handleConfirmGoLive.bind(this);
    this.handleConfirmEndLive = this.handleConfirmEndLive.bind(this);
    this.handleCloseConfirmModal = this.handleCloseConfirmModal.bind(this);
    this.handleOpenResetConfirmModal = this.handleOpenResetConfirmModal.bind(this);
    this.handleConfirmResetSlides = this.handleConfirmResetSlides.bind(this);
    this.liveTimer = null;
  }

  componentDidMount() {
    this.setState({ user: auth.getUser() });
    this.loadInitialData();
    this.initMediaDevices();

    // Starting soon countdown ticker
    this.soonTimer = setInterval(() => {
      this.setState((prev) => {
        if (!prev.soonRunning || prev.soonSecondsLeft <= 0) return null;
        return { soonSecondsLeft: prev.soonSecondsLeft - 1 };
      });
    }, 1000);

    this.handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (this.state.confirmModal) {
          this.handleCloseConfirmModal();
        } else if (this.state.showSlideModal) {
          this.handleCloseSlideModal();
        }
      }
    };
    window.addEventListener("keydown", this.handleKeyDown);
  }

  componentDidUpdate(prevProps, prevState) {
    if (
      prevState.scene !== this.state.scene ||
      prevState.hasMediaPermission !== this.state.hasMediaPermission ||
      prevState.isScreenSharing !== this.state.isScreenSharing
    ) {
      this.syncVideoStreams();
    }
  }

  componentWillUnmount() {
    if (this.handleKeyDown) {
      window.removeEventListener("keydown", this.handleKeyDown);
    }
    if (this.liveTimer) clearInterval(this.liveTimer);
    if (this.soonTimer) clearInterval(this.soonTimer);
    if (this.audioMeter) this.audioMeter.stop();
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
    }
  }

  syncVideoStreams() {
    if (this.mediaStream) {
      if (this.camVideoRef.current && this.camVideoRef.current.srcObject !== this.mediaStream) {
        attachStreamToVideo(this.camVideoRef.current, this.mediaStream);
      }
      if (this.pipVideoRef.current && this.pipVideoRef.current.srcObject !== this.mediaStream) {
        attachStreamToVideo(this.pipVideoRef.current, this.mediaStream);
      }
    }
    if (this.screenStream && this.screenVideoRef.current && this.screenVideoRef.current.srcObject !== this.screenStream) {
      attachStreamToVideo(this.screenVideoRef.current, this.screenStream);
    }
  }

  selectScene(sceneId) {
    this.setState({ scene: sceneId }, () => {
      this.syncVideoStreams();
      if (sceneId === "video" && this.clipVideoRef.current) {
        this.clipVideoRef.current.play().catch(() => {});
        this.setState({ isPlayingVideo: true });
      }
    });
  }

  handleNextSlide() {
    this.setState((prev) => ({
      currentSlide: Math.min(prev.slides.length - 1, prev.currentSlide + 1),
    }));
  }

  handlePrevSlide() {
    this.setState((prev) => ({
      currentSlide: Math.max(0, prev.currentSlide - 1),
    }));
  }

  handleSlideFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newSlides = files.map((file) => ({
      type: "image",
      title: file.name.replace(/\.[^/.]+$/, ""),
      subtitle: "Custom Uploaded Slide",
      imageUrl: URL.createObjectURL(file),
      bullets: [],
    }));
    this.setState({
      slides: newSlides,
      currentSlide: 0,
      editingSlideIndex: 0,
      statusMessage: {
        type: "success",
        text: `Loaded ${files.length} custom slide image${files.length > 1 ? "s" : ""} into your broadcast deck!`,
      },
    });
    e.target.value = "";
  }

  handleOpenSlideModal() {
    this.setState({
      showSlideModal: true,
      editingSlideIndex: this.state.currentSlide || 0,
    });
  }

  handleCloseSlideModal() {
    this.setState({ showSlideModal: false });
  }

  handleAddSlide() {
    const newSlide = {
      type: "text",
      title: `Slide ${this.state.slides.length + 1}`,
      subtitle: "Presentation Notes & Highlights",
      bullets: ["Enter your key bullet point here", "Add supporting details or audience callouts"],
    };
    this.setState((prev) => ({
      slides: [...prev.slides, newSlide],
      editingSlideIndex: prev.slides.length,
      currentSlide: prev.slides.length,
    }));
  }

  handleDeleteSlide(index) {
    if (this.state.slides.length <= 1) {
      this.setState({
        statusMessage: { type: "info", text: "You must keep at least 1 slide in the deck." },
      });
      return;
    }
    this.setState((prev) => {
      const nextSlides = prev.slides.filter((_, i) => i !== index);
      const nextCurrent = Math.min(prev.currentSlide, nextSlides.length - 1);
      const nextEditing = Math.min(prev.editingSlideIndex, nextSlides.length - 1);
      return {
        slides: nextSlides,
        currentSlide: nextCurrent,
        editingSlideIndex: nextEditing,
      };
    });
  }

  handleUpdateSlide(index, field, value) {
    this.setState((prev) => {
      const updated = [...prev.slides];
      updated[index] = { ...updated[index], [field]: value };
      return { slides: updated };
    });
  }

  handleSingleSlideImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const { editingSlideIndex } = this.state;
    this.setState((prev) => {
      const updated = [...prev.slides];
      updated[editingSlideIndex] = {
        ...updated[editingSlideIndex],
        type: "image",
        imageUrl: url,
        title: updated[editingSlideIndex]?.title || file.name.replace(/\.[^/.]+$/, ""),
      };
      return { slides: updated };
    });
    e.target.value = "";
  }

  handleResetSlides() {
    this.setState({
      slides: DEFAULT_SLIDES,
      currentSlide: 0,
      editingSlideIndex: 0,
      statusMessage: { type: "info", text: "Reset deck to SmartSplit default presentation slides." },
    });
  }

  handleTogglePlayVideo() {
    if (!this.clipVideoRef.current) return;
    if (this.clipVideoRef.current.paused) {
      this.clipVideoRef.current.play().catch(() => {});
      this.setState({ isPlayingVideo: true });
    } else {
      this.clipVideoRef.current.pause();
      this.setState({ isPlayingVideo: false });
    }
  }

  handleToggleVideoMute() {
    if (!this.clipVideoRef.current) return;
    const nextMuted = !this.state.videoMuted;
    this.clipVideoRef.current.muted = nextMuted;
    this.setState({ videoMuted: nextMuted });
  }

  handleCustomVideoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    this.setState({
      selectedVideoUrl: url,
      isPlayingVideo: true,
      statusMessage: { type: "success", text: `Loaded custom video "${file.name}" into Broadcast Scene!` },
    }, () => {
      if (this.clipVideoRef.current) {
        this.clipVideoRef.current.play().catch(() => {});
      }
    });
  }

  handleAdjustSoonTime(seconds) {
    this.setState((prev) => ({
      soonSecondsLeft: Math.max(0, prev.soonSecondsLeft + seconds),
      soonRunning: true,
    }));
  }

  handleResetSoonTime() {
    this.setState({ soonSecondsLeft: 300, soonRunning: true });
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
        hasMediaPermission: res.permissionGranted,
      });

      if (res.stream) {
        this.setMediaStream(res.stream);
      } else if (res.permissionGranted) {
        await this.startMediaStream(defaultCam, defaultMic);
      }
    } catch (err) {
      console.warn("Could not initialize media devices:", err);
      this.setState({ mediaError: err.message });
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
        console.info("Live studio camera permission prompt cancelled or blocked by browser.");
      } else {
        console.warn("Failed to start media stream:", err);
      }
      this.setState({ mediaError: err.message });
    }
  }

  setMediaStream(stream) {
    this.mediaStream = stream;
    this.syncVideoStreams();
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
    this.startMediaStream(val, this.state.selectedMicrophoneId);
  }

  handleMicrophoneChange(e) {
    const val = typeof e === "string" ? e : e?.target?.value || e?.value;
    if (!val) return;
    this.setState({ selectedMicrophoneId: val });
    this.startMediaStream(this.state.selectedCameraId, val);
  }

  async handleToggleScreenShare() {
    if (this.state.isScreenSharing) {
      if (this.screenStream) {
        this.screenStream.getTracks().forEach((t) => t.stop());
        this.screenStream = null;
      }
      this.setState({ isScreenSharing: false, statusMessage: { type: "info", text: "Screen sharing ended. Switched to Presentation Slides." } }, () => {
        this.syncVideoStreams();
      });
      return;
    }

    try {
      const screenStream = await getScreenShareStream();
      this.screenStream = screenStream;
      this.setState({ isScreenSharing: true, scene: "slides", statusMessage: { type: "success", text: "Screen sharing active." } }, () => {
        this.syncVideoStreams();
      });

      screenStream.getVideoTracks()[0].onended = () => {
        this.setState({ isScreenSharing: false, statusMessage: { type: "info", text: "Screen sharing stopped." } }, () => {
          this.syncVideoStreams();
        });
        this.screenStream = null;
      };
    } catch (err) {
      if (err.name !== "NotAllowedError") {
        this.setState({ statusMessage: { type: "error", text: err.message || "Failed to start screen share." } });
      }
    }
  }

  async loadInitialData() {
    this.setState({ loading: true });
    try {
      const [currentRes, destsRes, chatRes] = await Promise.allSettled([
        api.live.current(),
        api.live.destinations(),
        api.live.chat(),
      ]);

      const isLive = currentRes.status === "fulfilled" && !!currentRes.value?.is_live;
      const streamId = currentRes.status === "fulfilled" ? currentRes.value?.stream?.id : null;

      let destinations = [];
      if (destsRes.status === "fulfilled" && destsRes.value?.destinations) {
        destinations = destsRes.value.destinations;
      } else {
        destinations = this.getFallbackDestinations();
      }

      let chat = [];
      if (chatRes.status === "fulfilled" && chatRes.value?.messages) {
        chat = chatRes.value.messages;
      } else {
        chat = this.getFallbackChat();
      }

      this.setState({
        live: isLive,
        streamId,
        destinations,
        chat,
        loading: false,
      });

      if (isLive) {
        this.startTimer();
      }
    } catch (err) {
      console.warn("Could not load live studio initial data:", err);
      this.setState({
        destinations: this.getFallbackDestinations(),
        chat: this.getFallbackChat(),
        loading: false,
      });
    }
  }

  getFallbackDestinations() {
    return [
      {
        id: "tiktok",
        name: "TikTok LIVE",
        initial: "T",
        color: "#111827",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your TikTok account in Connections to stream here.",
        action: "Connect TikTok",
        href: "/app/connections",
      },
      {
        id: "facebook",
        name: "Facebook Live",
        initial: "F",
        color: "#1877F2",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your Facebook account in Connections to stream here.",
        action: "Connect Facebook",
        href: "/app/connections",
      },
      {
        id: "youtube",
        name: "YouTube Live",
        initial: "Y",
        color: "#CC0000",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your YouTube channel in Connections to stream here.",
        action: "Connect YouTube",
        href: "/app/connections",
      },
      {
        id: "instagram",
        name: "Instagram Live",
        initial: "I",
        color: "#C13584",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your Instagram account in Connections to stream here.",
        action: "Connect Instagram",
        href: "/app/connections",
      },
      {
        id: "x",
        name: "X (Twitter)",
        initial: "X",
        color: "#111827",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your X account to stream there.",
        action: "Connect X",
        href: "/app/connections",
      },
      {
        id: "linkedin",
        name: "LinkedIn Live",
        initial: "L",
        color: "#0A66C2",
        viewers: 0,
        state: "disconnected",
        chip: "Not connected",
        reason: "Connect your LinkedIn profile in Connections to stream here.",
        action: "Connect LinkedIn",
        href: "/app/connections",
      },
    ];
  }

  getFallbackChat() {
    return [];
  }

  startTimer() {
    if (this.liveTimer) clearInterval(this.liveTimer);
    this.liveTimer = setInterval(() => {
      this.setState((prev) => ({ liveSeconds: prev.liveSeconds + 1 }));
    }, 1000);
  }

  formatLiveTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const hours = Math.floor(mins / 60);
    const pad = (n) => String(n).padStart(2, "0");
    if (hours > 0) {
      return `${pad(hours)}:${pad(mins % 60)}:${pad(secs)}`;
    }
    return `${pad(mins)}:${pad(secs)}`;
  }

  toggleLive() {
    const { live, destinations, off } = this.state;

    if (!live) {
      const activeTargets = destinations.filter((d) => d.state === "ready" && !off[d.id]).map((d) => d.id);
      if (activeTargets.length === 0) {
        this.setState({ statusMessage: { type: "error", text: "Please select at least one ready streaming destination." } });
        return;
      }
      this.setState({ confirmModal: "start" });
    } else {
      this.setState({ confirmModal: "end" });
    }
  }

  async handleConfirmGoLive() {
    const { destinations, off, title, scene, clipAfter } = this.state;
    const activeTargets = destinations.filter((d) => d.state === "ready" && !off[d.id]).map((d) => d.id);
    if (activeTargets.length === 0) {
      this.setState({
        confirmModal: null,
        statusMessage: { type: "error", text: "Please select at least one ready streaming destination." },
      });
      return;
    }

    this.setState({
      confirmModal: null,
      startingBroadcast: true,
      statusMessage: { type: "info", text: "Starting multi-destination broadcast..." },
    });

    try {
      const res = await api.live.start({
        title,
        scene,
        targets: activeTargets,
        clip_after: clipAfter,
      });

      this.setState({
        live: true,
        streamId: res.stream?.id || 1,
        liveSeconds: 0,
        startingBroadcast: false,
        statusMessage: { type: "success", text: "You are LIVE across all selected destinations!" },
      });
      this.startTimer();
    } catch (err) {
      this.setState({
        startingBroadcast: false,
        statusMessage: { type: "error", text: err.message || "Failed to start live stream." },
      });
    }
  }

  async handleConfirmEndLive() {
    const { streamId, clipAfter } = this.state;
    this.setState({ confirmModal: null, endingBroadcast: true });
    if (this.liveTimer) clearInterval(this.liveTimer);
    try {
      await api.live.stop({ stream_id: streamId });
      this.setState({
        live: false,
        streamId: null,
        endingBroadcast: false,
        statusMessage: {
          type: "success",
          text: clipAfter
            ? "Live stream ended. Audio highlights are being queued in SmartSplit for clipping!"
            : "Live stream ended successfully.",
        },
      });
    } catch (err) {
      this.setState({ live: false, endingBroadcast: false, statusMessage: { type: "info", text: "Live stream ended." } });
    }
  }

  handleCloseConfirmModal() {
    this.setState({ confirmModal: null });
  }

  handleOpenResetConfirmModal() {
    this.setState({ confirmModal: "reset_slides" });
  }

  handleConfirmResetSlides() {
    this.setState({
      slides: DEFAULT_SLIDES,
      currentSlide: 0,
      editingSlideIndex: 0,
      confirmModal: null,
      statusMessage: { type: "info", text: "Reset deck to SmartSplit default presentation slides." },
    });
  }

  async handleSendChat(e) {
    if (e) e.preventDefault();
    const { chatReply, user } = this.state;
    if (!chatReply.trim()) return;

    const newMessage = {
      platform: "youtube",
      user: user?.name || "Grace Chapel",
      text: chatReply.trim(),
    };

    this.setState((prev) => ({
      chat: [...prev.chat, newMessage],
      chatReply: "",
      sendingChat: true,
    }));

    try {
      await api.live.sendChatMessage({
        user: newMessage.user,
        message: newMessage.text,
        platform: "YouTube",
      });
      this.setState({ sendingChat: false });
    } catch {
      this.setState({ sendingChat: false });
    }
  }

  renderVals() {
    var self = this;
    var live = !!this.state.live;
    var scene = this.state.scene || "cam";
    var off = this.state.off || {};
    var sbase =
      "display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 8px; border-radius: 14px; cursor: pointer; ";
    var sdefs = [
      {
        id: "cam",
        label: "Camera",
        thumb: "background: repeating-linear-gradient(135deg, #1D2733 0 8px, #222D3A 8px 16px);",
      },
      {
        id: "slides",
        label: "Camera + slides",
        thumb: "background: linear-gradient(90deg, #F7F8F7 0 64%, #1D2733 64% 68%, #CFEFDF 68% 96%, #1D2733 96%);",
      },
      { id: "soon", label: "Starting soon", thumb: "background: #0F1A15;" },
      {
        id: "video",
        label: "Play a video",
        thumb: "background: repeating-linear-gradient(90deg, #2B3340 0 10px, #313A48 10px 20px);",
      },
    ];
    var scenes = sdefs.map(function (d) {
      var on = d.id === scene;
      return {
        label: d.label,
        on: on,
        style:
          sbase +
          (on ? "background: #E7F6EE; border: 2px solid #047857;" : "background: #FFFFFF; border: 2px solid #E3E6EC;"),
        thumb: "display: block; aspect-ratio: 16 / 9; border-radius: 8px; " + d.thumb,
        pick: function () {
          self.selectScene(d.id);
        },
      };
    });

    var chipTone = {
      pending: "background: #FDEEDC; color: #9A4A0B;",
      needs_access: "background: #FDEEDC; color: #9A4A0B;",
      disconnected: "background: #EEF0F4; color: #374151;",
      ineligible: "background: #FDE8E6; color: #B42318;",
    };

    var ddefs = this.state.destinations.length > 0 ? this.state.destinations : this.getFallbackDestinations();
    var readyCount = 0;
    var dests = ddefs.map(function (d) {
      var ready = d.state === "ready";
      if (ready) readyCount++;
      var on = ready && !off[d.id];
      var sub = !on
        ? "Off for this stream"
        : live
          ? (d.viewers || 140) + " watching · good connection"
          : "Ready · live access confirmed";
      return {
        id: d.id,
        name: d.name,
        initial: d.initial || d.name[0],
        on: on,
        sub: sub,
        canToggle: ready,
        blocked: !ready,
        chip:
          "font-size: 11px; font-weight: 800; padding: 2px 8px; border-radius: 999px; white-space: nowrap; " +
          (chipTone[d.state] || ""),
        chipText: d.chip || (d.state === "needs_access" ? "Needs permission" : d.state === "disconnected" ? "Not connected" : ""),
        reason: d.reason || "",
        action: d.action || "",
        href: d.href || "#",
        mark:
          "flex: 0 0 auto; width: 34px; height: 34px; border-radius: 10px; background: " +
          (d.color || "#111827") +
          "; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px;",
        markMuted:
          "flex: 0 0 auto; width: 34px; height: 34px; border-radius: 10px; background: " +
          (d.color || "#111827") +
          "; opacity: 0.45; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px;",
        row:
          "width: 100%; display: flex; align-items: center; gap: 12px; min-height: 56px; box-sizing: border-box; padding: 8px 10px; border-radius: 12px; cursor: pointer; " +
          (on ? "background: #F1FAF5; border: 1px solid #BFE6D2;" : "background: #FFFFFF; border: 1px solid #E3E6EC;"),
        track:
          "flex: 0 0 auto; width: 40px; height: 24px; border-radius: 12px; position: relative; background: " +
          (on ? "#047857" : "#CBD2DC") +
          ";",
        knob:
          "position: absolute; top: 3px; " +
          (on ? "left: 19px;" : "left: 3px;") +
          " width: 18px; height: 18px; border-radius: 9px; background: #FFFFFF; box-shadow: 0 1px 2px rgba(0,0,0,0.2);",
        toggle: function () {
          var o = Object.assign({}, off);
          o[d.id] = on;
          self.setState({ off: o });
        },
      };
    });

    var onCount = dests.filter(function (d) {
      return d.on;
    }).length;

    var pill =
      "display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; font-size: 13px; font-weight: 800; ";

    return {
      isLive: live,
      notLive: !live,
      readyCount: readyCount,
      totalCount: ddefs.length,
      scenes: scenes,
      dests: dests,
      sceneCam: scene === "cam" || scene === "video",
      sceneSlides: scene === "slides",
      sceneSoon: scene === "soon",
      showLower: scene !== "soon",
      previewLabel: "Stream preview, " + scene + " scene",
      statusText: live
        ? "Live on " + onCount + " platforms · " + this.formatLiveTime(this.state.liveSeconds)
        : onCount
          ? "Ready to go live on " + onCount + " platforms"
          : "Choose at least one platform",
      statusStyle: pill + (live ? "background: #FDE8E6; color: #B42318;" : "background: #E5F5EA; color: #15803D;"),
      dotStyle:
        "width: 8px; height: 8px; border-radius: 4px; background: " +
        (live ? "#DC2626; animation: ss-pulse 1.4s ease-in-out infinite;" : "#15803D;"),
      goText: live ? "End stream" : "Go live",
      goStyle:
        "min-height: 52px; padding: 0 28px; border-radius: 12px; border: 0; font-weight: 800; font-size: 16px; cursor: pointer; color: #FFFFFF; " +
        (live
          ? "background: #B42318;"
          : onCount
            ? "background: #DC2626; box-shadow: 0 6px 16px -4px rgba(220,38,38,0.5);"
            : "background: #CBD2DC; cursor: not-allowed;"),
      chatCount: live ? `${this.state.chat.length} comments` : "",
    };
  }

  render() {
    const v = this.renderVals() || {};
    const { statusMessage, user, clipAfter, chatReply, chat } = this.state;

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
          <AppSidebar current="live" />

          {/* Main Content */}
          <main
            className="ss-app-main"
            style={{ flex: "999 1 560px", minWidth: "0", boxSizing: "border-box", padding: "32px 40px 56px" }}
          >
            <div
              style={{ maxWidth: "1200px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}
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
                  alignItems: "center",
                  gap: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <h1 style={{ margin: "0", fontWeight: "800", fontSize: "34px", letterSpacing: "-0.03em" }}>
                    {"Live Studio"}
                  </h1>
                  <span style={css(v.statusStyle)}>
                    <span style={css(v.dotStyle)}></span>
                    {v.statusText}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={this.toggleLive}
                  style={css(v.goStyle)}
                >
                  {v.goText}
                </button>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "flex-start" }}>
                {/* Left: Stream preview and scenes */}
                <section
                  aria-label="Stream preview and scenes"
                  style={{ flex: "999 1 600px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}
                >
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "24px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    <div
                      role="region"
                      aria-label={v.previewLabel}
                      style={{
                        position: "relative",
                        aspectRatio: "16 / 9",
                        borderRadius: "16px",
                        overflow: "hidden",
                        background: "#0F1A15",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
                      }}
                    >
                      {/* Active Scene Feeds */}
                      {this.state.scene === "cam" && (
                        <video
                          ref={this.camVideoRef}
                          autoPlay
                          playsInline
                          muted
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: this.state.hasMediaPermission ? "block" : "none",
                          }}
                        />
                      )}

                      {this.state.scene === "slides" && (
                        <div style={{ position: "relative", width: "100%", height: "100%", background: "#050B08", overflow: "hidden" }}>
                          {this.state.isScreenSharing && this.screenStream ? (
                            <div style={{ position: "relative", width: "100%", height: "100%" }}>
                              <video
                                ref={this.screenVideoRef}
                                autoPlay
                                playsInline
                                muted
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "contain",
                                }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  top: "14px",
                                  left: "14px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "8px",
                                  background: "rgba(0,0,0,0.75)",
                                  padding: "6px 12px",
                                  borderRadius: "8px",
                                  backdropFilter: "blur(4px)",
                                }}
                              >
                                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10B981" }}></span>
                                <span style={{ color: "#FFFFFF", fontSize: "12px", fontWeight: "600" }}>Live Screen Share</span>
                                <button
                                  type="button"
                                  onClick={this.handleToggleScreenShare}
                                  style={{
                                    marginLeft: "8px",
                                    background: "#DC2626",
                                    border: "none",
                                    color: "#FFFFFF",
                                    borderRadius: "4px",
                                    padding: "2px 8px",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                  }}
                                >
                                  Stop Share
                                </button>
                              </div>
                            </div>
                          ) : (
                            /* Presentation Slide Deck Canvas */
                            <div
                              style={{
                                width: "100%",
                                height: "100%",
                                boxSizing: "border-box",
                                padding: "28px 36px 36px",
                                background: "radial-gradient(ellipse at 80% 20%, #064E3B 0%, #06281C 50%, #03140E 100%)",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                color: "#FFFFFF",
                                position: "relative",
                              }}
                            >
                              {/* Slide Header */}
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <span
                                    style={{
                                      padding: "4px 10px",
                                      borderRadius: "6px",
                                      background: "rgba(16,185,129,0.2)",
                                      border: "1px solid #10B981",
                                      color: "#6EE7B7",
                                      fontSize: "11px",
                                      fontWeight: "800",
                                      letterSpacing: "0.06em",
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    {`SLIDE ${(this.state.currentSlide || 0) + 1} OF ${this.state.slides?.length || 1}`}
                                  </span>
                                  <span style={{ color: "#9CA3AF", fontSize: "12px", fontWeight: "500" }}>
                                    {this.state.slides?.[this.state.currentSlide || 0]?.title || "SmartSplit Broadcast Deck"}
                                  </span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <button
                                    type="button"
                                    onClick={() => this.slideFileInputRef.current?.click()}
                                    title="Upload your own presentation slide images (.png, .jpg)"
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      padding: "6px 12px",
                                      borderRadius: "8px",
                                      background: "rgba(16,185,129,0.18)",
                                      border: "1px solid rgba(16,185,129,0.45)",
                                      color: "#34D399",
                                      fontSize: "12px",
                                      fontWeight: "700",
                                      cursor: "pointer",
                                    }}
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                      <polyline points="17 8 12 3 7 8" />
                                      <line x1="12" y1="3" x2="12" y2="15" />
                                    </svg>
                                    {"Upload Slides"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={this.handleOpenSlideModal}
                                    title="Create, customize, or rearrange slides"
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      padding: "6px 12px",
                                      borderRadius: "8px",
                                      background: "rgba(255,255,255,0.08)",
                                      border: "1px solid rgba(255,255,255,0.18)",
                                      color: "#FFFFFF",
                                      fontSize: "12px",
                                      fontWeight: "600",
                                      cursor: "pointer",
                                    }}
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M12 20h9" />
                                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                    </svg>
                                    {"Edit Deck"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={this.handleToggleScreenShare}
                                    title="Share PowerPoint, Keynote, Google Slides or any window"
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      padding: "6px 12px",
                                      borderRadius: "8px",
                                      background: "rgba(255,255,255,0.08)",
                                      border: "1px solid rgba(255,255,255,0.16)",
                                      color: "#FFFFFF",
                                      fontSize: "12px",
                                      fontWeight: "600",
                                      cursor: "pointer",
                                    }}
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                      <line x1="8" y1="21" x2="16" y2="21" />
                                      <line x1="12" y1="17" x2="12" y2="21" />
                                    </svg>
                                    {"Switch to Screen Share"}
                                  </button>
                                </div>
                              </div>

                              {/* Active Slide Content (Image or Custom Text) */}
                              {this.state.slides?.[this.state.currentSlide || 0]?.type === "image" &&
                              this.state.slides?.[this.state.currentSlide || 0]?.imageUrl ? (
                                <div
                                  style={{
                                    flex: "1",
                                    width: "100%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    margin: "10px 0",
                                    minHeight: "0",
                                    overflow: "hidden",
                                  }}
                                >
                                  <img
                                    src={this.state.slides[this.state.currentSlide || 0].imageUrl}
                                    alt={this.state.slides[this.state.currentSlide || 0].title || "Slide"}
                                    style={{
                                      maxWidth: "100%",
                                      maxHeight: "100%",
                                      objectFit: "contain",
                                      borderRadius: "8px",
                                      boxShadow: "0 8px 24px rgba(0,0,0,0.6)",
                                    }}
                                  />
                                </div>
                              ) : (
                                <div style={{ maxWidth: "70%", marginTop: "12px" }}>
                                  <h2
                                    style={{
                                      margin: "0 0 8px 0",
                                      fontSize: "24px",
                                      fontWeight: "800",
                                      letterSpacing: "-0.02em",
                                      color: "#FFFFFF",
                                      lineHeight: "1.25",
                                    }}
                                  >
                                    {this.state.slides?.[this.state.currentSlide || 0]?.title}
                                  </h2>
                                  {this.state.slides?.[this.state.currentSlide || 0]?.subtitle && (
                                    <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#6EE7B7", fontWeight: "600" }}>
                                      {this.state.slides[this.state.currentSlide || 0].subtitle}
                                    </p>
                                  )}
                                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {(this.state.slides?.[this.state.currentSlide || 0]?.bullets || []).map((bullet, idx) => (
                                      <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                                        <div
                                          style={{
                                            marginTop: "3px",
                                            width: "16px",
                                            height: "16px",
                                            borderRadius: "50%",
                                            background: "rgba(16,185,129,0.25)",
                                            border: "1px solid #10B981",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            flexShrink: 0,
                                          }}
                                        >
                                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="3">
                                            <polyline points="20 6 9 17 4 12"></polyline>
                                          </svg>
                                        </div>
                                        <span style={{ fontSize: "13px", color: "#E5E7EB", lineHeight: "1.4" }}>
                                          {bullet}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Slide Controls Footer */}
                              <div style={{ display: "flex", alignItems: "center", gap: "12px", zIndex: 5 }}>
                                <button
                                  type="button"
                                  onClick={this.handlePrevSlide}
                                  disabled={this.state.currentSlide === 0}
                                  style={{
                                    padding: "6px 14px",
                                    borderRadius: "8px",
                                    background: this.state.currentSlide === 0 ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.12)",
                                    border: "1px solid rgba(255,255,255,0.15)",
                                    color: this.state.currentSlide === 0 ? "#6B7280" : "#FFFFFF",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    cursor: this.state.currentSlide === 0 ? "not-allowed" : "pointer",
                                  }}
                                >
                                  {"◀ Prev"}
                                </button>
                                <div style={{ display: "flex", gap: "6px" }}>
                                  {(this.state.slides || []).map((_, idx) => (
                                    <span
                                      key={idx}
                                      onClick={() => this.setState({ currentSlide: idx })}
                                      style={{
                                        width: idx === this.state.currentSlide ? "20px" : "8px",
                                        height: "8px",
                                        borderRadius: "4px",
                                        background: idx === this.state.currentSlide ? "#10B981" : "rgba(255,255,255,0.25)",
                                        cursor: "pointer",
                                        transition: "all 0.2s ease",
                                      }}
                                    />
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={this.handleNextSlide}
                                  disabled={this.state.currentSlide >= (this.state.slides?.length || 1) - 1}
                                  style={{
                                    padding: "6px 14px",
                                    borderRadius: "8px",
                                    background:
                                      this.state.currentSlide >= (this.state.slides?.length || 1) - 1
                                        ? "rgba(255,255,255,0.04)"
                                        : "rgba(255,255,255,0.12)",
                                    border: "1px solid rgba(255,255,255,0.15)",
                                    color:
                                      this.state.currentSlide >= (this.state.slides?.length || 1) - 1
                                        ? "#6B7280"
                                        : "#FFFFFF",
                                    fontSize: "12px",
                                    fontWeight: "600",
                                    cursor:
                                      this.state.currentSlide >= (this.state.slides?.length || 1) - 1
                                        ? "not-allowed"
                                        : "pointer",
                                  }}
                                >
                                  {"Next ▶"}
                                </button>
                              </div>

                              {/* Hidden file input for batch slide image upload */}
                              <input
                                type="file"
                                ref={this.slideFileInputRef}
                                accept="image/*"
                                multiple
                                style={{ display: "none" }}
                                onChange={this.handleSlideFileUpload}
                              />
                            </div>
                          )}

                          {/* Picture-in-Picture Live Camera Feed */}
                          <div
                            style={{
                              position: "absolute",
                              bottom: "16px",
                              right: "16px",
                              width: "170px",
                              height: "106px",
                              borderRadius: "12px",
                              overflow: "hidden",
                              border: "2px solid #047857",
                              boxShadow: "0 10px 30px rgba(0,0,0,0.8)",
                              zIndex: 10,
                              background: "#0F1A15",
                            }}
                          >
                            <span
                              style={{
                                position: "absolute",
                                top: "6px",
                                left: "6px",
                                zIndex: 12,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                background: "rgba(0,0,0,0.75)",
                                color: "#10B981",
                                fontSize: "10px",
                                fontWeight: "800",
                                letterSpacing: "0.04em",
                              }}
                            >
                              <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#10B981" }}></span>
                              {"LIVE CAM"}
                            </span>
                            <video
                              ref={this.pipVideoRef}
                              autoPlay
                              playsInline
                              muted
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: this.state.hasMediaPermission ? "block" : "none",
                              }}
                            />
                            {!this.state.hasMediaPermission && (
                              <div
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: "#9CA3AF",
                                  fontSize: "11px",
                                  padding: "8px",
                                  textAlign: "center",
                                }}
                              >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M23 7l-7 5 7 5V7z"></path>
                                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                                </svg>
                                <span style={{ marginTop: "4px" }}>{"Camera Off"}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {this.state.scene === "soon" && (
                        <div
                          style={{
                            width: "100%",
                            height: "100%",
                            background: "radial-gradient(ellipse at center, #0B2518 0%, #05140D 60%, #020A06 100%)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "16px",
                            color: "#FFFFFF",
                            textAlign: "center",
                            padding: "24px",
                            position: "relative",
                            boxSizing: "border-box",
                          }}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 16px",
                              borderRadius: "999px",
                              background: "rgba(4,120,87,0.35)",
                              border: "1px solid #10B981",
                              color: "#6EE7B7",
                              fontSize: "12px",
                              fontWeight: "800",
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                            }}
                          >
                            <span
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "50%",
                                background: "#10B981",
                                animation: "ss-pulse 1.4s ease-in-out infinite",
                              }}
                            ></span>
                            {"Broadcast Intermission"}
                          </span>

                          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <div
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: "56px",
                                fontWeight: "800",
                                color: "#34D399",
                                letterSpacing: "2px",
                                textShadow: "0 0 30px rgba(16,185,129,0.4)",
                                lineHeight: "1",
                                margin: "6px 0",
                              }}
                            >
                              {`${String(Math.floor(this.state.soonSecondsLeft / 60)).padStart(2, "0")}:${String(
                                this.state.soonSecondsLeft % 60
                              ).padStart(2, "0")}`}
                            </div>
                            <h2 style={{ margin: "6px 0 0", fontSize: "24px", fontWeight: "800" }}>
                              {this.state.soonSecondsLeft === 0 ? "Stream Starting Now!" : "Stream Starting Soon"}
                            </h2>
                            <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#9CA3AF" }}>
                              {"Hold tight! Today's live broadcast will begin momentarily."}
                            </p>
                          </div>

                          {/* Sound wave visualizer bars */}
                          <div style={{ display: "flex", alignItems: "center", gap: "4px", height: "24px" }}>
                            {[12, 20, 16, 24, 14, 22, 10, 18, 24, 15, 20, 12].map((h, i) => (
                              <div
                                key={i}
                                style={{
                                  width: "3px",
                                  height: `${h}px`,
                                  background: "#10B981",
                                  borderRadius: "2px",
                                  opacity: 0.6 + (i % 3) * 0.2,
                                }}
                              />
                            ))}
                          </div>

                          {/* Live Adjustment Toolbar */}
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "10px",
                              marginTop: "8px",
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => this.handleAdjustSoonTime(60)}
                              style={{
                                padding: "6px 14px",
                                borderRadius: "8px",
                                background: "rgba(255,255,255,0.08)",
                                border: "1px solid rgba(255,255,255,0.18)",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: "600",
                                cursor: "pointer",
                              }}
                            >
                              {"+1 Min"}
                            </button>
                            <button
                              type="button"
                              onClick={() => this.handleAdjustSoonTime(300)}
                              style={{
                                padding: "6px 14px",
                                borderRadius: "8px",
                                background: "rgba(255,255,255,0.08)",
                                border: "1px solid rgba(255,255,255,0.18)",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: "600",
                                cursor: "pointer",
                              }}
                            >
                              {"+5 Min"}
                            </button>
                            <button
                              type="button"
                              onClick={this.handleResetSoonTime}
                              style={{
                                padding: "6px 14px",
                                borderRadius: "8px",
                                background: "rgba(255,255,255,0.08)",
                                border: "1px solid rgba(255,255,255,0.18)",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: "600",
                                cursor: "pointer",
                              }}
                            >
                              {"Reset (5m)"}
                            </button>
                            <button
                              type="button"
                              onClick={() => this.selectScene("cam")}
                              style={{
                                padding: "6px 16px",
                                borderRadius: "8px",
                                background: "#047857",
                                border: "none",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                boxShadow: "0 2px 8px rgba(4,120,87,0.4)",
                              }}
                            >
                              {"Switch to Camera Now"}
                            </button>
                          </div>
                        </div>
                      )}

                      {this.state.scene === "video" && (
                        <div
                          style={{
                            position: "relative",
                            width: "100%",
                            height: "100%",
                            background: "#000000",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                          }}
                        >
                          <video
                            ref={this.clipVideoRef}
                            src={this.state.selectedVideoUrl}
                            autoPlay
                            playsInline
                            loop
                            muted={this.state.videoMuted}
                            onTimeUpdate={(e) =>
                              this.setState({
                                videoCurrentTime: e.target.currentTime,
                                videoDuration: e.target.duration || 15,
                              })
                            }
                            onPlay={() => this.setState({ isPlayingVideo: true })}
                            onPause={() => this.setState({ isPlayingVideo: false })}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "contain",
                            }}
                          />

                          {/* Playout Header Badge */}
                          <div
                            style={{
                              position: "absolute",
                              top: "14px",
                              left: "14px",
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "6px 12px",
                              borderRadius: "8px",
                              background: "rgba(0,0,0,0.75)",
                              backdropFilter: "blur(4px)",
                              zIndex: 10,
                            }}
                          >
                            <span
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "50%",
                                background: "#34D399",
                                animation: "ss-pulse 1.4s ease-in-out infinite",
                              }}
                            ></span>
                            <span style={{ color: "#FFFFFF", fontSize: "12px", fontWeight: "700" }}>
                              {"VIDEO PLAYOUT ACTIVE · 1080p"}
                            </span>
                          </div>

                          {/* Bottom Player Overlay Bar */}
                          <div
                            style={{
                              position: "absolute",
                              bottom: "0",
                              left: "0",
                              right: "0",
                              padding: "16px 20px 14px",
                              background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.5) 60%, transparent 100%)",
                              display: "flex",
                              flexDirection: "column",
                              gap: "8px",
                              zIndex: 10,
                            }}
                          >
                            {/* Scrubber track */}
                            <div
                              style={{
                                width: "100%",
                                height: "4px",
                                background: "rgba(255,255,255,0.2)",
                                borderRadius: "2px",
                                cursor: "pointer",
                                position: "relative",
                              }}
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const pos = (e.clientX - rect.left) / rect.width;
                                if (this.clipVideoRef.current && this.state.videoDuration) {
                                  this.clipVideoRef.current.currentTime = pos * this.state.videoDuration;
                                }
                              }}
                            >
                              <div
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (this.state.videoCurrentTime / (this.state.videoDuration || 1)) * 100
                                  )}%`,
                                  height: "100%",
                                  background: "#10B981",
                                  borderRadius: "2px",
                                }}
                              />
                            </div>

                            {/* Controls Row */}
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <button
                                  type="button"
                                  onClick={this.handleTogglePlayVideo}
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "50%",
                                    background: "#10B981",
                                    border: "none",
                                    color: "#FFFFFF",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                  }}
                                  title={this.state.isPlayingVideo ? "Pause" : "Play"}
                                >
                                  {this.state.isPlayingVideo ? (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                      <rect x="6" y="4" width="4" height="16"></rect>
                                      <rect x="14" y="4" width="4" height="16"></rect>
                                    </svg>
                                  ) : (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                      <polygon points="5 3 19 12 5 21 5 3"></polygon>
                                    </svg>
                                  )}
                                </button>

                                <span
                                  style={{
                                    fontFamily: "'JetBrains Mono', monospace",
                                    fontSize: "12px",
                                    color: "#E5E7EB",
                                  }}
                                >
                                  {`${String(Math.floor(this.state.videoCurrentTime)).padStart(2, "0")}:${String(
                                    Math.floor(this.state.videoCurrentTime % 60)
                                  ).padStart(2, "0")} / ${String(
                                    Math.floor(this.state.videoDuration || 15)
                                  ).padStart(2, "0")}:15`}
                                </span>

                                <button
                                  type="button"
                                  onClick={this.handleToggleVideoMute}
                                  style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "#D1D5DB",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    padding: "4px",
                                  }}
                                  title={this.state.videoMuted ? "Unmute Broadcast Audio" : "Mute Broadcast Audio"}
                                >
                                  {this.state.videoMuted ? (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                                      <line x1="23" y1="9" x2="17" y2="15"></line>
                                      <line x1="17" y1="9" x2="23" y2="15"></line>
                                    </svg>
                                  ) : (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                                    </svg>
                                  )}
                                </button>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <button
                                  type="button"
                                  onClick={() => this.setState({ selectedVideoUrl: "/videos/promo-clip.mp4" }, () => {
                                    if (this.clipVideoRef.current) this.clipVideoRef.current.play().catch(() => {});
                                  })}
                                  style={{
                                    padding: "4px 10px",
                                    borderRadius: "6px",
                                    background: this.state.selectedVideoUrl === "/videos/promo-clip.mp4" ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.08)",
                                    border: `1px solid ${this.state.selectedVideoUrl === "/videos/promo-clip.mp4" ? "#10B981" : "rgba(255,255,255,0.15)"}`,
                                    color: "#FFFFFF",
                                    fontSize: "11px",
                                    fontWeight: "600",
                                    cursor: "pointer",
                                  }}
                                >
                                  {"Promo Clip"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => this.videoFileInputRef.current?.click()}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    padding: "4px 10px",
                                    borderRadius: "6px",
                                    background: "rgba(255,255,255,0.12)",
                                    border: "1px solid rgba(255,255,255,0.2)",
                                    color: "#FFFFFF",
                                    fontSize: "11px",
                                    fontWeight: "600",
                                    cursor: "pointer",
                                  }}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="17 8 12 3 7 8"></polyline>
                                    <line x1="12" y1="3" x2="12" y2="15"></line>
                                  </svg>
                                  {"Upload Video"}
                                </button>
                                <input
                                  type="file"
                                  ref={this.videoFileInputRef}
                                  accept="video/*"
                                  style={{ display: "none" }}
                                  onChange={this.handleCustomVideoUpload}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Fallback Permission Prompt */}
                      {!this.state.hasMediaPermission && this.state.scene === "cam" && (
                        <div
                          style={{
                            position: "absolute",
                            inset: "0",
                            background: "rgba(15,26,21,0.92)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "12px",
                            padding: "24px",
                            textAlign: "center",
                            color: "#FFFFFF",
                            zIndex: 8,
                          }}
                        >
                          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#34D399" strokeWidth="1.8">
                            <path d="M23 7l-7 5 7 5V7z"></path>
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                          </svg>
                          <p style={{ margin: "0", fontSize: "16px", fontWeight: "700" }}>{"Live Camera Access"}</p>
                          <p style={{ margin: "0", fontSize: "13px", color: "#9CA3AF", maxWidth: "360px" }}>
                            {"Connect your real camera and microphone to start previewing and streaming to your channels."}
                          </p>
                          <button
                            type="button"
                            onClick={this.initMediaDevices}
                            style={{
                              marginTop: "8px",
                              padding: "10px 20px",
                              borderRadius: "10px",
                              border: "none",
                              background: "#047857",
                              color: "#FFFFFF",
                              fontWeight: "700",
                              fontSize: "14px",
                              cursor: "pointer",
                              boxShadow: "0 4px 12px rgba(4,120,87,0.4)",
                            }}
                          >
                            {"Allow Camera & Microphone"}
                          </button>
                        </div>
                      )}

                      {v.isLive && (
                        <>
                          <span
                            style={{
                              position: "absolute",
                              top: "14px",
                              left: "14px",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              background: "#DC2626",
                              color: "#FFFFFF",
                              fontWeight: "800",
                              fontSize: "12px",
                              letterSpacing: "0.04em",
                              zIndex: 12,
                            }}
                          >
                            <span
                              style={{
                                width: "7px",
                                height: "7px",
                                borderRadius: "4px",
                                background: "#FFFFFF",
                                animation: "ss-pulse 1.4s ease-in-out infinite",
                              }}
                            ></span>
                            {"LIVE"}
                          </span>
                          <span
                            style={{
                              position: "absolute",
                              top: "14px",
                              right: "14px",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              background: "rgba(15,26,21,0.85)",
                              color: "#FFFFFF",
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: "12px",
                              zIndex: 12,
                            }}
                          >
                            {`${this.formatLiveTime(this.state.liveSeconds)} · 612 watching`}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Scene Selector */}
                    <div
                      role="radiogroup"
                      aria-label="Scene"
                      style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px" }}
                    >
                      {(v.scenes || []).map((sc, $index) => (
                        <button
                          key={$index}
                          type="button"
                          role="radio"
                          aria-checked={sc.on}
                          onClick={sc.pick}
                          style={css(sc.style)}
                        >
                          <span aria-hidden="true" style={css(sc.thumb)}></span>
                          <span
                            style={{ fontSize: "13px", fontWeight: "700", color: "#111827", whiteSpace: "nowrap" }}
                          >
                            {sc.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Device Configuration */}
                  <div
                    style={{
                      background: "#FFFFFF",
                      border: "1px solid #EBEDF1",
                      borderRadius: "20px",
                      boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.08)",
                      padding: "18px",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "14px",
                      alignItems: "flex-end",
                    }}
                  >
                    <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="lv-cam" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Camera"}
                      </label>
                      <SearchableSelect
                        id="lv-cam"
                        value={this.state.selectedCameraId}
                        options={this.state.cameras.length > 0 ? this.state.cameras : [{ value: "default", label: "Default Camera" }]}
                        onChange={this.handleCameraChange}
                        style={{ minHeight: "44px" }}
                      />
                    </div>

                    <div style={{ flex: "1 1 200px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="lv-mic" style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                        {"Microphone"}
                      </label>
                      <SearchableSelect
                        id="lv-mic"
                        value={this.state.selectedMicrophoneId}
                        options={this.state.microphones.length > 0 ? this.state.microphones : [{ value: "default", label: "Default Microphone" }]}
                        onChange={this.handleMicrophoneChange}
                        style={{ minHeight: "44px" }}
                      />
                    </div>

                    <div
                      aria-label={`Microphone level: ${this.state.micLevel}%`}
                      title={`Microphone input: ${this.state.micLevel}%`}
                      role="progressbar"
                      aria-valuenow={this.state.micLevel}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      style={{ flex: "1 1 160px", display: "flex", gap: "3px", height: "44px", alignItems: "center" }}
                    >
                      {[
                        { thresh: 4, activeColor: "#10B981" },
                        { thresh: 14, activeColor: "#10B981" },
                        { thresh: 26, activeColor: "#10B981" },
                        { thresh: 40, activeColor: "#34D399" },
                        { thresh: 55, activeColor: "#34D399" },
                        { thresh: 70, activeColor: "#F59E0B" },
                        { thresh: 84, activeColor: "#F59E0B" },
                        { thresh: 94, activeColor: "#EF4444" },
                      ].map((bar, idx) => {
                        const isActive = this.state.micLevel >= bar.thresh;
                        return (
                          <span
                            key={idx}
                            style={{
                              flex: "1",
                              height: isActive ? "14px" : "10px",
                              borderRadius: "2px",
                              background: isActive ? bar.activeColor : "#E3E6EC",
                              boxShadow: isActive ? `0 0 6px ${bar.activeColor}88` : "none",
                              transition: "height 0.08s ease, background 0.08s ease",
                            }}
                          />
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={this.handleToggleScreenShare}
                      style={{
                        minHeight: "44px",
                        padding: "0 16px",
                        borderRadius: "10px",
                        border: this.state.isScreenSharing ? "2px solid #047857" : "1px solid #CBD2DC",
                        background: this.state.isScreenSharing ? "#E7F6EE" : "#FFFFFF",
                        color: this.state.isScreenSharing ? "#047857" : "#111827",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {this.state.isScreenSharing ? "Stop sharing" : "Share screen"}
                    </button>
                  </div>
                </section>

                {/* Right: Destinations and Unified Chat */}
                <aside
                  aria-label="Destinations and chat"
                  style={{ flex: "1 1 340px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}
                >
                  {/* Destinations Section */}
                  <section
                    aria-labelledby="lv-dest"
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h2
                        id="lv-dest"
                        style={{ margin: "0", fontWeight: "800", fontSize: "17px", letterSpacing: "-0.02em" }}
                      >
                        {"Where you're going live"}
                      </h2>
                      <SmartLink href="/app/connections" style={{ fontSize: "12px", fontWeight: "700", color: "#047857" }}>
                        {"Add platform"}
                      </SmartLink>
                    </div>

                    {this.state.loading ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div
                            key={i}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              padding: "10px 12px",
                              borderRadius: "12px",
                              background: "#F8FAFC",
                              border: "1px solid #EEF0F2",
                            }}
                          >
                            <Skeleton width="34px" height="34px" borderRadius="10px" />
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "5px" }}>
                              <Skeleton width="50%" height="14px" />
                              <Skeleton width="75%" height="11px" />
                            </div>
                            <Skeleton width="36px" height="20px" borderRadius="10px" />
                          </div>
                        ))}
                      </div>
                    ) : (
                    <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                      {(v.dests || []).map((d) => (
                        <li key={d.id}>
                          <div
                            onClick={d.canToggle ? d.toggle : undefined}
                            style={css(d.row)}
                          >
                            <SocialIcon platform={d.id} size={34} />
                            <div style={{ flex: "1", minWidth: "0" }}>
                              <p style={{ margin: "0", fontWeight: "800", fontSize: "14px" }}>{d.name}</p>
                              <p style={{ margin: "0", fontSize: "12px", color: "#4B5563", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {d.sub}
                              </p>
                            </div>
                            {d.canToggle ? (
                              <span style={css(d.track)}>
                                <span style={css(d.knob)}></span>
                              </span>
                            ) : (
                              <span style={css(d.chip)}>{d.chipText}</span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                    )}

                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "10px",
                        padding: "12px",
                        borderRadius: "12px",
                        background: "#E7F6EE",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={clipAfter}
                        onChange={(e) => this.setState({ clipAfter: e.target.checked })}
                        style={{ marginTop: "2px", flex: "0 0 auto" }}
                      />
                      <span>
                        <span style={{ display: "block", fontWeight: "800" }}>
                          {"Turn the stream into clips after"}
                        </span>
                        <span style={{ display: "block", fontSize: "12px", color: "#374151" }}>
                          {"SmartSplit finds highlights, writes titles and queues them to post."}
                        </span>
                      </span>
                    </label>
                  </section>

                  {/* Multi-Platform Chat Section */}
                  <section
                    aria-labelledby="lv-chat"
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <h2
                        id="lv-chat"
                        style={{ margin: "0", fontWeight: "800", fontSize: "17px", letterSpacing: "-0.02em" }}
                      >
                        {"Chat from every platform"}
                      </h2>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#4B5563" }}>
                        {`${chat.length} comments`}
                      </span>
                    </div>

                    {this.state.loading ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "4px 0" }}>
                        {Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            <Skeleton width="22px" height="22px" borderRadius="6px" />
                            <div style={{ flex: 1, display: "flex", gap: "8px", alignItems: "center" }}>
                              <Skeleton width="60px" height="13px" />
                              <Skeleton width="55%" height="13px" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : chat.length === 0 ? (
                      <EmptyState
                        compact
                        type="live"
                        title="No live messages yet"
                        description="Incoming comments and reactions from your connected platforms will appear here in real time."
                      />
                    ) : (
                    <ul
                      style={{
                        listStyle: "none",
                        margin: "0",
                        padding: "0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        maxHeight: "280px",
                        overflowY: "auto",
                      }}
                    >
                      {chat.map((m, idx) => (
                        <li key={idx} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                          <SocialIcon platform={m.platform || "youtube"} size={22} rounded={6} />
                          <p style={{ margin: "0", fontSize: "13px" }}>
                            <strong>{m.user}</strong> <span style={{ color: "#374151" }}>{m.text || m.message}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                    )}

                    <form onSubmit={this.handleSendChat} style={{ display: "flex", gap: "8px" }}>
                      <input
                        id="lv-reply"
                        type="text"
                        value={chatReply}
                        onChange={(e) => this.setState({ chatReply: e.target.value })}
                        placeholder="Reply on every platform..."
                        style={{
                          flex: "1",
                          minWidth: "0",
                          minHeight: "44px",
                          boxSizing: "border-box",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#FFFFFF",
                          color: "#111827",
                        }}
                      />
                      <button
                        type="submit"
                        disabled={!chatReply.trim()}
                        style={{
                          minHeight: "44px",
                          padding: "0 16px",
                          borderRadius: "10px",
                          border: "0",
                          background: "#111827",
                          color: "#FFFFFF",
                          fontWeight: "700",
                          cursor: chatReply.trim() ? "pointer" : "not-allowed",
                          opacity: chatReply.trim() ? 1 : 0.6,
                        }}
                      >
                        {"Send"}
                      </button>
                    </form>
                  </section>
                </aside>
              </div>
            </div>
          </main>
        </div>

        {/* Slide Deck Customizer & Manager Modal */}
        {this.state.showSlideModal && (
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
            onClick={this.handleCloseSlideModal}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "840px",
                maxHeight: "90vh",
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
              {/* Modal Header */}
              <div
                style={{
                  padding: "20px 24px",
                  borderBottom: "1px solid #E5E7EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#FAFCFA",
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#111827" }}>
                    {"Broadcast Presentation Deck"}
                  </h2>
                  <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#6B7280" }}>
                    {"Create, customize, or upload slides for your live stream presentation."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={this.handleCloseSlideModal}
                  style={{
                    background: "#F3F4F6",
                    border: "none",
                    borderRadius: "8px",
                    width: "32px",
                    height: "32px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: "#4B5563",
                    fontSize: "16px",
                    fontWeight: "700",
                  }}
                >
                  {"✕"}
                </button>
              </div>

              {/* Modal Body: Two column layout */}
              <div
                style={{
                  display: "flex",
                  flex: "1",
                  minHeight: "420px",
                  maxHeight: "calc(90vh - 150px)",
                  overflow: "hidden",
                }}
              >
                {/* Left Column: Slide List & Add Slide */}
                <div
                  style={{
                    width: "260px",
                    borderRight: "1px solid #E5E7EB",
                    background: "#F9FAFB",
                    display: "flex",
                    flexDirection: "column",
                    padding: "16px",
                    gap: "12px",
                    boxSizing: "border-box",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: "800", color: "#4B5563", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {`Slides (${this.state.slides?.length || 0})`}
                    </span>
                    <button
                      type="button"
                      onClick={this.handleAddSlide}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "5px 10px",
                        borderRadius: "6px",
                        background: "#047857",
                        border: "none",
                        color: "#FFFFFF",
                        fontSize: "11px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {"+ New Slide"}
                    </button>
                  </div>

                  {/* Slide items list */}
                  <div
                    style={{
                      flex: 1,
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      paddingRight: "4px",
                    }}
                  >
                    {(this.state.slides || []).map((slide, idx) => {
                      const isSelected = idx === this.state.editingSlideIndex;
                      return (
                        <div
                          key={idx}
                          onClick={() => this.setState({ editingSlideIndex: idx, currentSlide: idx })}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            padding: "8px 10px",
                            borderRadius: "10px",
                            background: isSelected ? "#E7F6EE" : "#FFFFFF",
                            border: isSelected ? "2px solid #047857" : "1px solid #E5E7EB",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div
                            style={{
                              width: "28px",
                              height: "28px",
                              borderRadius: "6px",
                              background: isSelected ? "#047857" : "#E5E7EB",
                              color: isSelected ? "#FFFFFF" : "#4B5563",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "12px",
                              fontWeight: "800",
                              flexShrink: 0,
                            }}
                          >
                            {idx + 1}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p
                              style={{
                                margin: 0,
                                fontSize: "12px",
                                fontWeight: "700",
                                color: "#111827",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {slide.title || `Slide ${idx + 1}`}
                            </p>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: "600",
                                color: slide.type === "image" ? "#2563EB" : "#047857",
                                background: slide.type === "image" ? "#EFF6FF" : "#F0FDF4",
                                padding: "1px 5px",
                                borderRadius: "4px",
                              }}
                            >
                              {slide.type === "image" ? "🖼️ Image" : "📝 Text"}
                            </span>
                          </div>
                          <button
                            type="button"
                            title="Delete slide"
                            onClick={(e) => {
                              e.stopPropagation();
                              this.handleDeleteSlide(idx);
                            }}
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#9CA3AF",
                              cursor: "pointer",
                              padding: "4px",
                              display: "flex",
                              alignItems: "center",
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Batch Upload Shortcut on left */}
                  <button
                    type="button"
                    onClick={() => this.slideFileInputRef.current?.click()}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      background: "#FFFFFF",
                      border: "1px dashed #047857",
                      color: "#047857",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                    {"Import Multiple Slide Images"}
                  </button>
                </div>

                {/* Right Column: Slide Editor */}
                {(() => {
                  const editIdx = this.state.editingSlideIndex || 0;
                  const currentEditSlide = (this.state.slides || [])[editIdx] || {};
                  return (
                    <div
                      style={{
                        flex: 1,
                        padding: "20px 24px",
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: "18px",
                        boxSizing: "border-box",
                      }}
                    >
                      {/* Top bar of editor */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "14px", fontWeight: "800", color: "#111827" }}>
                          {`Editing Slide #${editIdx + 1}`}
                        </span>
                        {/* Slide Type Switcher */}
                        <div style={{ display: "inline-flex", background: "#F3F4F6", padding: "3px", borderRadius: "8px" }}>
                          <button
                            type="button"
                            onClick={() => this.handleUpdateSlide(editIdx, "type", "text")}
                            style={{
                              padding: "4px 12px",
                              borderRadius: "6px",
                              border: "none",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                              background: currentEditSlide.type !== "image" ? "#047857" : "transparent",
                              color: currentEditSlide.type !== "image" ? "#FFFFFF" : "#4B5563",
                            }}
                          >
                            {"Text & Bullets"}
                          </button>
                          <button
                            type="button"
                            onClick={() => this.handleUpdateSlide(editIdx, "type", "image")}
                            style={{
                              padding: "4px 12px",
                              borderRadius: "6px",
                              border: "none",
                              fontSize: "12px",
                              fontWeight: "700",
                              cursor: "pointer",
                              background: currentEditSlide.type === "image" ? "#047857" : "transparent",
                              color: currentEditSlide.type === "image" ? "#FFFFFF" : "#4B5563",
                            }}
                          >
                            {"Custom Image"}
                          </button>
                        </div>
                      </div>

                      {/* Slide Title */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                          {"Slide Title"}
                        </label>
                        <input
                          type="text"
                          value={currentEditSlide.title || ""}
                          onChange={(e) => this.handleUpdateSlide(editIdx, "title", e.target.value)}
                          placeholder="e.g. Audience Growth & Engagement"
                          style={{
                            height: "40px",
                            padding: "0 12px",
                            borderRadius: "8px",
                            border: "1px solid #CBD2DC",
                            fontSize: "14px",
                            color: "#111827",
                          }}
                        />
                      </div>

                      {currentEditSlide.type === "image" ? (
                        /* Image Upload Field */
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                          <label style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                            {"Slide Image"}
                          </label>
                          {currentEditSlide.imageUrl ? (
                            <div
                              style={{
                                position: "relative",
                                width: "100%",
                                height: "220px",
                                background: "#050B08",
                                borderRadius: "10px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                overflow: "hidden",
                                border: "1px solid #E5E7EB",
                              }}
                            >
                              <img
                                src={currentEditSlide.imageUrl}
                                alt="Slide Preview"
                                style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                              />
                              <button
                                type="button"
                                onClick={() => this.singleSlideImgInputRef.current?.click()}
                                style={{
                                  position: "absolute",
                                  bottom: "10px",
                                  right: "10px",
                                  padding: "6px 12px",
                                  borderRadius: "6px",
                                  background: "rgba(0,0,0,0.75)",
                                  border: "1px solid rgba(255,255,255,0.2)",
                                  color: "#FFFFFF",
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  cursor: "pointer",
                                }}
                              >
                                {"Replace Image"}
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() => this.singleSlideImgInputRef.current?.click()}
                              style={{
                                height: "180px",
                                borderRadius: "10px",
                                border: "2px dashed #CBD2DC",
                                background: "#F9FAFB",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "8px",
                                cursor: "pointer",
                                color: "#6B7280",
                              }}
                            >
                              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="1.8">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </svg>
                              <span style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>
                                {"Click to upload an image slide (.png, .jpg)"}
                              </span>
                              <span style={{ fontSize: "11px", color: "#9CA3AF" }}>
                                {"High resolution 16:9 slides recommended"}
                              </span>
                            </div>
                          )}
                          <input
                            type="file"
                            ref={this.singleSlideImgInputRef}
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={this.handleSingleSlideImageUpload}
                          />
                        </div>
                      ) : (
                        /* Text & Bullets Fields */
                        <>
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <label style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                              {"Subtitle / Category"}
                            </label>
                            <input
                              type="text"
                              value={currentEditSlide.subtitle || ""}
                              onChange={(e) => this.handleUpdateSlide(editIdx, "subtitle", e.target.value)}
                              placeholder="e.g. Live Presentation · Today's Main Session"
                              style={{
                                height: "40px",
                                padding: "0 12px",
                                borderRadius: "8px",
                                border: "1px solid #CBD2DC",
                                fontSize: "14px",
                                color: "#111827",
                              }}
                            />
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <label style={{ fontSize: "12px", fontWeight: "800", color: "#374151" }}>
                                {"Bullet Points (One per line)"}
                              </label>
                              <span style={{ fontSize: "11px", color: "#6B7280" }}>
                                {"Enter each key point on a new line"}
                              </span>
                            </div>
                            <textarea
                              rows={5}
                              value={(currentEditSlide.bullets || []).join("\n")}
                              onChange={(e) =>
                                this.handleUpdateSlide(
                                  editIdx,
                                  "bullets",
                                  e.target.value.split("\n").filter((b) => b !== "")
                                )
                              }
                              placeholder="• Reaching new audiences&#10;• Multi-platform live streaming&#10;• Automated highlight extraction"
                              style={{
                                padding: "10px 12px",
                                borderRadius: "8px",
                                border: "1px solid #CBD2DC",
                                fontSize: "13px",
                                color: "#111827",
                                fontFamily: "inherit",
                                lineHeight: "1.5",
                              }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: "16px 24px",
                  borderTop: "1px solid #E5E7EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#FAFCFA",
                }}
              >
                <button
                  type="button"
                  onClick={this.handleOpenResetConfirmModal}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    background: "#FFFFFF",
                    border: "1px solid #CBD2DC",
                    color: "#4B5563",
                    fontSize: "12px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  {"Reset to Default Template"}
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={this.handleCloseSlideModal}
                    style={{
                      padding: "8px 20px",
                      borderRadius: "8px",
                      background: "#047857",
                      border: "none",
                      color: "#FFFFFF",
                      fontSize: "13px",
                      fontWeight: "700",
                      cursor: "pointer",
                      boxShadow: "0 2px 8px rgba(4,120,87,0.3)",
                    }}
                  >
                    {"Done & Apply to Broadcast"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal: Go Live, End Stream, Reset Deck */}
        {this.state.confirmModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="live-modal-title"
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: this.state.confirmModal === "end" ? "rgba(22, 10, 10, 0.78)" : "rgba(8, 20, 15, 0.76)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              zIndex: 10000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              boxSizing: "border-box",
            }}
            onClick={this.handleCloseConfirmModal}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "520px",
                background: "#FFFFFF",
                borderRadius: "24px",
                boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.08)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                border: this.state.confirmModal === "end" ? "1px solid #FECACA" : "1px solid #D1FAE5",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Content for Go Live */}
              {this.state.confirmModal === "start" && (() => {
                const activeDests = (this.state.destinations.length > 0 ? this.state.destinations : this.getFallbackDestinations()).filter(
                  (d) => d.state === "ready" && !this.state.off[d.id]
                );
                const sceneLabels = {
                  cam: "Camera Preview",
                  slides: "Camera + Slides Deck",
                  soon: "Starting Soon Intermission",
                  video: "Video Playout Scene",
                };

                return (
                  <>
                    <div
                      style={{
                        padding: "24px 28px 20px",
                        background: "linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)",
                        borderBottom: "1px solid #E5E7EB",
                        display: "flex",
                        gap: "16px",
                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          width: "48px",
                          height: "48px",
                          borderRadius: "14px",
                          background: "linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)",
                          boxShadow: "0 4px 14px rgba(220, 38, 38, 0.35)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#FFFFFF",
                          flexShrink: 0,
                        }}
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3" fill="#FFFFFF" />
                          <path d="M6.3 6.3a8 8 0 0 0 0 11.4" />
                          <path d="M17.7 6.3a8 8 0 0 1 0 11.4" />
                          <path d="M3.5 3.5a12 12 0 0 0 0 17" />
                          <path d="M20.5 3.5a12 12 0 0 1 0 17" />
                        </svg>
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "2px 8px", borderRadius: "999px", background: "#FEE2E2", color: "#991B1B", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>
                          <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#DC2626", animation: "ss-pulse 1.4s ease-in-out infinite" }} />
                          {"Broadcast Confirmation"}
                        </div>
                        <h2 id="live-modal-title" style={{ margin: "0", fontSize: "20px", fontWeight: "800", color: "#111827", letterSpacing: "-0.02em" }}>
                          {"Start Live Broadcast?"}
                        </h2>
                        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563", lineHeight: 1.4 }}>
                          {"You are about to go live across your selected streaming destinations simultaneously."}
                        </p>
                      </div>
                    </div>

                    <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "16px" }}>
                      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "16px", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                          <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.04em" }}>{"Title"}</span>
                          <span style={{ fontSize: "14px", fontWeight: "800", color: "#0F172A", textAlign: "right", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "280px" }}>
                            {this.state.title || "Creator Live Stream"}
                          </span>
                        </div>

                        <div style={{ height: "1px", background: "#E2E8F0" }} />

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                          <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.04em" }}>{"Scene"}</span>
                          <span style={{ fontSize: "13px", fontWeight: "700", color: "#047857", background: "#E7F6EE", padding: "3px 10px", borderRadius: "8px" }}>
                            {sceneLabels[this.state.scene || "cam"]}
                          </span>
                        </div>

                        <div style={{ height: "1px", background: "#E2E8F0" }} />

                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                              {`Destinations (${activeDests.length})`}
                            </span>
                            <span style={{ fontSize: "12px", fontWeight: "600", color: "#047857" }}>{"All confirmed ready"}</span>
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {activeDests.map((dest) => (
                              <div
                                key={dest.id}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "8px",
                                  padding: "6px 12px",
                                  borderRadius: "10px",
                                  background: "#FFFFFF",
                                  border: "1px solid #CBD5E1",
                                  boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                                }}
                              >
                                <SocialIcon platform={dest.id} size={20} />
                                <span style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B" }}>{dest.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {this.state.clipAfter ? (
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", padding: "12px 14px", borderRadius: "12px", background: "#ECFDF5", border: "1px solid #A7F3D0" }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" style={{ marginTop: "1px", flexShrink: 0 }}>
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <div style={{ fontSize: "13px", color: "#065F46", lineHeight: 1.4 }}>
                            <strong style={{ fontWeight: "800" }}>{"Smart Highlights Enabled: "}</strong>
                            {"When you end this broadcast, SmartSplit will automatically find viral highlights and prepare clips."}
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", borderRadius: "12px", background: "#F1F5F9", color: "#475569", fontSize: "13px" }}>
                          <span style={{ fontWeight: "700" }}>{"Note:"}</span>
                          {"Auto-clipping is currently off for this stream."}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        padding: "18px 28px",
                        background: "#F8FAFC",
                        borderTop: "1px solid #E2E8F0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        gap: "12px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={this.handleCloseConfirmModal}
                        style={{
                          padding: "10px 20px",
                          borderRadius: "10px",
                          background: "#FFFFFF",
                          border: "1px solid #CBD5E1",
                          color: "#334155",
                          fontWeight: "700",
                          fontSize: "14px",
                          cursor: "pointer",
                          transition: "background 0.15s ease",
                        }}
                      >
                        {"Cancel"}
                      </button>

                      <button
                        type="button"
                        id="confirm-go-live-btn"
                        onClick={this.handleConfirmGoLive}
                        disabled={this.state.startingBroadcast}
                        style={{
                          padding: "10px 24px",
                          borderRadius: "10px",
                          background: "linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)",
                          border: "none",
                          color: "#FFFFFF",
                          fontWeight: "800",
                          fontSize: "14px",
                          cursor: this.state.startingBroadcast ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          boxShadow: "0 4px 14px rgba(220, 38, 38, 0.4)",
                        }}
                      >
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#FFFFFF", animation: "ss-pulse 1.4s ease-in-out infinite" }} />
                        {this.state.startingBroadcast ? "Connecting..." : "Confirm & Go Live"}
                      </button>
                    </div>
                  </>
                );
              })()}

              {/* Modal Content for End Stream */}
              {this.state.confirmModal === "end" && (
                <>
                  <div
                    style={{
                      padding: "24px 28px 20px",
                      background: "linear-gradient(180deg, #FEF2F2 0%, #FFFFFF 100%)",
                      borderBottom: "1px solid #FEE2E2",
                      display: "flex",
                      gap: "16px",
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "14px",
                        background: "#FEE2E2",
                        border: "1px solid #FECACA",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#DC2626",
                        flexShrink: 0,
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="4" y="4" width="16" height="16" rx="2" />
                      </svg>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "2px 8px", borderRadius: "999px", background: "#FEE2E2", color: "#991B1B", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>
                        {"End Broadcast"}
                      </div>
                      <h2 id="live-modal-title" style={{ margin: "0", fontSize: "20px", fontWeight: "800", color: "#991B1B", letterSpacing: "-0.02em" }}>
                        {"End Live Stream Broadcast?"}
                      </h2>
                      <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563", lineHeight: 1.4 }}>
                        {"Are you sure you want to stop this live broadcast? This will disconnect the stream across all active destinations."}
                      </p>
                    </div>
                  </div>

                  <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "16px", padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", fontWeight: "700", color: "#991B1B" }}>{"Total Broadcast Time"}</span>
                        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "18px", fontWeight: "800", color: "#B91C1C" }}>
                          {this.formatLiveTime(this.state.liveSeconds)}
                        </span>
                      </div>

                      <div style={{ height: "1px", background: "#FCA5A5" }} />

                      <p style={{ margin: 0, fontSize: "13px", color: "#7F1D1D", lineHeight: 1.45 }}>
                        {this.state.clipAfter
                          ? "✓ SmartSplit highlight extraction and auto-title generation will begin immediately as soon as you finish."
                          : "Stream recording will be completed and saved to your studio archive."}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "18px 28px",
                      background: "#F8FAFC",
                      borderTop: "1px solid #E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "12px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={this.handleCloseConfirmModal}
                      style={{
                        padding: "10px 20px",
                        borderRadius: "10px",
                        background: "#FFFFFF",
                        border: "1px solid #CBD5E1",
                        color: "#334155",
                        fontWeight: "700",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      {"Keep Streaming"}
                    </button>

                    <button
                      type="button"
                      id="confirm-end-stream-btn"
                      onClick={this.handleConfirmEndLive}
                      disabled={this.state.endingBroadcast}
                      style={{
                        padding: "10px 22px",
                        borderRadius: "10px",
                        background: "#DC2626",
                        border: "none",
                        color: "#FFFFFF",
                        fontWeight: "800",
                        fontSize: "14px",
                        cursor: this.state.endingBroadcast ? "not-allowed" : "pointer",
                        boxShadow: "0 4px 14px rgba(220, 38, 38, 0.4)",
                      }}
                    >
                      {this.state.endingBroadcast ? "Ending Stream..." : "End Stream Now"}
                    </button>
                  </div>
                </>
              )}

              {/* Modal Content for Reset Slides */}
              {this.state.confirmModal === "reset_slides" && (
                <>
                  <div
                    style={{
                      padding: "24px 28px 20px",
                      background: "linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)",
                      borderBottom: "1px solid #FEF3C7",
                      display: "flex",
                      gap: "16px",
                      alignItems: "flex-start",
                    }}
                  >
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "14px",
                        background: "#FEF3C7",
                        border: "1px solid #FDE68A",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#B45309",
                        flexShrink: 0,
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                      </svg>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "2px 8px", borderRadius: "999px", background: "#FEF3C7", color: "#92400E", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>
                        {"Reset Confirmation"}
                      </div>
                      <h2 id="live-modal-title" style={{ margin: "0", fontSize: "20px", fontWeight: "800", color: "#111827", letterSpacing: "-0.02em" }}>
                        {"Reset Presentation Deck?"}
                      </h2>
                      <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563", lineHeight: 1.4 }}>
                        {"Are you sure you want to restore the default SmartSplit slides? All custom slide edits and uploaded images in this deck will be cleared."}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "18px 28px",
                      background: "#F8FAFC",
                      borderTop: "1px solid #E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "12px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={this.handleCloseConfirmModal}
                      style={{
                        padding: "10px 20px",
                        borderRadius: "10px",
                        background: "#FFFFFF",
                        border: "1px solid #CBD5E1",
                        color: "#334155",
                        fontWeight: "700",
                        fontSize: "14px",
                        cursor: "pointer",
                      }}
                    >
                      {"Cancel"}
                    </button>

                    <button
                      type="button"
                      onClick={this.handleConfirmResetSlides}
                      style={{
                        padding: "10px 22px",
                        borderRadius: "10px",
                        background: "#B45309",
                        border: "none",
                        color: "#FFFFFF",
                        fontWeight: "800",
                        fontSize: "14px",
                        cursor: "pointer",
                        boxShadow: "0 4px 14px rgba(180, 83, 9, 0.35)",
                      }}
                    >
                      {"Reset Deck"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </>
    );
  }
}
