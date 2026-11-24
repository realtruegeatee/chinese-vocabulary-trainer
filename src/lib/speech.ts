import { z } from "zod";

export const speechInputSchema = z.object({ text: z.string().trim().min(1).max(1200) });

export function chunkSpeechText(text: string, maxCodePoints = 1200): string[] {
  if (!Number.isInteger(maxCodePoints) || maxCodePoints < 1) throw new Error("Invalid chunk budget");
  const chunks: string[] = [];
  let current = "";
  for (const sentence of text.match(/[^.!?。！？]+[.!?。！？]*\s*|[.!?。！？]+\s*/gu) ?? []) {
    const points = Array.from(sentence);
    if (Array.from(current).length + points.length <= maxCodePoints) { current += sentence; continue; }
    if (current) chunks.push(current);
    current = "";
    for (let offset = 0; offset < points.length; offset += maxCodePoints) {
      const part = points.slice(offset, offset + maxCodePoints).join("");
      if (offset + maxCodePoints < points.length) chunks.push(part);
      else current = part;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function decodePCM(pending: Uint8Array, incoming: Uint8Array) {
  const bytes = new Uint8Array(pending.length + incoming.length);
  bytes.set(pending); bytes.set(incoming, pending.length);
  const usable = bytes.length - bytes.length % 2;
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(usable / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
  return { samples, pending: bytes.slice(usable) };
}

export function speechErrorMessage(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object") {
    if ("message" in value && typeof value.message === "string") return value.message;
    if ("error" in value) return speechErrorMessage(value.error);
  }
  return "Die Aussprache konnte nicht geladen werden.";
}