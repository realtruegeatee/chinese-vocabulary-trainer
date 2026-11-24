import { createParser } from "eventsource-parser";
import { supabase } from "@/integrations/supabase/client";
import { chunkSpeechText, decodePCM, speechErrorMessage } from "./speech";

let playing = false;
const cache = new Map<string, Float32Array[]>();
export function clearSpeechCache() { cache.clear(); }

/** A user gesture opens audio before authentication/network waits. Replay never synthesizes again in this session. */
export async function playMandarin(text: string): Promise<void> {
  if (playing) throw new Error("Bitte warte, bis die aktuelle Aussprache beendet ist.");
  playing = true;
  const context = new AudioContext({ sampleRate: 24000 });
  const sources = new Set<AudioBufferSourceNode>();
  let playhead = 0;
  let playback: Promise<void> = Promise.resolve();
  const schedule = (samples: Float32Array) => {
    const buffer = context.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(new Float32Array(samples), 0);
    const source = context.createBufferSource();
    source.buffer = buffer; source.connect(context.destination); sources.add(source);
    playback = new Promise((resolve) => { source.onended = () => { sources.delete(source); resolve(); }; });
    playhead = Math.max(playhead, context.currentTime + 0.05);
    source.start(playhead); playhead += buffer.duration;
  };
  try {
    if (context.state === "suspended") await context.resume();
    if (context.state !== "running") throw new Error("Audio konnte nicht gestartet werden.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error("Bitte anmelden, um die Aussprache zu hören.");
    for (const chunk of chunkSpeechText(text)) {
      const cacheKey = `${data.session.user.id}:${chunk}`;
      const existing = cache.get(cacheKey);
      if (existing) { existing.forEach(schedule); await playback; continue; }
      const response = await fetch("/api/speech", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ text: chunk }),
      });
      if (!response.ok) throw new Error(speechErrorMessage(await response.json().catch(() => null)));
      if (!response.body) throw new Error("Die Aussprache enthält kein Audio.");
      let pending = new Uint8Array(0), completed = false;
      const samples: Float32Array[] = [];
      const parser = createParser({ onEvent(event) {
        if (event.data === "[DONE]") return;
        const payload: unknown = JSON.parse(event.data);
        if (!payload || typeof payload !== "object") throw new Error("Ungültige Audiodaten.");
        if (("type" in payload && payload.type === "error") || "error" in payload) throw new Error(speechErrorMessage(payload));
        if (!("type" in payload)) return;
        if (payload.type === "speech.audio.done") { completed = true; return; }
        if (payload.type !== "speech.audio.delta") return;
        if (completed || !("audio" in payload) || typeof payload.audio !== "string") throw new Error("Ungültige Audiodaten.");
        const decoded = decodePCM(pending, Uint8Array.from(atob(payload.audio), (c) => c.charCodeAt(0)));
        pending = new Uint8Array(decoded.pending);
        if (decoded.samples.length) { samples.push(decoded.samples); schedule(decoded.samples); }
      } });
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      try {
        while (true) { const next = await reader.read(); if (next.done) break; parser.feed(next.value); }
        parser.reset({ consume: true });
      } finally { reader.releaseLock(); }
      if (!completed || !samples.length || pending.length) throw new Error("Die Aussprache wurde nicht vollständig übertragen.");
      cache.set(cacheKey, samples);
      if (cache.size > 50) { const first = cache.keys().next().value; if (first) cache.delete(first); }
      await playback;
    }
  } finally {
    for (const source of sources) source.stop();
    await context.close(); playing = false;
  }
}