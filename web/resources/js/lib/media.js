/**
 * SmartSplit - Real Media Devices & WebRTC Helper
 * Provides real Camera, Microphone, Screen Sharing, Audio VU Metering, and MediaRecorder APIs.
 */

export const isMediaSupported = () => {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function";
};

export const isDisplayMediaSupported = () => {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === "function";
};

export const isMediaRecorderSupported = () => {
  return typeof window !== "undefined" && typeof window.MediaRecorder === "function";
};

/**
 * Query current permission state for camera or microphone without triggering a prompt.
 * Returns: 'granted' | 'denied' | 'prompt' | 'unknown'
 */
export async function getMediaPermissionState(name = "camera") {
  if (
    typeof navigator === "undefined" ||
    !navigator.permissions ||
    typeof navigator.permissions.query !== "function"
  ) {
    return "unknown";
  }
  try {
    const status = await navigator.permissions.query({ name });
    return status?.state || "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Request real camera and microphone permissions and enumerate available devices.
 * If options.onlyIfGranted is true, it will not prompt the user if permission is not already granted.
 */
export async function enumerateDevicesWithPermission(options = { video: true, audio: true, onlyIfGranted: false }) {
  if (!isMediaSupported()) {
    return {
      cameras: [{ value: "default", label: "Default Camera" }],
      microphones: [{ value: "default", label: "Default Microphone" }],
      permissionGranted: false,
      error: "Media devices not supported in this environment.",
      errorName: "NotSupportedError",
    };
  }

  let tempStream = null;
  let permissionGranted = false;
  let lastError = null;

  // First inspect existing devices; if labels are already present, permission is already granted.
  let initialDevices = [];
  try {
    initialDevices = await navigator.mediaDevices.enumerateDevices();
  } catch {
    initialDevices = [];
  }

  const alreadyHasLabels = initialDevices.some((d) => d.label && d.label.length > 0);
  if (alreadyHasLabels) {
    permissionGranted = true;
  }

  // Only request a stream if permission is not yet proven and onlyIfGranted is not requested
  if (!alreadyHasLabels && !options?.onlyIfGranted) {
    try {
      // If device labels are hidden, requesting a temporary stream prompts the user and unlocks labels.
      tempStream = await navigator.mediaDevices.getUserMedia(options);
      permissionGranted = true;
    } catch (err) {
      lastError = err;
      const isDenied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";
      if (!isDenied) {
        console.warn("Media permission request failed:", err);
        // If options included audio, try video-only fallback in case microphone hardware was the blocker
        if (options && options.audio && options.video) {
          try {
            tempStream = await navigator.mediaDevices.getUserMedia({ video: options.video, audio: false });
            permissionGranted = true;
            lastError = null;
          } catch (videoErr) {
            lastError = videoErr;
          }
        }
      } else {
        // Expected when user dismisses/denies prompt or permissions are blocked by browser policy
        console.info("Media permission was denied or not prompted yet.");
      }
    }
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((d) => d.kind === "videoinput");
    const audioInputs = devices.filter((d) => d.kind === "audioinput");

    const cameras = videoInputs.map((d, index) => ({
      value: d.deviceId || (index === 0 ? "default" : `cam-${index}`),
      label: d.label || (index === 0 ? "Default Camera" : `Camera ${index + 1}`),
      groupId: d.groupId,
    }));

    const microphones = audioInputs.map((d, index) => ({
      value: d.deviceId || (index === 0 ? "default" : `mic-${index}`),
      label: d.label || (index === 0 ? "Default Microphone" : `Microphone ${index + 1}`),
      groupId: d.groupId,
    }));

    return {
      cameras: cameras.length > 0 ? cameras : [{ value: "default", label: "Default Camera" }],
      microphones: microphones.length > 0 ? microphones : [{ value: "default", label: "Default Microphone" }],
      permissionGranted,
      stream: tempStream,
      error: lastError ? lastError.message : null,
      errorName: lastError ? lastError.name : null,
    };
  } catch (err) {
    console.warn("Could not enumerate media devices:", err);
    if (tempStream) {
      tempStream.getTracks().forEach((t) => t.stop());
    }
    return {
      cameras: [{ value: "default", label: "Default Camera" }],
      microphones: [{ value: "default", label: "Default Microphone" }],
      permissionGranted,
      stream: null,
      error: err.message,
      errorName: err.name,
    };
  }
}

/**
 * Get a real MediaStream for video & audio with chosen device constraints.
 */
export async function getLiveStream({ videoDeviceId, audioDeviceId, video = true, audio = true, facingMode } = {}) {
  if (!isMediaSupported()) {
    throw new Error("WebRTC MediaDevices are not supported by your browser.");
  }

  const constraints = {};

  if (video) {
    const isSyntheticCam = !videoDeviceId || videoDeviceId === "default" || videoDeviceId.startsWith("cam-");
    if (!isSyntheticCam) {
      constraints.video = {
        deviceId: { ideal: videoDeviceId },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      };
    } else if (facingMode) {
      constraints.video = { facingMode: { ideal: facingMode } };
    } else {
      constraints.video = { width: { ideal: 1280 }, height: { ideal: 720 } };
    }
  } else {
    constraints.video = false;
  }

  if (audio) {
    const isSyntheticMic = !audioDeviceId || audioDeviceId === "default" || audioDeviceId.startsWith("mic-");
    if (!isSyntheticMic) {
      constraints.audio = {
        deviceId: { ideal: audioDeviceId },
        echoCancellation: true,
        noiseSuppression: true,
      };
    } else {
      constraints.audio = { echoCancellation: true, noiseSuppression: true };
    }
  } else {
    constraints.audio = false;
  }

  try {
    return await navigator.mediaDevices.getUserMedia(constraints);
  } catch (err) {
    // If specific constraints failed (e.g. OverconstrainedError), fall back to basic unconstrained stream
    if (err.name === "OverconstrainedError" || err.name === "ConstraintNotSatisfiedError") {
      console.warn("Constraint error encountered, attempting unconstrained media stream fallback:", err);
      return await navigator.mediaDevices.getUserMedia({
        video: Boolean(video),
        audio: Boolean(audio),
      });
    }

    const isDenied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";

    // If audio was requested and failed due to hardware/system error, attempt video-only fallback.
    // (Never retry if permission was explicitly denied or blocked by browser)
    if (!isDenied && video && audio) {
      console.warn("Audio+Video stream request failed, attempting video-only fallback:", err);
      try {
        const videoOnlyConstraints = {
          video: constraints.video || true,
          audio: false,
        };
        return await navigator.mediaDevices.getUserMedia(videoOnlyConstraints);
      } catch (fallbackErr) {
        // Fall back to original error
        throw err;
      }
    }

    throw err;
  }
}

/**
 * Get screen sharing MediaStream.
 */
export async function getScreenShareStream() {
  if (!isDisplayMediaSupported()) {
    throw new Error("Screen sharing is not supported in this browser.");
  }
  return await navigator.mediaDevices.getDisplayMedia({
    video: { cursor: "always" },
    audio: false,
  });
}

/**
 * Attach a real MediaStream to a <video> DOM element.
 */
export function attachStreamToVideo(videoEl, stream) {
  if (!videoEl) return;
  if ("srcObject" in videoEl) {
    videoEl.srcObject = stream;
  } else {
    videoEl.src = window.URL.createObjectURL(stream);
  }
  videoEl.play?.().catch((err) => {
    // Autoplay may require user gesture or muted attribute
    console.warn("Video play interrupted:", err);
  });
}

/**
 * Real-time Audio VU Meter using Web Audio API AnalyserNode.
 * Returns a cleanup object with `.stop()`.
 */
export function createAudioLevelMeter(stream, onLevel) {
  if (!stream || !stream.getAudioTracks().length) {
    onLevel(0);
    return { stop: () => {} };
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return { stop: () => {} };
  }

  let audioCtx = null;
  let source = null;
  let analyser = null;
  let animId = null;
  let isRunning = true;

  try {
    audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.5;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!isRunning) return;
      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const avg = sum / (dataArray.length || 1);
      // Scale from 0 to 100 with a slight boost for voice clarity
      const rawLevel = Math.min(100, Math.round((avg / 120) * 100));
      onLevel(rawLevel);

      animId = requestAnimationFrame(tick);
    };

    tick();
  } catch (err) {
    console.warn("Could not initialize AudioContext meter:", err);
  }

  return {
    stop: () => {
      isRunning = false;
      if (animId) cancelAnimationFrame(animId);
      onLevel(0);
      try {
        source?.disconnect();
        analyser?.disconnect();
        if (audioCtx && audioCtx.state !== "closed") {
          audioCtx.close();
        }
      } catch (e) {}
    },
  };
}

