import React from "react";

/**
 * SmartSplit branded video player.
 *
 * Replaces the browser's native controls (no download, no picture-in-picture,
 * no right-click save) with SmartSplit's own play bar, speed menu and fullscreen.
 *
 * Props:
 * - src, poster: media URLs
 * - label: badge text shown top-left (e.g. "Clip 01")
 * - trimStart, trimEnd: optional seconds inside the file; playback is kept inside this range
 * - busy: string shown over the video while the clip is being re-cut (optional)
 * - onTimeUpdate(seconds), onDurationChange(seconds): optional callbacks
 * - ref: forwarded to the underlying <video> element
 */

const SPEEDS = [0.5, 1, 1.25, 1.5, 2];

const PLAYER_CSS = `
.ss-player { position: relative; width: 100%; height: 100%; background: #0B1410; overflow: hidden; user-select: none; -webkit-user-select: none; outline: none; font-family: Manrope, system-ui, sans-serif; }
.ss-player video { width: 100%; height: 100%; object-fit: contain; display: block; background: #0B1410; }
.ss-player video::-webkit-media-controls { display: none !important; }
.ss-player__shade { position: absolute; inset: auto 0 0 0; height: 45%; background: linear-gradient(to top, rgba(6,14,10,0.92), rgba(6,14,10,0)); pointer-events: none; transition: opacity .25s ease; }
.ss-player__bar { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 14px 12px; display: flex; flex-direction: column; gap: 6px; transition: opacity .25s ease, transform .25s ease; }
.ss-player--idle .ss-player__bar, .ss-player--idle .ss-player__shade, .ss-player--idle .ss-player__badge { opacity: 0; }
.ss-player--idle .ss-player__bar { transform: translateY(8px); }
.ss-player--idle { cursor: none; }
.ss-player__track { position: relative; height: 18px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
.ss-player__rail { position: relative; width: 100%; height: 4px; border-radius: 999px; background: rgba(255,255,255,0.18); transition: height .15s ease; }
.ss-player__track:hover .ss-player__rail, .ss-player__track--drag .ss-player__rail { height: 6px; }
.ss-player__buffered { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: rgba(255,255,255,0.28); }
.ss-player__trim { position: absolute; top: 0; bottom: 0; border-radius: inherit; background: rgba(52,211,153,0.28); }
.ss-player__fill { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: linear-gradient(90deg, #059669, #34D399); }
.ss-player__knob { position: absolute; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 0 0 4px rgba(52,211,153,0.45), 0 2px 6px rgba(0,0,0,0.4); transform: scale(0); transition: transform .15s ease; }
.ss-player__track:hover .ss-player__knob, .ss-player__track--drag .ss-player__knob { transform: scale(1); }
.ss-player__hover-time { position: absolute; bottom: 20px; transform: translateX(-50%); padding: 3px 7px; border-radius: 6px; background: rgba(6,14,10,0.9); color: #FFFFFF; font: 600 11px 'JetBrains Mono', monospace; pointer-events: none; white-space: nowrap; }
.ss-player__row { display: flex; align-items: center; gap: 6px; color: #FFFFFF; }
.ss-player__btn { width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 10px; background: transparent; color: #FFFFFF; cursor: pointer; transition: background .15s ease, color .15s ease; padding: 0; }
.ss-player__btn:hover { background: rgba(255,255,255,0.12); color: #34D399; }
.ss-player__btn:focus-visible, .ss-player__speed-item:focus-visible { outline: 2px solid #34D399; outline-offset: 1px; }
.ss-player__time { font: 600 12px 'JetBrains Mono', monospace; color: rgba(255,255,255,0.92); margin-left: 4px; white-space: nowrap; }
.ss-player__time span { color: rgba(255,255,255,0.55); }
.ss-player__spacer { flex: 1; }
.ss-player__volume { width: 0; opacity: 0; transition: width .2s ease, opacity .2s ease; accent-color: #34D399; cursor: pointer; }
.ss-player__vol-wrap:hover .ss-player__volume, .ss-player__volume:focus { width: 72px; opacity: 1; }
.ss-player__vol-wrap { display: flex; align-items: center; }
.ss-player__speed { position: relative; }
.ss-player__speed-btn { min-width: 44px; height: 28px; padding: 0 8px; border: 1px solid rgba(255,255,255,0.25); border-radius: 8px; background: rgba(255,255,255,0.06); color: #FFFFFF; font: 700 12px Manrope, sans-serif; cursor: pointer; }
.ss-player__speed-btn:hover { border-color: #34D399; color: #34D399; }
.ss-player__speed-menu { position: absolute; right: 0; bottom: 36px; min-width: 96px; padding: 6px; border-radius: 12px; background: rgba(10,20,15,0.96); border: 1px solid rgba(52,211,153,0.25); box-shadow: 0 12px 28px rgba(0,0,0,0.45); display: flex; flex-direction: column; gap: 2px; }
.ss-player__speed-item { border: 0; border-radius: 8px; padding: 7px 10px; background: transparent; color: #E5E7EB; font: 600 12px Manrope, sans-serif; text-align: left; cursor: pointer; }
.ss-player__speed-item:hover { background: rgba(52,211,153,0.14); color: #FFFFFF; }
.ss-player__speed-item--on { color: #34D399; }
.ss-player__center { position: absolute; left: 50%; top: 50%; width: 72px; height: 72px; margin: -36px 0 0 -36px; border: 0; border-radius: 50%; background: rgba(4,120,87,0.92); color: #FFFFFF; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 0 0 8px rgba(52,211,153,0.18), 0 10px 30px rgba(0,0,0,0.45); transition: transform .2s ease, background .2s ease; }
.ss-player__center:hover { transform: scale(1.06); background: #059669; }
.ss-player__badge { position: absolute; left: 16px; top: 16px; display: flex; gap: 8px; align-items: center; transition: opacity .25s ease; pointer-events: none; }
.ss-player__chip { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(14,16,20,0.78); color: #FFFFFF; backdrop-filter: blur(4px); }
.ss-player__brand { position: absolute; right: 16px; top: 16px; display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; background: rgba(14,16,20,0.55); backdrop-filter: blur(4px); color: rgba(255,255,255,0.9); font-size: 12px; font-weight: 700; pointer-events: none; transition: opacity .25s ease; }
.ss-player--idle .ss-player__brand { opacity: 0.35; }
.ss-player__overlay { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 12px; align-items: center; justify-content: center; background: rgba(6,14,10,0.72); color: #FFFFFF; font-size: 14px; font-weight: 600; text-align: center; padding: 16px; }
.ss-player__spinner { width: 40px; height: 40px; border-radius: 50%; border: 3px solid rgba(52,211,153,0.25); border-top-color: #34D399; animation: ss-spin .8s linear infinite; }
.ss-player__waiting { position: absolute; left: 50%; top: 50%; margin: -20px 0 0 -20px; pointer-events: none; }
.ss-player:fullscreen { border-radius: 0; }
`;

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const Icon = {
  play: (size = 20) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14z" />
    </svg>
  ),
  pause: (size = 20) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
    </svg>
  ),
  replay: (size = 20) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  ),
  back: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 17l-5-5 5-5" />
      <path d="M18 17l-5-5 5-5" />
    </svg>
  ),
  forward: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 17l5-5-5-5" />
      <path d="M6 17l5-5-5-5" />
    </svg>
  ),
  volume: (muted) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4z" fill="currentColor" />
      {muted ? (
        <>
          <path d="M22 9l-6 6" />
          <path d="M16 9l6 6" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  ),
  fullscreen: (on) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {on ? (
        <path d="M9 3v4a2 2 0 0 1-2 2H3M21 9h-4a2 2 0 0 1-2-2V3M3 15h4a2 2 0 0 1 2 2v4M15 21v-4a2 2 0 0 1 2-2h4" />
      ) : (
        <path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4" />
      )}
    </svg>
  ),
  logo: () => (
    <svg width="16" height="16" viewBox="0 0 26 26" aria-hidden="true">
      <rect x="2" y="5" width="10" height="16" rx="2" fill="#34D399" />
      <rect x="15" y="6" width="9" height="14" rx="2" fill="none" stroke="#34D399" strokeWidth="2" />
    </svg>
  ),
};

