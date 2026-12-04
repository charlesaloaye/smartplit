import React from "react";
import AppSidebar from "../components/AppSidebar.jsx";
import SmartLink from "../components/SmartLink.jsx";
import SearchableSelect from "../components/SearchableSelect.jsx";
import api, { triggerFileDownload } from "../lib/api.js";
import auth from "../lib/auth.js";

const STARTER_SCRIPTS = [
  {
    label: "Viral 3-Sec Hook",
    style: "dramatic_hook",
    text: "Wait <short pause> watch what happens right here at the five second mark. <breath> Almost NOBODY catches this on the first watch.",
  },
  {
    label: "Spontaneous Reaction",
    style: "excited_reaction",
    text: "<gasp> Hold on, did he ACTUALLY just pull that off in a live match?! <chuckle> <breath> That has to be the wildest play of the year.",
  },
  {
    label: "Podcast Breakdown",
    style: "intimate_podcast",
    text: "<breath> Here is the real reason most creators burn out before they ever hit their stride, <short pause> and honestly <sigh> nobody talks about it.",
  },
  {
    label: "Documentary Narrator",
    style: "documentary",
    text: "In less than forty-eight hours, <short pause> a single decision changed the entire trajectory of the championship.",
  },
];

export default class VoiceStudioPage extends React.Component {
  constructor(props) {
    super(props);
    this.scriptRef = React.createRef();
    this.audioRef = React.createRef();

    this.state = {
      user: auth.getUser(),
      usage: null,
      loading: true,
      isProAllowed: true,
      voices: [],
      styles: [],
      vocalTags: [],
      recentVoiceovers: [],
      userClips: [],

      // Editor state
      titleInput: "Creator Hook Voiceover",
      scriptText: STARTER_SCRIPTS[0].text,
      selectedVoice: "Kore",
      selectedStyle: "conversational",
      customStylePrompt: "",
      autoHumanizeOnSynth: false,
      generateReactionTake: false,

      // Action states
      humanizing: false,
      humanizeNotes: null,
      synthesizing: false,
      synthesizedResult: null,
      statusMessage: null,

      // Apply to Clip state
      selectedClipId: "",
      clipOffsetSec: "0",
      clipDucking: true,
      applyingToClip: false,
      appliedClipResult: null,

      // Custom Voice Design Modal
      showDesignModal: false,
      designName: "",
      designGender: "female",
      designLang: "en-US",
      designPrompt: "",
      designingVoice: false,
    };

    this.handleInsertTag = this.handleInsertTag.bind(this);
    this.handleHumanize = this.handleHumanize.bind(this);
    this.handleSynthesize = this.handleSynthesize.bind(this);
    this.handleApplyToClip = this.handleApplyToClip.bind(this);
    this.handleDesignVoice = this.handleDesignVoice.bind(this);
  }

  async componentDidMount() {
    const params = new URLSearchParams(window.location.search);
    const clipIdParam = params.get("clip_id");
    const scriptParam = params.get("script");

    if (scriptParam) {
      this.setState({ scriptText: scriptParam });
    }
    if (clipIdParam) {
      this.setState({ selectedClipId: String(clipIdParam) });
    }

    try {
      const [catalogRes, usageRes, clipsRes] = await Promise.all([
        api.voice.catalog().catch(() => null),
        api.usage().catch(() => null),
        api.splits.getAllClips().catch(() => ({ clips: [] })),
      ]);

      const clips = clipsRes?.clips || [];
      this.setState({
        loading: false,
        usage: usageRes,
        isProAllowed: catalogRes ? Boolean(catalogRes.is_pro_allowed) : true,
        voices: catalogRes?.voices || [],
        styles: catalogRes?.styles || [],
        vocalTags: catalogRes?.vocal_tags || [],
        recentVoiceovers: catalogRes?.recent_voiceovers || [],
        userClips: clips,
        selectedClipId: clipIdParam || (clips[0] ? String(clips[0].id) : ""),
      });
    } catch (err) {
      this.setState({ loading: false });
    }
  }

