import { encodeWav, peakLevel, resample, toBase64 } from "./wav";
import { retainMicrophoneSession, setAudioSession } from "./audio-session";

export const TARGET_RATE = 16_000;
export const MAX_SECONDS = 6;

export type Recording = { stop: () => Promise<{ base64: string; peak: number; seconds: number }>; cancel: () => void };

export type RecorderSession = { start: () => Promise<Recording>; release: () => void };

export function microphoneErrorMessage(error: unknown) {
  const name = error && typeof error === "object" && "name" in error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Mikrofon-Zugriff wurde vom Browser blockiert. Prüfe die Mikrofon-Erlaubnis für diese Seite; falls sie erlaubt ist, öffne die Seite neu.";
  if (name === "NotReadableError" || name === "AbortError") return "Das Mikrofon konnte nicht gestartet werden. Beende andere Aufnahmen oder Anrufe und versuche es erneut.";
  if (name === "NotFoundError") return "Kein Mikrofon gefunden. Bitte verbinde ein Mikrofon und versuche es erneut.";
  return "Die Mikrofon-Aufnahme konnte nicht gestartet werden. Bitte versuche es erneut.";
}

/** Own one muted-between-attempts capture stream per exercise, not per word. */
export function createRecorderSession(): RecorderSession {
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let releaseAudioSession: (() => void) | undefined;
  let active: Recording | undefined;
  let starting = false;
  let generation = 0;

  const release = () => {
    generation += 1;
    active?.cancel();
    active = undefined;
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    const closing = context;
    context = undefined;
    if (closing && closing.state !== "closed") void closing.close().catch(() => undefined);
    releaseAudioSession?.();
    releaseAudioSession = undefined;
  };

  return { release, async start() {
    if (starting || active) throw new Error("Eine Mikrofon-Aufnahme läuft bereits.");
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Dein Browser unterstützt keine Mikrofon-Aufnahme.");
    if (stream && !stream.getAudioTracks().some((track) => track.readyState === "live")) release();
    starting = true;
    const attempt = generation;
    try {
      // Select capture mode and unlock output within the original click gesture.
      setAudioSession("play-and-record");
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) throw new Error("Dieser Browser unterstützt keine Mikrofon-Aufnahme.");
      if (!context || context.state === "closed") context = new Ctx();
      const ctx = context;
      const resumed = ctx.resume();
      // Observe a possible rejection even while the permission prompt is pending.
      void resumed.catch(() => undefined);
      if (!stream) {
        let acquired: MediaStream;
        try {
          acquired = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
        } catch (error) { throw new Error(microphoneErrorMessage(error)); }
        if (attempt !== generation) {
          acquired.getTracks().forEach((track) => track.stop());
          throw new Error("Aufnahme wurde beendet.");
        }
        stream = acquired;
        releaseAudioSession = retainMicrophoneSession();
      }
      await resumed;
      if (attempt !== generation) throw new Error("Aufnahme wurde beendet.");
      if (ctx.state !== "running") throw new Error("Die Audio-Aufnahme wurde unterbrochen. Bitte erneut auf das Mikrofon tippen.");
      const capture = stream;
      capture.getAudioTracks().forEach((track) => { track.enabled = true; });
      const source = ctx.createMediaStreamSource(capture);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];
      let total = 0;
      let stopped = false;
      const limit = ctx.sampleRate * MAX_SECONDS;
      processor.onaudioprocess = (event) => {
        // Never feed the microphone back to the speaker.
        event.outputBuffer.getChannelData(0).fill(0);
        if (stopped || total >= limit) return;
        const data = new Float32Array(event.inputBuffer.getChannelData(0));
        chunks.push(data);
        total += data.length;
        if (total >= limit) capture.getAudioTracks().forEach((track) => { track.enabled = false; });
      };
      source.connect(processor);
      processor.connect(ctx.destination);
      const cleanup = () => {
        if (stopped) return;
        stopped = true;
        processor.onaudioprocess = null;
        processor.disconnect();
        source.disconnect();
        capture.getAudioTracks().forEach((track) => { track.enabled = false; });
        active = undefined;
      };
      const recording: Recording = {
        cancel: cleanup,
        stop: async () => {
          cleanup();
          const merged = new Float32Array(Math.min(total, limit));
          let offset = 0;
          for (const chunk of chunks) {
            const part = chunk.subarray(0, Math.max(0, merged.length - offset));
            merged.set(part, offset);
            offset += part.length;
          }
          const samples = resample(merged, ctx.sampleRate, TARGET_RATE);
          return { base64: toBase64(encodeWav(samples, TARGET_RATE)), peak: peakLevel(samples), seconds: samples.length / TARGET_RATE };
        },
      };
      active = recording;
      return recording;
    } catch (error) {
      if (attempt === generation) release();
      throw error;
    } finally { starting = false; }
  } };
}
