import { describe, expect, it } from "vitest";
import { checkGrammarOrder, validGrammarExercises, grammarLevelSchema } from "./grammar";

describe("Chinese sentence order", () => {
  it("accepts subject before verb before object", () => {
    expect(checkGrammarOrder(["我", "喝", "茶"], [0, 1, 2])).toBe(true);
  });
  it("rejects object before verb for this sentence", () => {
    expect(checkGrammarOrder(["我", "喝", "茶"], [0, 2, 1])).toBe(false);
  });
  it("requires every word exactly once", () => {
    expect(checkGrammarOrder(["我", "喝", "茶"], [0, 1, 1])).toBe(false);
    expect(checkGrammarOrder(["我", "喝", "茶"], [0, 1])).toBe(false);
  });
  it("accepts interchangeable identical words", () => {
    expect(checkGrammarOrder(["妈妈", "的", "妈妈"], [2, 1, 0])).toBe(true);
  });
  const exercise = (tokens: string[]) => ({ topic: "Zeit und Ort", german: "Ich lerne heute zu Hause Chinesisch.", tokens, pinyin: "wǒ jīntiān zài jiā xué Zhōngwén", explanation: "Zeit und Ort stehen vor dem Verb." });
  it("hard rounds reject short basic sentences and accept combined grammar", () => {
    expect(validGrammarExercises([exercise(["我", "喝", "茶"])], "hard")).toHaveLength(0);
    expect(validGrammarExercises([exercise(["我", "今天", "在", "家", "学", "中文"])], "hard")).toHaveLength(1);
  });
  it("advanced rounds accept eight-token complex sentences", () => {
    const tokens = ["虽然", "我", "今天", "很", "忙", "但是", "我", "学习"];
    expect(validGrammarExercises([exercise(tokens)], "advanced")).toHaveLength(1);
    expect(checkGrammarOrder(tokens, [0, 1, 2, 3, 4, 5, 6, 7])).toBe(true);
    expect(checkGrammarOrder(tokens, [5, 1, 2, 3, 4, 0, 6, 7])).toBe(false);
  });
  it("validates all available difficulty levels", () => {
    expect(grammarLevelSchema.safeParse("hard").success).toBe(true);
    expect(grammarLevelSchema.safeParse("advanced").success).toBe(true);
    expect(grammarLevelSchema.safeParse("unknown").success).toBe(false);
  });
});
describe("grammar round size", () => {
  it("keeps up to the chosen number of sentences", () => {
    const ex = { topic: "t", german: "g", tokens: ["我", "喝", "茶"], pinyin: "p", explanation: "e" };
    expect(validGrammarExercises(Array(15).fill(ex), "basic", 10)).toHaveLength(10);
  });
});

describe("strict grammar vocabulary", () => {
  const exercise = (tokens: string[]) => ({ topic: "Satzbau", german: "Ich trinke Tee.", tokens, pinyin: "wǒ hē chá", explanation: "Subjekt vor Verb und Objekt." });
  const vocabulary = new Set(["我", "喝", "茶", "今天", "很", "忙", "但是", "学习"]);
  it("accepts sentences made only of existing cards", () => {
    expect(validGrammarExercises([exercise(["我", "喝", "茶"])], "basic", 5, vocabulary)).toHaveLength(1);
  });
  it("rejects even one unknown character", () => {
    expect(validGrammarExercises([exercise(["你", "喝", "茶"])], "basic", 5, vocabulary)).toHaveLength(0);
  });
  it("does not add function words absent from the cards", () => {
    expect(validGrammarExercises([exercise(["我", "喝", "茶", "吗"])], "basic", 5, vocabulary)).toHaveLength(0);
  });
  it("rejects new vocabulary even when its characters are known", () => {
    expect(validGrammarExercises([exercise(["我", "天今", "喝", "茶"])], "basic", 5, vocabulary)).toHaveLength(0);
  });
  it("allows grouped tokens made of complete existing words", () => {
    expect(validGrammarExercises([exercise(["我今天", "喝", "茶"])], "basic", 5, vocabulary)).toHaveLength(1);
  });
  it.each(["basic", "hard", "advanced"] as const)("enforces restrictions at %s difficulty", (level) => {
    const allowed = ["我", "今天", "很", "忙", "但是", "我", "喝", "茶"];
    expect(validGrammarExercises([exercise(allowed)], level, 5, vocabulary)).toHaveLength(1);
    expect(validGrammarExercises([exercise(["虽然", ...allowed.slice(1)])], level, 5, vocabulary)).toHaveLength(0);
  });
  it("rejects all sentences when no vocabulary is available", () => {
    expect(validGrammarExercises([exercise(["我", "喝", "茶"])], "basic", 5, new Set())).toHaveLength(0);
  });
});