  handleInsertTag(tag) {
    const textarea = this.scriptRef.current;
    const { scriptText } = this.state;

    if (!textarea) {
      this.setState({ scriptText: `${scriptText.trim()} ${tag} ` });
      return;
    }

    const start = textarea.selectionStart ?? scriptText.length;
    const end = textarea.selectionEnd ?? scriptText.length;
    const prefix = scriptText.slice(0, start);
    const suffix = scriptText.slice(end);
    const needLeadingSpace = prefix.length > 0 && !/\s$/.test(prefix);
    const needTrailingSpace = suffix.length === 0 || !/^\s/.test(suffix);
    const inserted = `${needLeadingSpace ? " " : ""}${tag}${needTrailingSpace ? " " : ""}`;
    const nextText = prefix + inserted + suffix;

    this.setState({ scriptText: nextText }, () => {
      textarea.focus();
      const cursor = start + inserted.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  async handleHumanize() {
    if (!this.state.scriptText.trim()) return;
    this.setState({ humanizing: true, statusMessage: null, humanizeNotes: null });

    try {
      const res = await api.voice.humanize({
        text: this.state.scriptText,
        style: this.state.selectedStyle,
      });

      this.setState({
        humanizing: false,
        scriptText: res.humanized_text || this.state.scriptText,
        humanizeNotes: res.notes || "Added natural breath cues and conversational pacing.",
        statusMessage: {
          type: "success",
          text: "Script rewritten with human breathing, micro-pauses, and natural emphasis.",
        },
      });
    } catch (err) {
      this.setState({
        humanizing: false,
        statusMessage: {
          type: "error",
          text: err.message || "Could not humanize script.",
        },
      });
    }
  }

  async handleSynthesize() {
    if (!this.state.scriptText.trim()) {
      this.setState({
        statusMessage: { type: "error", text: "Please enter a script to synthesize." },
      });
      return;
    }

    this.setState({ synthesizing: true, statusMessage: null });

    try {
      const res = await api.voice.synthesize({
        text: this.state.scriptText,
        voice: this.state.selectedVoice,
        style: this.state.selectedStyle,
        custom_style: this.state.customStylePrompt || null,
        humanize: this.state.autoHumanizeOnSynth,
        for_reaction: this.state.generateReactionTake,
        title: this.state.titleInput || "Creator Voiceover",
      });

      const newRecent = [
        {
          id: res.asset?.id,
          uuid: res.asset?.uuid,
          title: res.asset?.title || this.state.titleInput,
          duration: res.duration,
          audio_url: res.audio_url,
          download_url: res.download_url,
        },
        ...this.state.recentVoiceovers,
      ].slice(0, 10);

      this.setState(
        {
          synthesizing: false,
          synthesizedResult: res,
          scriptText: res.script_text || this.state.scriptText,
          recentVoiceovers: newRecent,
          statusMessage: {
            type: "success",
            text: `Synthesized ${res.duration || ""}s human-like voiceover with studio condenser warmth!`,
          },
        },
        () => {
          if (this.audioRef.current) {
            this.audioRef.current.load();
            this.audioRef.current.play().catch(() => {});
          }
        }
      );
    } catch (err) {
      this.setState({
        synthesizing: false,
        statusMessage: {
          type: "error",
          text: err.message || "Voice synthesis failed.",
        },
      });
    }
  }

  async handleApplyToClip() {
    const { selectedClipId, synthesizedResult, scriptText, selectedVoice, selectedStyle, clipOffsetSec, clipDucking } = this.state;
    if (!selectedClipId) {
      this.setState({
        statusMessage: { type: "error", text: "Please select a clip to mix the voiceover into." },
      });
      return;
    }

    this.setState({ applyingToClip: true, statusMessage: null, appliedClipResult: null });

    try {
      const payload = {
        voice: selectedVoice,
        style: selectedStyle,
        offset_sec: parseFloat(clipOffsetSec) || 0,
        ducking: clipDucking,
      };

      if (synthesizedResult?.asset?.id) {
        payload.voiceover_asset_id = synthesizedResult.asset.id;
      } else {
        payload.text = scriptText;
        payload.humanize = true;
      }

      const res = await api.voice.applyToClip(selectedClipId, payload);

      this.setState({
        applyingToClip: false,
        appliedClipResult: res.clip,
        statusMessage: {
          type: "success",
          text: `Voiceover mixed into "${res.clip?.title || `Clip #${selectedClipId}`}" with automatic sidechain audio ducking!`,
        },
      });
    } catch (err) {
      this.setState({
        applyingToClip: false,
        statusMessage: {
          type: "error",
          text: err.message || "Could not mix voiceover into clip.",
        },
      });
    }
  }

  async handleDesignVoice(e) {
    e?.preventDefault?.();
    const { designName, designGender, designLang, designPrompt } = this.state;
    if (!designName.trim() || designPrompt.trim().length < 10) {
      this.setState({
        statusMessage: {
          type: "error",
          text: "Provide a persona name and at least 10 characters describing the voice.",
        },
      });
      return;
    }

    this.setState({ designingVoice: true, statusMessage: null });

    try {
      const res = await api.voice.design({
        display_name: designName,
        gender: designGender,
        language_code: designLang,
        prompt: designPrompt,
      });

      const created = res.voice;
      this.setState({
        designingVoice: false,
        showDesignModal: false,
        designName: "",
        designPrompt: "",
        voices: [created, ...this.state.voices],
        selectedVoice: created.id,
        statusMessage: {
          type: "success",
          text: `Custom voice persona "${created.name}" created and selected!`,
        },
      });
    } catch (err) {
      this.setState({
        designingVoice: false,
        statusMessage: {
          type: "error",
          text: err.message || "Could not design custom voice.",
        },
      });
    }
  }

  render() {
    const {
      user,
      usage,
      isProAllowed,
      voices,
      styles,
      vocalTags,
      recentVoiceovers,
      userClips,
      titleInput,
      scriptText,
      selectedVoice,
      selectedStyle,
      customStylePrompt,
      generateReactionTake,
      humanizing,
      humanizeNotes,
      synthesizing,
      synthesizedResult,
      statusMessage,
      selectedClipId,
      clipOffsetSec,
      clipDucking,
      applyingToClip,
      appliedClipResult,
      showDesignModal,
    } = this.state;

    const activeVoiceObj = voices.find((v) => v.id === selectedVoice) || voices[0] || {
      id: "Kore",
      name: "Maya · Warm Creator",
      description: "Natural, conversational creator voice with warm studio presence.",
    };

    const aiMinutesRemaining = usage?.ai_minutes?.remaining ?? 120;

    return (
      <div
        className="ss-app-shell"
        style={{
          minHeight: "100vh",
          display: "flex",
          background: "#EEF3F0",
          fontFamily: "Manrope, sans-serif",
          color: "#111827",
        }}
      >
        <AppSidebar current="voice" user={user} usage={usage} />

        <main
          style={{
            flex: "1 1 0%",
            minWidth: 0,
            padding: "28px 28px 60px",
            boxSizing: "border-box",
          }}
        >
          <div style={{ maxWidth: "1240px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Header */}
            <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <span
                    style={{
                      background: "linear-gradient(135deg, #047857, #065F46)",
                      color: "#FFFFFF",
                      fontSize: "11px",
                      fontWeight: "800",
                      padding: "3px 10px",
                      borderRadius: "999px",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                    }}
                  >
                    PRO MODULE · GEMINI 3.8 FLASH TTS
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#047857" }}>
                    {`${aiMinutesRemaining} AI min available`}
                  </span>
                </div>
                <h1 style={{ margin: 0, fontSize: "26px", fontWeight: "800", letterSpacing: "-0.02em", color: "#111827" }}>
                  Human AI Voiceover Studio
                </h1>
                <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#4B5563" }}>
                  Generate realistic human narration with natural breathing, micro-pauses, custom vocal personas, and studio condenser warmth.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => this.setState({ showDesignModal: true })}
                  style={{
                    minHeight: "42px",
                    padding: "0 16px",
                    borderRadius: "10px",
                    border: "1.5px solid #047857",
                    background: "#FFFFFF",
                    color: "#047857",
                    fontWeight: "800",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Design Custom Voice
                </button>
              </div>
            </header>

            {/* Pro Upgrade Banner if on Free Plan */}
            {!isProAllowed && (
              <div
                style={{
                  background: "linear-gradient(135deg, #0F1A15 0%, #17271F 100%)",
                  border: "1px solid #047857",
                  borderRadius: "16px",
                  padding: "18px 22px",
                  color: "#FFFFFF",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                }}
              >
                <div>
                  <span style={{ fontSize: "11px", fontWeight: "800", color: "#34D399", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    SmartSplit Pro Feature
                  </span>
                  <h2 style={{ margin: "4px 0", fontSize: "17px", fontWeight: "800" }}>
                    Unlock Human-Like AI Voiceovers & Custom Voice Personas
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: "#A7B8AF" }}>
                    Upgrade to Pro to synthesize expressive human narration, design custom voices, and mix voiceovers into clips and reactions.
                  </p>
                </div>
                <SmartLink
                  href="/pricing"
                  style={{
                    minHeight: "42px",
                    padding: "0 18px",
                    borderRadius: "10px",
                    background: "#10B981",
                    color: "#0F1A15",
                    fontWeight: "800",
                    fontSize: "13px",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  Upgrade to Pro
                </SmartLink>
              </div>
            )}

            {/* Status Notification */}
            {statusMessage && (
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: "12px",
                  background: statusMessage.type === "error" ? "#FEF2F2" : "#ECFDF5",
                  border: `1px solid ${statusMessage.type === "error" ? "#FECACA" : "#A7F3D0"}`,
                  color: statusMessage.type === "error" ? "#991B1B" : "#065F46",
                  fontSize: "13px",
                  fontWeight: "700",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <span>{statusMessage.text}</span>
                <button
                  type="button"
                  onClick={() => this.setState({ statusMessage: null })}
                  style={{ background: "transparent", border: 0, color: "inherit", cursor: "pointer", fontWeight: "800" }}
                >
                  ✕
                </button>
              </div>
            )}

            {/* Main 2-Column Layout */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "22px", alignItems: "flex-start" }}>
              {/* Left Column: Script Director + Voice Personas */}
              <div style={{ flex: "2 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* Step 1: Choose Human Voice Persona */}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    padding: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.06)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#111827" }}>
                        1 · Select a Human Voice Persona
                      </h2>
                      <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6B7280" }}>
                        Each persona is anchored for natural vocal timbre, breathing, and conversational prosody.
                      </p>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#047857", background: "#ECFDF5", padding: "4px 10px", borderRadius: "999px" }}>
                      Selected: {activeVoiceObj.name}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                      gap: "10px",
                    }}
                  >
                    {voices.map((v) => {
                      const isSelected = v.id === selectedVoice;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => this.setState({ selectedVoice: v.id })}
                          style={{
                            textAlign: "left",
                            padding: "12px 14px",
                            borderRadius: "14px",
                            border: isSelected ? "2px solid #047857" : "1px solid #E5E7EB",
                            background: isSelected ? "#F0FDF4" : "#FAFAFA",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                            <span style={{ fontSize: "13px", fontWeight: "800", color: "#111827" }}>
                              {v.name}
                            </span>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: "800",
                                padding: "2px 7px",
                                borderRadius: "999px",
                                background: isSelected ? "#047857" : "#E5E7EB",
                                color: isSelected ? "#FFFFFF" : "#374151",
                              }}
                            >
                              {v.badge || v.language_code}
                            </span>
                          </div>
                          <span style={{ fontSize: "11.5px", color: "#4B5563", lineHeight: "1.4" }}>
                            {v.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Step 2: Script & Human Vocal Director */}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    padding: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.06)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#111827" }}>
                        2 · Script & Vocal Expression Director
                      </h2>
                      <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6B7280" }}>
                        Use ALL CAPS for stressed words and insert inline tags like {"<breath>"} or {"<chuckle>"} where a real person would pause or react.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={this.handleHumanize}
                      disabled={humanizing}
                      style={{
                        minHeight: "38px",
                        padding: "0 14px",
                        borderRadius: "10px",
                        border: "1px solid #A7F3D0",
                        background: "#ECFDF5",
                        color: "#065F46",
                        fontWeight: "800",
                        fontSize: "12.5px",
                        cursor: humanizing ? "wait" : "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
                      </svg>
                      {humanizing ? "Humanizing..." : "AI Director: Make It Sound Human"}
                    </button>
                  </div>

                  {/* Quick Starter Templates */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#6B7280" }}>Templates:</span>
                    {STARTER_SCRIPTS.map((tpl, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          this.setState({
                            scriptText: tpl.text,
                            selectedStyle: tpl.style,
                          })
                        }
                        style={{
                          padding: "4px 10px",
                          borderRadius: "999px",
                          border: "1px solid #E5E7EB",
                          background: "#F9FAFB",
                          fontSize: "11.5px",
                          fontWeight: "700",
                          color: "#374151",
                          cursor: "pointer",
                        }}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>

                  {/* Clickable Vocal Tags Toolbar */}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      background: "#F7F8F7",
                      border: "1px solid #E3E6EC",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: "800", color: "#047857", marginRight: "4px" }}>
                      Insert Human Sound:
                    </span>
                    {(vocalTags.length ? vocalTags : [
                      { tag: "<breath>", label: "Breath" },
                      { tag: "<short pause>", label: "Short Pause" },
                      { tag: "<long pause>", label: "Long Pause" },
                      { tag: "<chuckle>", label: "Chuckle" },
                      { tag: "<laugh>", label: "Laugh" },
                      { tag: "<sigh>", label: "Sigh" },
                      { tag: "<gasp>", label: "Gasp" },
                      { tag: "<whispers>", label: "Whisper" },
                    ]).map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        title={t.hint || `Insert ${t.tag}`}
                        onClick={() => this.handleInsertTag(t.tag)}
                        style={{
                          padding: "4px 9px",
                          borderRadius: "8px",
                          border: "1px solid #CBD5E1",
                          background: "#FFFFFF",
                          color: "#111827",
                          fontSize: "11.5px",
                          fontWeight: "700",
                          fontFamily: "'JetBrains Mono', monospace",
                          cursor: "pointer",
                        }}
                      >
                        + {t.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    ref={this.scriptRef}
                    rows={5}
                    value={scriptText}
                    onChange={(e) => this.setState({ scriptText: e.target.value })}
                    placeholder="Type what you want the narrator to say..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "14px",
                      borderRadius: "12px",
                      border: "1px solid #CBD2DC",
                      background: "#FFFFFF",
                      fontSize: "14px",
                      lineHeight: "1.6",
                      color: "#111827",
                      fontFamily: "Manrope, sans-serif",
                      resize: "vertical",
                    }}
                  />

                  {humanizeNotes && (
                    <div style={{ fontSize: "12px", color: "#065F46", background: "#ECFDF5", padding: "8px 12px", borderRadius: "8px" }}>
                      <strong>Director Note:</strong> {humanizeNotes}
                    </div>
                  )}

                  {/* Delivery Style & Title Row */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>
                        Delivery Style (Emotion & Pacing)
                      </label>
                      <select
                        value={selectedStyle}
                        onChange={(e) => this.setState({ selectedStyle: e.target.value })}
                        style={{
                          minHeight: "42px",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#F9FAFB",
                          fontSize: "13px",
                          fontWeight: "600",
                          color: "#111827",
                        }}
                      >
                        {(styles.length
                          ? styles
                          : [
                              { id: "conversational", label: "Natural Creator (Conversational)" },
                              { id: "dramatic_hook", label: "Viral Curiosity Hook" },
                              { id: "excited_reaction", label: "Animated Reaction" },
                              { id: "storyteller", label: "Engaging Storyteller" },
                              { id: "intimate_podcast", label: "Late-Night Podcast" },
                              { id: "documentary", label: "Cinematic Documentary" },
                            ]
                        ).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>
                        Voiceover Title
                      </label>
                      <input
                        type="text"
                        value={titleInput}
                        onChange={(e) => this.setState({ titleInput: e.target.value })}
                        placeholder="e.g. Clip #1 Opening Hook"
                        style={{
                          minHeight: "42px",
                          padding: "0 12px",
                          borderRadius: "10px",
                          border: "1px solid #CBD2DC",
                          background: "#F9FAFB",
                          fontSize: "13px",
                          color: "#111827",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", paddingTop: "4px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: "600", color: "#374151", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={generateReactionTake}
                        onChange={(e) => this.setState({ generateReactionTake: e.target.checked })}
                      />
                      Also render studio waveform video take for Reaction Studio
                    </label>

                    <button
                      type="button"
                      onClick={this.handleSynthesize}
                      disabled={synthesizing}
                      style={{
                        minHeight: "46px",
                        padding: "0 22px",
                        borderRadius: "12px",
                        border: 0,
                        background: "#047857",
                        color: "#FFFFFF",
                        fontWeight: "800",
                        fontSize: "14px",
                        cursor: synthesizing ? "wait" : "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        boxShadow: "0 4px 12px rgba(4,120,87,0.28)",
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
                      </svg>
                      {synthesizing ? "Synthesizing Human Voice..." : "Synthesize Human Voiceover"}
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Preview, Mix into Clip, & Recent Library */}
              <aside style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* Audio Preview & Actions Card */}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    padding: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -8px rgba(16,24,40,0.06)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#111827" }}>
                    3 · Studio Monitor & Mix into Clip
                  </h2>

                  {synthesizedResult ? (
                    <div
                      style={{
                        padding: "14px",
                        borderRadius: "14px",
                        background: "#0F1A15",
                        color: "#FFFFFF",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", fontWeight: "800", color: "#34D399" }}>
                          {synthesizedResult.voice?.name || "Human Voiceover"}
                        </span>
                        <span style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#A7B8AF" }}>
                          {`${synthesizedResult.duration || 0}s · Studio WAV`}
                        </span>
                      </div>

                      <audio
                        ref={this.audioRef}
                        controls
                        src={synthesizedResult.audio_url}
                        style={{ width: "100%", height: "38px" }}
                      />

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() =>
                            triggerFileDownload(
                              synthesizedResult.download_url || synthesizedResult.audio_url,
                              `voiceover-${synthesizedResult.asset?.id || Date.now()}.wav`
                            )
                          }
                          style={{
                            flex: 1,
                            minHeight: "36px",
                            borderRadius: "8px",
                            border: "1px solid rgba(255,255,255,0.2)",
                            background: "rgba(255,255,255,0.08)",
                            color: "#FFFFFF",
                            fontSize: "12px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          Download Audio (.WAV)
                        </button>

                        {synthesizedResult.reaction_recording_asset_id && (
                          <SmartLink
                            href={`/app/reaction?recording_asset_id=${synthesizedResult.reaction_recording_asset_id}`}
                            style={{
                              flex: 1,
                              minHeight: "36px",
                              borderRadius: "8px",
                              background: "#10B981",
                              color: "#0F1A15",
                              fontSize: "12px",
                              fontWeight: "800",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            Use in Reaction Studio →
                          </SmartLink>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: "18px",
                        borderRadius: "14px",
                        background: "#F9FAFB",
                        border: "1px dashed #CBD2DC",
                        textAlign: "center",
                        color: "#6B7280",
                        fontSize: "13px",
                      }}
                    >
                      Synthesize your script to audition the audio or mix it directly into any clip below.
                    </div>
                  )}

                  {/* Mix Directly into Clip */}
                  <div
                    style={{
                      paddingTop: "10px",
                      borderTop: "1px solid #EBEDF1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <span style={{ fontSize: "13px", fontWeight: "800", color: "#111827" }}>
                      Mix Voiceover into a Split Clip
                    </span>

                    <select
                      value={selectedClipId}
                      onChange={(e) => this.setState({ selectedClipId: e.target.value })}
                      style={{
                        minHeight: "40px",
                        padding: "0 10px",
                        borderRadius: "10px",
                        border: "1px solid #CBD2DC",
                        background: "#F9FAFB",
                        fontSize: "13px",
                        color: "#111827",
                      }}
                    >
                      <option value="">Select a clip...</option>
                      {userClips.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {`${c.title || `Clip #${c.id}`} (${c.duration_formatted || `${Math.round((c.duration_ms || 30000) / 1000)}s`})`}
                        </option>
                      ))}
                    </select>

                    <div style={{ display: "flex", gap: "12px", alignItems: "center", justifyContent: "space-between" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", fontWeight: "600", color: "#374151" }}>
                        <input
                          type="checkbox"
                          checked={clipDucking}
                          onChange={(e) => this.setState({ clipDucking: e.target.checked })}
                        />
                        Auto-duck clip audio while speaking
                      </label>

                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "12px", color: "#6B7280" }}>Start at (s):</span>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={clipOffsetSec}
                          onChange={(e) => this.setState({ clipOffsetSec: e.target.value })}
                          style={{
                            width: "64px",
                            minHeight: "34px",
                            padding: "0 8px",
                            borderRadius: "8px",
                            border: "1px solid #CBD2DC",
                            fontSize: "12px",
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={this.handleApplyToClip}
                      disabled={applyingToClip || !selectedClipId}
                      style={{
                        minHeight: "42px",
                        borderRadius: "10px",
                        border: "1.5px solid #047857",
                        background: "#E7F6EE",
                        color: "#065F46",
                        fontWeight: "800",
                        fontSize: "13px",
                        cursor: applyingToClip || !selectedClipId ? "not-allowed" : "pointer",
                      }}
                    >
                      {applyingToClip ? "Mixing Voiceover with FFmpeg..." : "Mix Voiceover into Selected Clip"}
                    </button>

                    {appliedClipResult?.video_url && (
                      <div style={{ marginTop: "6px", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <video
                          controls
                          src={appliedClipResult.video_url}
                          style={{ width: "100%", maxHeight: "220px", borderRadius: "10px", background: "#000" }}
                        />
                        <SmartLink
                          href={`/app/clips?split_id=${appliedClipResult.split_id || ""}`}
                          style={{ fontSize: "12px", fontWeight: "800", color: "#047857", textAlign: "center" }}
                        >
                          Open Updated Clip in Clip Editor →
                        </SmartLink>
                      </div>
                    )}
                  </div>
                </section>

                {/* Recent Voiceovers Library */}
                <section
                  style={{
                    background: "#FFFFFF",
                    border: "1px solid #EBEDF1",
                    borderRadius: "20px",
                    padding: "20px",
                    boxShadow: "0 1px 2px rgba(16,24,40,0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "800", color: "#111827" }}>
                    Recent Voiceovers
                  </h3>
                  {recentVoiceovers.length === 0 ? (
                    <p style={{ margin: 0, fontSize: "12.5px", color: "#6B7280" }}>
                      Your synthesized human voiceovers will appear here.
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {recentVoiceovers.map((vo) => (
                        <div
                          key={vo.id || vo.uuid}
                          style={{
                            padding: "10px 12px",
                            borderRadius: "12px",
                            background: "#F9FAFB",
                            border: "1px solid #E5E7EB",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: "12.5px", fontWeight: "800", color: "#111827" }}>
                              {vo.title}
                            </span>
                            <span style={{ fontSize: "11px", color: "#6B7280", fontFamily: "'JetBrains Mono', monospace" }}>
                              {vo.duration ? `${vo.duration}s` : ""}
                            </span>
                          </div>
                          <audio controls src={vo.audio_url} style={{ width: "100%", height: "32px" }} />
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </aside>
            </div>
          </div>
        </main>

        {/* Custom Voice Design Modal */}
        {showDesignModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 26, 21, 0.72)",
              backdropFilter: "blur(4px)",
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
            }}
            onClick={() => this.setState({ showDesignModal: false })}
          >
            <form
              onSubmit={this.handleDesignVoice}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "500px",
                background: "#FFFFFF",
                borderRadius: "20px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#111827" }}>
                  Design Custom Human Voice Persona
                </h3>
                <button
                  type="button"
                  onClick={() => this.setState({ showDesignModal: false })}
                  style={{ background: "transparent", border: 0, fontSize: "18px", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "#4B5563" }}>
                Describe your ideal narrator's age, accent, vocal timbre, and studio vibe. Gemini 3.8 Flash TTS creates a persistent custom voice ID for your account.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>Persona Name</label>
                <input
                  type="text"
                  required
                  value={this.state.designName}
                  onChange={(e) => this.setState({ designName: e.target.value })}
                  placeholder="e.g. Tunde · Lagos Tech Storyteller"
                  style={{ minHeight: "40px", padding: "0 12px", borderRadius: "10px", border: "1px solid #CBD2DC" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>Gender</label>
                  <select
                    value={this.state.designGender}
                    onChange={(e) => this.setState({ designGender: e.target.value })}
                    style={{ minHeight: "40px", padding: "0 10px", borderRadius: "10px", border: "1px solid #CBD2DC" }}
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>Accent / Locale</label>
                  <select
                    value={this.state.designLang}
                    onChange={(e) => this.setState({ designLang: e.target.value })}
                    style={{ minHeight: "40px", padding: "0 10px", borderRadius: "10px", border: "1px solid #CBD2DC" }}
                  >
                    <option value="en-US">English (US)</option>
                    <option value="en-GB">English (UK)</option>
                    <option value="en-NG">English (Nigeria)</option>
                    <option value="en-AU">English (Australia)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <label style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>
                  Vocal Persona Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={this.state.designPrompt}
                  onChange={(e) => this.setState({ designPrompt: e.target.value })}
                  placeholder="A warm, charismatic creator in their late 20s with a slight rasp, close-mic podcast presence, and relaxed conversational pacing."
                  style={{ padding: "10px 12px", borderRadius: "10px", border: "1px solid #CBD2DC", fontSize: "13px" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
                <button
                  type="button"
                  onClick={() => this.setState({ showDesignModal: false })}
                  style={{ minHeight: "40px", padding: "0 14px", borderRadius: "10px", border: "1px solid #CBD2DC", background: "#FFF", fontWeight: "700" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={this.state.designingVoice}
                  style={{ minHeight: "40px", padding: "0 18px", borderRadius: "10px", border: 0, background: "#047857", color: "#FFF", fontWeight: "800", cursor: "pointer" }}
                >
                  {this.state.designingVoice ? "Designing Voice..." : "Create Voice Persona"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }
}
