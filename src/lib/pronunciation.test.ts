import { describe, expect, it } from "vitest";
import { gradePronunciation } from "./pronunciation";

const hao = { hanzi: "好", pinyin: "hǎo" };

describe("gradePronunciation", () => {
  it("rejects recordings without speech", () => {
    const r = gradePronunciation({ speech: false, hanzi: "", pinyin: "" }, hao);
    expect(r.verdict).toBe("wrong");
    expect(r.heard).toBe("");
  });

  it("accepts the right syllable with the right tone", () => {
    expect(gradePronunciation({ speech: true, hanzi: "好", pinyin: "hǎo" }, hao).verdict).toBe("correct");
  });

  it("marks the right syllable with a wrong tone as almost", () => {
    expect(gradePronunciation({ speech: true, hanzi: "号", pinyin: "hào" }, hao).verdict).toBe("almost");
  });

  it("marks a different word as wrong", () => {
    expect(gradePronunciation({ speech: true, hanzi: "妈妈", pinyin: "māma" }, hao).verdict).toBe("wrong");
  });
});
