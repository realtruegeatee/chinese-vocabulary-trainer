import { describe, expect, it } from "vitest";
import { isDue, scheduleReview, sessionPriority } from "./srs";

const now = new Date("2026-11-29T12:00:00Z");
const days = (iso: string) => (new Date(iso).getTime() - now.getTime()) / 86_400_000;

describe("spaced repetition", () => {
  it("a newly known card comes back tomorrow", () => {
    const s = scheduleReview(undefined, true, now);
    expect(s.streak).toBe(1);
    expect(days(s.due_at!)).toBe(1);
  });
  it("a card known twice in a row comes back in 3 days", () => {
    const s = scheduleReview({ streak: 1, interval_days: 1, ease: 2.5, due_at: null }, true, now);
    expect(days(s.due_at!)).toBe(3);
  });
  it("later correct answers grow the interval by the ease factor (3 days → 1 week+)", () => {
    const s = scheduleReview({ streak: 2, interval_days: 3, ease: 2.5, due_at: null }, true, now);
    expect(s.interval_days).toBe(8);
  });
  it("a wrong answer resets the card and brings it back within minutes", () => {
    const s = scheduleReview({ streak: 4, interval_days: 20, ease: 2.5, due_at: null }, false, now);
    expect(s.streak).toBe(0);
    expect(s.interval_days).toBe(0);
    expect(s.ease).toBe(2.3);
    expect(days(s.due_at!) * 24 * 60).toBeCloseTo(10);
  });
  it("ease never drops below 1.3", () => {
    expect(scheduleReview({ streak: 0, interval_days: 0, ease: 1.35, due_at: null }, false, now).ease).toBe(1.3);
  });
  it("due cards are practised before new cards, new before not-yet-due", () => {
    const due = sessionPriority({ due_at: "2026-11-28T12:00:00Z" }, now);
    const fresh = sessionPriority(undefined, now);
    const later = sessionPriority({ due_at: "2026-12-05T12:00:00Z" }, now);
    expect(due).toBeLessThan(fresh);
    expect(fresh).toBeLessThan(later);
    expect(isDue({ due_at: "2026-11-28T12:00:00Z" }, now)).toBe(true);
    expect(isDue({ due_at: "2026-12-05T12:00:00Z" }, now)).toBe(false);
    expect(isDue(undefined, now)).toBe(false);
  });
});