/**
 * Real MediaRecorder utility to record camera and microphone takes.
 */
export class LiveMediaRecorder {
  constructor(stream, options = {}) {
    this.stream = stream;
    this.options = options;
    this.mediaRecorder = null;
    this.chunks = [];
    this.startTime = null;
  }

  start() {
    if (!isMediaRecorderSupported()) {
      throw new Error("MediaRecorder is not supported in this browser.");
    }

    this.chunks = [];
    const mimeTypes = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];

    let chosenMime = "";
    for (const type of mimeTypes) {
      if (MediaRecorder.isTypeSupported(type)) {
        chosenMime = type;
        break;
      }
    }

    const options = chosenMime ? { mimeType: chosenMime } : {};
    this.mediaRecorder = new MediaRecorder(this.stream, options);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    this.startTime = Date.now();
    this.mediaRecorder.start(200); // 200ms slices
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        return reject(new Error("MediaRecorder is not running."));
      }

      this.mediaRecorder.onstop = () => {
        const durationSec = Math.max(1, Math.round((Date.now() - (this.startTime || Date.now())) / 1000));
        const mimeType = this.mediaRecorder.mimeType || "video/webm";
        const blob = new Blob(this.chunks, { type: mimeType });
        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        const file = new File([blob], `reaction_recording_${Date.now()}.${ext}`, { type: mimeType });

        resolve({
          blob,
          file,
          durationSec,
          mimeType,
          sizeBytes: blob.size,
        });
      };

      this.mediaRecorder.stop();
    });
  }
}
