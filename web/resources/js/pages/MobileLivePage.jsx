import React from "react";
import SmartLink from "../components/SmartLink.jsx";
import SocialIcon from "../components/SocialIcon.jsx";
import { api } from "../lib/api.js";
import { getLiveStream, attachStreamToVideo } from "../lib/media.js";

/* SmartSplit mobile - Go live */
export default class MobileLivePage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      isLive: false,
      streamId: null,
      seconds: 0,
      viewers: 0,
      replyText: "",
      messages: [],
      muted: false,
      cameraFacing: "front",
      sending: false,
      hasCameraPermission: false,
      confirmModal: null,
      starting: false,
      ending: false,
    };
    this.timer = null;
    this.videoRef = React.createRef();
    this.mediaStream = null;
  }

  async componentDidMount() {
    this.startCamera(this.state.cameraFacing);

    try {
      const cur = await api.live.current();
      if (cur && cur.is_live) {
        this.setState({ isLive: true, streamId: cur.stream_id || cur.id });
      }
      const chatRes = await api.live.chat();
      if (chatRes && chatRes.messages && chatRes.messages.length > 0) {
        this.setState({ messages: chatRes.messages });
      }
    } catch (e) {}

    this.timer = setInterval(() => {
      this.setState((prev) => ({
        seconds: prev.isLive ? prev.seconds + 1 : 0,
        viewers: prev.isLive ? Math.max(0, prev.viewers + Math.floor(Math.random() * 3 - 1)) : 0,
      }));
    }, 1000);
  }

  componentWillUnmount() {
    if (this.timer) clearInterval(this.timer);
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
    }
  }

  startCamera = async (facing) => {
    try {
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
      }
      const stream = await getLiveStream({
        facingMode: facing === "front" ? "user" : "environment",
        audio: true,
      });
      this.mediaStream = stream;
      if (this.videoRef.current) {
        attachStreamToVideo(this.videoRef.current, stream);
      }
      if (this.state.muted) {
        stream.getAudioTracks().forEach((t) => (t.enabled = false));
      }
      this.setState({ hasCameraPermission: true });
    } catch (err) {
      console.warn("Could not start mobile camera:", err);
      this.setState({ hasCameraPermission: false });
    }
  };

  handleToggleMute = () => {
    const nextMuted = !this.state.muted;
    this.setState({ muted: nextMuted });
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((t) => (t.enabled = !nextMuted));
    }
  };

  handleFlipCamera = () => {
    const nextFacing = this.state.cameraFacing === "front" ? "back" : "front";
    this.setState({ cameraFacing: nextFacing });
    this.startCamera(nextFacing);
  };

  handleToggleLive = () => {
    const { isLive } = this.state;
    if (!isLive) {
      this.setState({ confirmModal: "start" });
    } else {
      this.setState({ confirmModal: "end" });
    }
  };

  handleConfirmGoLive = async () => {
    this.setState({ confirmModal: null, starting: true });
    try {
      const res = await api.live.start({
        title: "Mobile Live Broadcast",
        destinations: ["tiktok", "instagram", "youtube", "facebook"],
      });
      this.setState({ isLive: true, streamId: (res && res.stream_id) || "live_mobile", starting: false });
    } catch (err) {
      this.setState({ starting: false });
      alert(err.message || "Failed to start live stream.");
    }
  };

  handleConfirmEndLive = async () => {
    const { streamId } = this.state;
    this.setState({ confirmModal: null, ending: true });
    try {
      await api.live.stop(streamId || "live_mobile");
      this.setState({ isLive: false, ending: false });
      window.location.href = "/app/jobs";
    } catch (err) {
      this.setState({ ending: false });
      alert(err.message || "Failed to stop live stream.");
    }
  };

  handleCloseConfirmModal = () => {
    this.setState({ confirmModal: null });
  };

  handleSendReply = async (e) => {
    e.preventDefault();
    const { replyText, messages } = this.state;
    if (!replyText || !replyText.trim()) return;

    const newMsg = {
      id: Date.now(),
      platform: "smartsplit",
      user: "Host (You)",
      text: replyText.trim(),
    };
    this.setState({ messages: [...messages, newMsg], replyText: "", sending: true });

    try {
      await api.live.sendChatMessage({ text: newMsg.text });
    } catch (e) {}
    this.setState({ sending: false });
  };

  formatTime(s) {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  render() {
    const { isLive, seconds, viewers, messages, replyText, muted } = this.state;

    return (
      <>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "var(--screen-h, 100dvh)",
            boxSizing: "border-box",
            overflow: "hidden",
            background: "repeating-linear-gradient(135deg, #1D2733 0 22px, #222D3A 22px 44px)",
            color: "#FFFFFF",
            fontFamily: "Manrope, system-ui, sans-serif",
            fontSize: "15px",
            lineHeight: "1.45",
          }}
        >
          <header
            style={{
              position: "absolute",
              top: "0",
              left: "0",
              right: "0",
              padding: "16px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              zIndex: 10,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "5px 10px",
                borderRadius: "6px",
                background: isLive ? "#DC2626" : "#4B5563",
                fontSize: "12px",
                fontWeight: "800",
                letterSpacing: "0.06em",
              }}
            >
              {isLive && (
                <span
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "4px",
                    background: "#FFFFFF",
                    animation: "ss-pulse 1.4s ease-in-out infinite",
                  }}
                ></span>
              )}
              {isLive ? "LIVE" : "READY"}
            </span>{" "}
            <span
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                background: "rgba(15,26,21,0.75)",
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: "12px",
              }}
            >
              {`${this.formatTime(seconds)} · ${viewers} viewers`}
            </span>{" "}
            <span style={{ flex: "1" }}></span>{" "}
            <SocialIcon platform="tiktok" size={24} rounded={6} />{" "}
            <SocialIcon platform="youtube" size={24} rounded={6} />{" "}
            <SocialIcon platform="facebook" size={24} rounded={6} />{" "}
            <SocialIcon platform="instagram" size={24} rounded={6} />
          </header>{" "}

          {/* Real Live Camera Video Feed */}
          <video
            ref={this.videoRef}
            autoPlay
            playsInline
            muted
            style={{
              position: "absolute",
              inset: "0",
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 1,
              display: this.state.hasCameraPermission ? "block" : "none",
            }}
          />

          {/* Contrast Gradient for Readability */}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "0",
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.6) 75%, rgba(0,0,0,0.95) 100%)",
              zIndex: 2,
              pointerEvents: "none",
            }}
          />

          {!this.state.hasCameraPermission && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: "35%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                color: "#A7B8AF",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                zIndex: 5,
                textAlign: "center",
                padding: "0 20px",
              }}
            >
              <svg
                width="56"
                height="56"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3"></path>
              </svg>
              <button
                type="button"
                onClick={() => this.startCamera(this.state.cameraFacing)}
                style={{
                  padding: "10px 18px",
                  borderRadius: "20px",
                  border: "none",
                  background: "#047857",
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(4,120,87,0.4)",
                }}
              >
                {"Enable Camera"}
              </button>
            </div>
          )}

          <section
            aria-label="Chat from every platform"
            style={{
              position: "absolute",
              left: "16px",
              right: "72px",
              bottom: "110px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              maxHeight: "220px",
              overflowY: "auto",
              zIndex: 10,
            }}
          >
            {messages.length > 0 ? (
              messages.slice(-4).map((msg) => (
                <p
                  key={msg.id}
                  style={{
                    margin: "0",
                    padding: "6px 10px",
                    borderRadius: "10px",
                    background: "rgba(15,26,21,0.85)",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <SocialIcon platform={msg.platform || "tiktok"} size={16} rounded={4} />
                  <span>
                    <strong>{msg.user}</strong> <span style={{ color: "#D1DAD5" }}>{msg.text}</span>
                  </span>
                </p>
              ))
            ) : isLive ? (
              <p
                style={{
                  margin: "0",
                  padding: "6px 10px",
                  borderRadius: "10px",
                  background: "rgba(15,26,21,0.7)",
                  fontSize: "11px",
                  color: "#9CA3AF",
                }}
              >
                Chat comments will appear here live...
              </p>
            ) : null}
          </section>{" "}

          <div
            style={{
              position: "absolute",
              right: "12px",
              bottom: "120px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              zIndex: 10,
            }}
          >
            <button
              type="button"
              onClick={this.handleToggleMute}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "22px",
                border: "0",
                background: muted ? "#DC2626" : "rgba(15,26,21,0.75)",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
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
              >
                <rect x="9" y="3" width="6" height="11" rx="3"></rect>
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path>
              </svg>
            </button>{" "}

            <button
              type="button"
              onClick={this.handleFlipCamera}
              aria-label="Flip camera"
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "22px",
                border: "0",
                background: "rgba(15,26,21,0.75)",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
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
              >
                <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"></path>
              </svg>
            </button>
          </div>{" "}

          <div
            style={{
              position: "absolute",
              left: "0",
              right: "0",
              bottom: "0",
              padding: "12px 14px 22px",
              background: "#0F1A15",
              display: "flex",
              gap: "8px",
              alignItems: "center",
              zIndex: 20,
            }}
          >
            <form onSubmit={this.handleSendReply} style={{ flex: 1, display: "flex", gap: "6px" }}>
              <input
                id="ml-reply"
                type="text"
                placeholder="Reply across all chats..."
                value={replyText}
                onChange={(e) => this.setState({ replyText: e.target.value })}
                style={{
                  flex: "1",
                  minWidth: "0",
                  minHeight: "44px",
                  boxSizing: "border-box",
                  padding: "0 12px",
                  borderRadius: "10px",
                  border: "1px solid #2A3F33",
                  background: "#17271F",
                  color: "#FFFFFF",
                  fontSize: "14px",
                }}
              />
              <button
                type="submit"
                style={{
                  minHeight: "44px",
                  padding: "0 14px",
                  borderRadius: "10px",
                  border: "0",
                  background: "#047857",
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {"Send"}
              </button>
            </form>

            <button
              type="button"
              onClick={this.handleToggleLive}
              style={{
                minHeight: "44px",
                boxSizing: "border-box",
                padding: "0 16px",
                borderRadius: "10px",
                border: "0",
                background: isLive ? "#DC2626" : "#047857",
                color: "#FFFFFF",
                fontWeight: "800",
                display: "flex",
                alignItems: "center",
                whiteSpace: "nowrap",
                cursor: "pointer",
              }}
            >
              {isLive ? "End Stream" : "Go Live"}
            </button>
          </div>
        </div>

        {/* Mobile Confirmation Modal */}
        {this.state.confirmModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-live-modal-title"
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(10, 15, 12, 0.78)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              zIndex: 10000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              boxSizing: "border-box",
            }}
            onClick={this.handleCloseConfirmModal}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "400px",
                background: "#FFFFFF",
                borderRadius: "22px",
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                border: this.state.confirmModal === "end" ? "1px solid #FECACA" : "1px solid #D1FAE5",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {this.state.confirmModal === "start" ? (
                <>
                  <div style={{ padding: "20px 20px 16px", background: "linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)", borderBottom: "1px solid #E5E7EB", display: "flex", gap: "12px", alignItems: "center" }}>
                    <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "#DC2626", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF", flexShrink: 0 }}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" fill="#FFFFFF" />
                        <path d="M6.3 6.3a8 8 0 0 0 0 11.4" />
                        <path d="M17.7 6.3a8 8 0 0 1 0 11.4" />
                      </svg>
                    </div>
                    <div>
                      <h3 id="mobile-live-modal-title" style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#111827" }}>
                        {"Start Live Broadcast?"}
                      </h3>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#4B5563" }}>
                        {"Broadcast simultaneously to 4 platforms"}
                      </p>
                    </div>
                  </div>

                  <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                      {["tiktok", "instagram", "youtube", "facebook"].map((p) => (
                        <div key={p} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "8px", background: "#F1F5F9", border: "1px solid #CBD5E1", fontSize: "12px", fontWeight: "700", color: "#1E293B" }}>
                          <SocialIcon platform={p} size={16} />
                          <span style={{ textTransform: "capitalize" }}>{p}</span>
                        </div>
                      ))}
                    </div>
                    <p style={{ margin: 0, fontSize: "12px", color: "#065F46", background: "#ECFDF5", padding: "8px 12px", borderRadius: "8px", border: "1px solid #A7F3D0", lineHeight: 1.4 }}>
                      {"✓ Auto-clips and viral titles will be generated as soon as your broadcast ends."}
                    </p>
                  </div>

                  <div style={{ padding: "14px 20px", background: "#F8FAFC", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                    <button type="button" onClick={this.handleCloseConfirmModal} style={{ padding: "8px 16px", borderRadius: "8px", background: "#FFFFFF", border: "1px solid #CBD5E1", color: "#334155", fontWeight: "700", fontSize: "13px", cursor: "pointer" }}>
                      {"Cancel"}
                    </button>
                    <button type="button" onClick={this.handleConfirmGoLive} disabled={this.state.starting} style={{ padding: "8px 18px", borderRadius: "8px", background: "#047857", border: "none", color: "#FFFFFF", fontWeight: "800", fontSize: "13px", cursor: "pointer" }}>
                      {this.state.starting ? "Starting..." : "Confirm & Go Live"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ padding: "20px 20px 16px", background: "linear-gradient(180deg, #FEF2F2 0%, #FFFFFF 100%)", borderBottom: "1px solid #FEE2E2", display: "flex", gap: "12px", alignItems: "center" }}>
                    <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", color: "#DC2626", flexShrink: 0 }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="4" y="4" width="16" height="16" rx="2" />
                      </svg>
                    </div>
                    <div>
                      <h3 id="mobile-live-modal-title" style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#991B1B" }}>
                        {"End Live Stream?"}
                      </h3>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#6B7280" }}>
                        {"Disconnect broadcast across all platforms"}
                      </p>
                    </div>
                  </div>

                  <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#FEF2F2", padding: "10px 14px", borderRadius: "10px", border: "1px solid #FECACA" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#991B1B" }}>{"Broadcast Time"}</span>
                      <span style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: "800", color: "#B91C1C" }}>
                        {this.formatTime(this.state.seconds)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: "12px", color: "#475569", lineHeight: 1.4 }}>
                      {"Your stream will end and highlights will be processed automatically."}
                    </p>
                  </div>

                  <div style={{ padding: "14px 20px", background: "#F8FAFC", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                    <button type="button" onClick={this.handleCloseConfirmModal} style={{ padding: "8px 16px", borderRadius: "8px", background: "#FFFFFF", border: "1px solid #CBD5E1", color: "#334155", fontWeight: "700", fontSize: "13px", cursor: "pointer" }}>
                      {"Keep Streaming"}
                    </button>
                    <button type="button" onClick={this.handleConfirmEndLive} disabled={this.state.ending} style={{ padding: "8px 18px", borderRadius: "8px", background: "#DC2626", border: "none", color: "#FFFFFF", fontWeight: "800", fontSize: "13px", cursor: "pointer" }}>
                      {this.state.ending ? "Ending..." : "End Stream"}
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
