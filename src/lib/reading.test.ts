import { describe, expect, it } from "vitest";
import { validReadingText } from "./reading";

const vocab = new Set(["我", "是", "学生", "你", "好"]);
const q = { question: "Wer?", options: ["A", "B"], answer: 0 };
describe("validReadingText", () => {
  it("keeps sentences made only of existing cards", () => {
    const r = validReadingText({ title: "T", sentences: [{ tokens: ["我", "是", "学生"], pinyin: "x", german: "x" }, { tokens: ["你", "好"], pinyin: "x", german: "x" }], questions: [q] }, vocab);
    expect(r?.sentences).toHaveLength(2);
  });
  it("drops sentences with words not on the cards", () => {
    const r = validReadingText({ title: "T", sentences: [{ tokens: ["我", "是", "老师"], pinyin: "x", german: "x" }, { tokens: ["你", "好"], pinyin: "x", german: "x" }, { tokens: ["我", "吗"], pinyin: "x", german: "x" }], questions: [q] }, vocab);
    expect(r).toBeNull();
  });
  it("drops questions with an invalid answer index", () => {
    const r = validReadingText({ title: "T", sentences: [{ tokens: ["我", "是"], pinyin: "x", german: "x" }, { tokens: ["你", "好"], pinyin: "x", german: "x" }], questions: [{ ...q, answer: 5 }] }, vocab);
    expect(r?.questions).toHaveLength(0);
  });
});
