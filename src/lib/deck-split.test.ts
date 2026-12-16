import { describe, expect, it } from "vitest";
import { moveToLesson, planDecks, renameLesson, splitLessonAt } from "./deck-split";

const row = (hanzi: string, lesson: string) => ({ hanzi, lesson });
const rows = [row("一", "Lektion 1"), row("二", "Lektion 1"), row("三", "Lektion 2"), row("四", "Lektion 2"), row("五", "Lektion 2")];
const summary = (plans: ReturnType<typeof planDecks<(typeof rows)[number]>>) =>
  plans.map((plan) => [plan.name, plan.items.map((item) => item.hanzi).join("")]);

describe("planDecks", () => {
  it("creates one deck per lesson", () => {
    expect(summary(planDecks(rows, "Buch", { mode: "lessons", size: 20 }))).toEqual([
      ["Buch · Lektion 1", "一二"],
      ["Buch · Lektion 2", "三四五"],
    ]);
  });

  it("keeps everything in one deck when lessons are ignored", () => {
    expect(summary(planDecks(rows, " Buch ", { mode: "single", size: 20 }))).toEqual([["Buch", "一二三四五"]]);
  });

  it("splits into decks of a fixed size regardless of lessons", () => {
    expect(summary(planDecks(rows, "Buch", { mode: "size", size: 2 }))).toEqual([
      ["Buch · Teil 1", "一二"],
      ["Buch · Teil 2", "三四"],
      ["Buch · Teil 3", "五"],
    ]);
    expect(summary(planDecks(rows, "Buch", { mode: "size", size: 50 }))).toEqual([["Buch", "一二三四五"]]);
  });

  it("uses the plain name when no lesson was found", () => {
    expect(summary(planDecks([row("一", ""), row("二", " ")], "Buch", { mode: "lessons", size: 20 }))).toEqual([["Buch", "一二"]]);
  });
});

describe("lesson editing", () => {
  it("merges lessons when one is renamed to another's name", () => {
    const merged = renameLesson(rows, "Lektion 2", "Lektion 1 ");
    expect(summary(planDecks(merged, "Buch", { mode: "lessons", size: 20 }))).toEqual([["Buch · Lektion 1", "一二三四五"]]);
  });

  it("starts a new lesson from the chosen word onwards", () => {
    const split = splitLessonAt(rows, 3);
    expect(summary(planDecks(split, "Buch", { mode: "lessons", size: 20 }))).toEqual([
      ["Buch · Lektion 1", "一二"],
      ["Buch · Lektion 2", "三"],
      ["Buch · Neue Lektion", "四五"],
    ]);
  });

  it("moves a word to the end of another lesson without reordering the lessons", () => {
    const moved = moveToLesson(rows, 3, "Lektion 1");
    expect(summary(planDecks(moved, "Buch", { mode: "lessons", size: 20 }))).toEqual([
      ["Buch · Lektion 1", "一二四"],
      ["Buch · Lektion 2", "三五"],
    ]);
    const later = moveToLesson(rows, 0, "Lektion 2");
    expect(summary(planDecks(later, "Buch", { mode: "lessons", size: 20 }))).toEqual([
      ["Buch · Lektion 1", "二"],
      ["Buch · Lektion 2", "三四五一"],
    ]);
  });
});
