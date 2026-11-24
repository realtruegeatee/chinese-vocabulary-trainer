import { describe, expect, it } from "vitest";
import { chunkSpeechText, decodePCM, speechErrorMessage, speechInputSchema } from "./speech";

describe("Mandarin speech", () => {
  it("keeps all Chinese text in ordered bounded chunks", () => {
    const text = "你好。".repeat(500);
    const chunks = chunkSpeechText(text);
    expect(chunks.join("")).toBe(text);
    expect(chunks.length).toBe(2);
    expect(chunks.every((chunk) => Array.from(chunk).length <= 1200)).toBe(true);
  });
  it("does not cut surrogate pairs in long unbroken text", () => {
    expect(chunkSpeechText("𠮷𠮷𠮷", 2)).toEqual(["𠮷𠮷", "𠮷"]);
  });
  it("carries an incomplete PCM sample across events", () => {
    const first = decodePCM(new Uint8Array(), new Uint8Array([0, 128, 255]));
    expect([...first.samples]).toEqual([-1]);
    const next = decodePCM(first.pending, new Uint8Array([127]));
    expect([...next.samples]).toEqual([32767 / 32768]);
    expect(next.pending.length).toBe(0);
  });
  it("preserves the service's safe denial message", () => {
    expect(speechErrorMessage({ error: { message: "Speech access denied" } })).toBe("Speech access denied");
  });
  it("rejects empty and oversized synthesis requests", () => {
    expect(speechInputSchema.safeParse({ text: " " }).success).toBe(false);
    expect(speechInputSchema.safeParse({ text: "你".repeat(1201) }).success).toBe(false);
    expect(speechInputSchema.safeParse({ text: "你好" }).success).toBe(true);
  });
});