const ClipPlayer = React.forwardRef(function ClipPlayer(
  { src, poster, label, trimStart, trimEnd, busy, onTimeUpdate, onDurationChange, onError },
  forwardedRef
) {
  const rootRef = React.useRef(null);
  const videoRef = React.useRef(null);
  const trackRef = React.useRef(null);
  const idleTimer = React.useRef(null);

  const [playing, setPlaying] = React.useState(false);
  const [current, setCurrent] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const [buffered, setBuffered] = React.useState(0);
  const [waiting, setWaiting] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [volume, setVolume] = React.useState(1);
  const [speed, setSpeed] = React.useState(1);
  const [speedOpen, setSpeedOpen] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [idle, setIdle] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [hoverX, setHoverX] = React.useState(null);
  const [started, setStarted] = React.useState(false);

  const setRefs = React.useCallback(
    (node) => {
      videoRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef]
  );

  // Playable range inside the file, narrowed by the trim handles when they sit inside it.
  const rangeStart = Math.max(0, Math.min(duration || 0, Number.isFinite(trimStart) ? trimStart : 0));
  const rangeEnd = Math.max(rangeStart, Math.min(duration || 0, Number.isFinite(trimEnd) ? trimEnd : duration || 0));
  const hasTrim = duration > 0 && (rangeStart > 0.05 || rangeEnd < duration - 0.05);
  const atEnd = started && !playing && duration > 0 && current >= rangeEnd - 0.05;

  // Reset state when the clip changes.
  React.useEffect(() => {
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    setBuffered(0);
    setStarted(false);
    setSpeedOpen(false);
  }, [src]);

  React.useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = speed;
  }, [speed, src]);

  React.useEffect(() => {
    const onFs = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  React.useEffect(() => () => clearTimeout(idleTimer.current), []);

  const wake = React.useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), 2600);
  }, []);

  React.useEffect(() => {
    if (!playing) {
      clearTimeout(idleTimer.current);
      setIdle(false);
    } else {
      wake();
    }
  }, [playing, wake]);

  const play = () => {
    const v = videoRef.current;
    if (!v || busy) return;
    if (v.currentTime < rangeStart - 0.05 || v.currentTime >= rangeEnd - 0.05) {
      v.currentTime = rangeStart;
    }
    setStarted(true);
    v.play().catch(() => {});
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) play();
    else v.pause();
  };

  const seekTo = (sec) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const t = Math.max(0, Math.min(duration, sec));
    v.currentTime = t;
    setCurrent(t);
    setStarted(true);
  };

  const timeFromClientX = (clientX) => {
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * duration;
  };

  const handleTrackDown = (e) => {
    if (!duration) return;
    e.preventDefault();
    trackRef.current.setPointerCapture?.(e.pointerId);
    setDragging(true);
    seekTo(timeFromClientX(e.clientX));
  };

  const handleTrackMove = (e) => {
    const rect = trackRef.current.getBoundingClientRect();
    setHoverX(Math.max(0, Math.min(rect.width, e.clientX - rect.left)));
    if (dragging) seekTo(timeFromClientX(e.clientX));
  };

  const handleTrackUp = (e) => {
    trackRef.current.releasePointerCapture?.(e.pointerId);
    setDragging(false);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.6;
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else rootRef.current?.requestFullscreen?.();
  };

  const handleKeyDown = (e) => {
    if (e.target.tagName === "INPUT") return;
    const key = e.key.toLowerCase();
    if (key === " " || key === "k") {
      e.preventDefault();
      togglePlay();
    } else if (key === "arrowleft" || key === "j") {
      e.preventDefault();
      seekTo(current - 5);
    } else if (key === "arrowright" || key === "l") {
      e.preventDefault();
      seekTo(current + 5);
    } else if (key === "m") {
      toggleMute();
    } else if (key === "f") {
      toggleFullscreen();
    } else {
      return;
    }
    wake();
  };

  const pct = (sec) => (duration > 0 ? `${(sec / duration) * 100}%` : "0%");

  return (
    <div
      ref={rootRef}
      className={`ss-player${idle && playing && !speedOpen ? " ss-player--idle" : ""}`}
      tabIndex={0}
      role="region"
      aria-label="SmartSplit video player"
      onMouseMove={wake}
      onMouseLeave={() => playing && setIdle(true)}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <style>{PLAYER_CSS}</style>

      <video
        ref={setRefs}
        src={src}
        poster={poster || undefined}
        crossOrigin="anonymous"
        preload="metadata"
        playsInline
        controlsList="nodownload noplaybackrate noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        onError={onError}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onVolumeChange={(e) => {
          setMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration || 0;
          setDuration(d);
          onDurationChange?.(d);
        }}
        onProgress={(e) => {
          const b = e.currentTarget.buffered;
          if (b.length) setBuffered(b.end(b.length - 1));
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (!v.paused && hasTrim && v.currentTime >= rangeEnd) {
            v.pause();
            v.currentTime = rangeEnd;
          }
          setCurrent(v.currentTime);
          onTimeUpdate?.(v.currentTime);
        }}
        onEnded={() => setPlaying(false)}
      />

      <div className="ss-player__shade" />

      {label && (
        <div className="ss-player__badge">
          <span className="ss-player__chip">{label}</span>
        </div>
      )}
      <div className="ss-player__brand">
        {Icon.logo()}
        {"SmartSplit"}
      </div>

      {waiting && playing && <div className="ss-player__spinner ss-player__waiting" />}

      {!playing && !busy && (
        <button
          type="button"
          className="ss-player__center"
          onClick={togglePlay}
          aria-label={atEnd ? "Replay" : "Play"}
        >
          {atEnd ? Icon.replay(30) : Icon.play(30)}
        </button>
      )}

      <div className="ss-player__bar" onClick={(e) => e.stopPropagation()}>
        <div
          ref={trackRef}
          className={`ss-player__track${dragging ? " ss-player__track--drag" : ""}`}
          role="slider"
          tabIndex={-1}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          onPointerDown={handleTrackDown}
          onPointerMove={handleTrackMove}
          onPointerUp={handleTrackUp}
          onPointerLeave={() => setHoverX(null)}
        >
          <div className="ss-player__rail">
            <div className="ss-player__buffered" style={{ width: pct(buffered) }} />
            {hasTrim && (
              <div
                className="ss-player__trim"
                style={{ left: pct(rangeStart), width: `calc(${pct(rangeEnd)} - ${pct(rangeStart)})` }}
              />
            )}
            <div className="ss-player__fill" style={{ width: pct(current) }} />
            <div className="ss-player__knob" style={{ left: pct(current) }} />
          </div>
          {hoverX !== null && duration > 0 && trackRef.current && (
            <div className="ss-player__hover-time" style={{ left: `${hoverX}px` }}>
              {formatTime((hoverX / trackRef.current.getBoundingClientRect().width) * duration)}
            </div>
          )}
        </div>

        <div className="ss-player__row">
          <button type="button" className="ss-player__btn" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
            {playing ? Icon.pause() : Icon.play()}
          </button>
          <button type="button" className="ss-player__btn" onClick={() => seekTo(current - 5)} aria-label="Back 5 seconds">
            {Icon.back()}
          </button>
          <button type="button" className="ss-player__btn" onClick={() => seekTo(current + 5)} aria-label="Forward 5 seconds">
            {Icon.forward()}
          </button>
          <div className="ss-player__vol-wrap">
            <button type="button" className="ss-player__btn" onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"}>
              {Icon.volume(muted || volume === 0)}
            </button>
            <input
              className="ss-player__volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : volume}
              aria-label="Volume"
              onChange={(e) => {
                const v = videoRef.current;
                if (!v) return;
                v.volume = Number(e.target.value);
                v.muted = v.volume === 0;
              }}
            />
          </div>
          <span className="ss-player__time">
            {formatTime(current)}
            <span>{` / ${formatTime(duration)}`}</span>
          </span>

          <div className="ss-player__spacer" />

          <div className="ss-player__speed">
            <button
              type="button"
              className="ss-player__speed-btn"
              onClick={() => setSpeedOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={speedOpen}
              aria-label="Playback speed"
            >
              {`${speed}x`}
            </button>
            {speedOpen && (
              <div className="ss-player__speed-menu" role="menu">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="menuitemradio"
                    aria-checked={s === speed}
                    className={`ss-player__speed-item${s === speed ? " ss-player__speed-item--on" : ""}`}
                    onClick={() => {
                      setSpeed(s);
                      setSpeedOpen(false);
                    }}
                  >
                    {s === 1 ? "Normal" : `${s}x`}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            className="ss-player__btn"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          >
            {Icon.fullscreen(fullscreen)}
          </button>
        </div>
      </div>

      {busy && (
        <div className="ss-player__overlay" role="status">
          <div className="ss-player__spinner" />
          {busy}
        </div>
      )}
    </div>
  );
});

export default ClipPlayer;
