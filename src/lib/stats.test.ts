import { describe, expect, it } from "vitest";
import { computeStreak, lastDays, masteryCounts } from "./stats";

describe("daily streak", () => {
  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-11-27", "2026-11-28", "2026-11-29"], "2026-11-29")).toBe(3);
  });
  it("stays alive when today has not been studied yet", () => {
    expect(computeStreak(["2026-11-27", "2026-11-28"], "2026-11-29")).toBe(2);
  });
  it("breaks after a missed day", () => {
    expect(computeStreak(["2026-11-25", "2026-11-26", "2026-11-29"], "2026-11-29")).toBe(1);
    expect(computeStreak(["2026-11-26", "2026-11-27"], "2026-11-29")).toBe(0);
  });
  it("crosses month boundaries", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
  it("lists the last days oldest first", () => {
    expect(lastDays("2026-12-01", 3)).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
  });
});

describe("mastery counts", () => {
  it("splits words into new, learning and mastered (21+ days in any mode)", () => {
    const counts = masteryCounts(10, [
      { card_id: "a", interval_days: 1 },
      { card_id: "a", interval_days: 25 },
      { card_id: "b", interval_days: 3 },
      { card_id: "c", interval_days: 0 },
    ]);
    expect(counts).toEqual({ fresh: 7, learning: 2, mastered: 1 });
  });
});
