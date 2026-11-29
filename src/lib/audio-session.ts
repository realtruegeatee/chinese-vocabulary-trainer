// Browser-only access stays inside functions so importing this module is SSR-safe.
let microphones = 0;

export function setAudioSession(type: "playback" | "play-and-record" | "auto") {
  if (typeof navigator === "undefined") return;
  const session = "audioSession" in navigator ? navigator.audioSession : undefined;
  if (!session || typeof session !== "object") return;
  try { Object.assign(session, { type }); } catch { /* Older browsers may expose a read-only session. */ }
}

export function retainMicrophoneSession() {
  microphones += 1;
  setAudioSession("play-and-record");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    microphones = Math.max(0, microphones - 1);
    if (!microphones) setAudioSession("auto");
  };
}

export function prepareSpeechSession() {
  setAudioSession(microphones ? "play-and-record" : "playback");
}