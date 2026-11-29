import { describe, expect, it } from "vitest";
import { ALL_WORDS, loadAllPracticeCards, parsePracticeSearch, selectSessionCards } from "./practice";

describe("practice session selection", () => {
  const cards = Array.from({ length: 30 }, (_, i) => ({ id: String(i) }));

  it("limits the session to the chosen number of words", () => {
    expect(selectSessionCards(cards, new Map(), 10)).toHaveLength(10);
    expect(selectSessionCards(cards, new Map(), 20)).toHaveLength(20);
    expect(selectSessionCards(cards, new Map(), 50)).toHaveLength(30);
  });

  it("keeps every card when the chosen number covers the whole selection", () => {
    const picked = selectSessionCards(cards, new Map(), 1000);
    expect(new Set(picked.map((c) => c.id))).toEqual(new Set(cards.map((c) => c.id)));
  });

  it("reads deck ids and word count from the practice link", () => {
    expect(parsePracticeSearch({ decks: ["a", "b"], count: 30 })).toEqual({ decks: ["a", "b"], count: 30 });
    expect(parsePracticeSearch({ decks: [], count: -5 })).toEqual({ decks: [], count: undefined });
    expect(parsePracticeSearch({})).toEqual({ decks: [], count: undefined });
    expect(parsePracticeSearch({ decks: ["a"], count: 20, due: true })).toEqual({ decks: ["a"], count: 20, due: true });
  });
  it("accepts a custom larger session of 750 words", () => {
    expect(parsePracticeSearch({ decks: ["a", "b"], count: 750 }).count).toBe(750);
    expect(selectSessionCards(Array.from({ length: 800 }, (_, i) => ({ id: String(i) })), new Map(), 750)).toHaveLength(750);
  });
  it("all words includes more than 1000 vocabulary entries", () => {
    const large = Array.from({ length: 1205 }, (_, i) => ({ id: String(i) }));
    expect(selectSessionCards(large, new Map(), ALL_WORDS)).toHaveLength(1205);
  });
  it("a new round prefers words not yet practiced over already learned ones", () => {
    const first = selectSessionCards(cards, new Map(), 10, () => 0.5);
    const learned = new Map(first.map((c) => [c.id, 10]));
    const second = selectSessionCards(cards, learned, 10, () => 0.5);
    expect(second.some((c) => !first.includes(c))).toBe(true);
  });
  it("loads every page for large multi-lesson selections", async () => {
    const large = Array.from({ length: 1205 }, (_, i) => ({ id: String(i) }));
    const result = await loadAllPracticeCards(async (from, to) => large.slice(from, to + 1));
    expect(result).toEqual(large);
  });
});
