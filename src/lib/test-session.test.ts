import { beforeEach, describe, expect, it } from "vitest";
import { clearTestSessions, grammarSessionSchema, practiceSetupSchema, readTestSession, testSessionKey, vocabularySessionSchema, writeTestSession } from "./test-session";

beforeEach(() => localStorage.clear());
describe("saved tests", () => {
  it("restores the exact grammar question, partial answer, checked state and score", () => {
    const state = { exercises: [{ topic: "SVO", german: "Ich trinke Tee.", tokens: ["我", "喝", "茶"], pinyin: "wǒ hē chá", explanation: "SVO" }], index: 0, pool: [2, 0, 1], answer: [0, 1], checked: false, score: 2, level: "hard", count: 10 };
    const key = testSessionKey("a", "grammar", ["lesson"]);
    writeTestSession(key, state);
    expect(readTestSession(key, grammarSessionSchema)).toEqual(state);
  });
  it("restores vocabulary order, answer, drawing and grading without regrading", () => {
    const card = { id: "one", hanzi: "我", pinyin: "wǒ", german: "ich" };
    const state = { initial: [card], queue: [card], done: 0, score: { right: 0, total: 1 }, answer: "ich", typing: false, strokes: [[{ x: 0.2, y: 0.4 }]], result: { verdict: "correct" } };
    const key = testSessionKey("a", "vocab", ["lesson"], "hanzi-de:10");
    writeTestSession(key, state);
    expect(readTestSession(key, vocabularySessionSchema)).toEqual(state);
  });
  it("restores multiple selected lessons and grammar mode", () => {
    const state = { selected: ["one", "two"], mode: "de-hanzi", count: 50, kind: "grammar" };
    const key = testSessionKey("a", "setup");
    writeTestSession(key, state);
    expect(readTestSession(key, practiceSetupSchema)).toEqual(state);
  });
  it("isolates accounts, lesson sets and modes but ignores lesson selection order", () => {
    const key = testSessionKey("a", "setup", ["one", "two"]);
    writeTestSession(key, { selected: ["one"], mode: "de-hanzi", count: 10, kind: "vocab" });
    expect(testSessionKey("a", "setup", ["two", "one"])).toBe(key);
    expect(readTestSession(testSessionKey("b", "setup", ["one", "two"]), practiceSetupSchema)).toBeUndefined();
    expect(testSessionKey("a", "vocab", ["one"], "hanzi-de:10")).not.toBe(testSessionKey("a", "vocab", ["one"], "pinyin-de:10"));
  });
  it("clears saved tests at logout without clearing unrelated storage", () => {
    writeTestSession(testSessionKey("a", "setup"), {});
    localStorage.setItem("unrelated", "keep");
    clearTestSessions();
    expect(localStorage.getItem(testSessionKey("a", "setup"))).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });
  it("ignores invalid saved data", () => {
    writeTestSession("bad", { answer: 123 });
    expect(readTestSession("bad", grammarSessionSchema)).toBeUndefined();
  });
});