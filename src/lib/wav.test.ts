import { describe, expect, it } from "vitest";
import { encodeWav, peakLevel, resample } from "./wav";

describe("pronunciation recording audio", () => {
  it("resamples 48 kHz microphone audio to 16 kHz", () => {
    expect(resample(new Float32Array(48_000), 48_000, 16_000)).toHaveLength(16_000);
  });
  it("encodes a valid 16-bit mono WAV header", () => {
    const wav = encodeWav(new Float32Array(16_000), 16_000);
    const view = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.subarray(0, 4))).toBe("RIFF");
    expect(view.getUint32(24, true)).toBe(16_000);
    expect(view.getUint16(22, true)).toBe(1);
    expect(wav.length).toBe(44 + 32_000);
  });
  it("detects silent recordings", () => {
    expect(peakLevel(new Float32Array([0, 0.001, -0.002]))).toBeLessThan(0.01);
  });
});
