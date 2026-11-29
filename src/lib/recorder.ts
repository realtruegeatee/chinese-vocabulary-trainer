import { encodeWav, peakLevel, resample, toBase64 } from "./wav";

export const TARGET_RATE = 16_000;
export const MAX_SECONDS = 6;

export type Recording = { stop: () => Promise<{ base64: string; peak: number; seconds: number }>; cancel: () => void };

/** Record microphone audio as 16 kHz mono WAV (works in every browser, unlike MediaRecorder formats). */
export async function startRecording(): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Dein Browser unterstützt keine Mikrofon-Aufnahme.");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  } catch {
    throw new Error("Kein Zugriff auf das Mikrofon. Bitte erlaube die Mikrofon-Nutzung in deinem Browser.");
  }
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const context = new Ctx();
  await context.resume().catch(() => undefined);
  const source = context.createMediaStreamSource(stream);
  const processor = context.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  let total = 0;
  const limit = context.sampleRate * MAX_SECONDS;
  processor.onaudioprocess = (event) => {
    if (total >= limit) return;
    const data = new Float32Array(event.inputBuffer.getChannelData(0));
    chunks.push(data);
    total += data.length;
  };
  source.connect(processor);
  processor.connect(context.destination);

  const cleanup = () => {
    processor.disconnect();
    source.disconnect();
    for (const track of stream.getTracks()) track.stop();
    void context.close().catch(() => undefined);
  };

  return {
    cancel: cleanup,
    stop: async () => {
      const rate = context.sampleRate;
      cleanup();
      const merged = new Float32Array(Math.min(total, limit));
      let offset = 0;
      for (const chunk of chunks) {
        const part = chunk.subarray(0, Math.max(0, merged.length - offset));
        merged.set(part, offset);
        offset += part.length;
      }
      const samples = resample(merged, rate, TARGET_RATE);
      return { base64: toBase64(encodeWav(samples, TARGET_RATE)), peak: peakLevel(samples), seconds: samples.length / TARGET_RATE };
    },
  };
}
