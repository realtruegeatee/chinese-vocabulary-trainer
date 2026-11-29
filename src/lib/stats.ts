import { MASTERED_DAYS } from "./srs";

/** The learner's local calendar day as YYYY-MM-DD. */
export function localDay(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDay(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return localDay(new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + delta));
}

/** Consecutive study days ending today; a streak stays alive until today ends. */
export function computeStreak(studiedDays: Iterable<string>, today: string): number {
  const set = new Set(studiedDays);
  let day = set.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (set.has(day)) {
    streak += 1;
    day = shiftDay(day, -1);
  }
  return streak;
}

export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftDay(today, i - count + 1));
}

/** Word counts: new (never practised), learning, mastered (interval ≥ 21 days in any mode). */
export function masteryCounts(totalCards: number, progress: { card_id: string; interval_days: number }[]) {
  const best = new Map<string, number>();
  for (const p of progress) best.set(p.card_id, Math.max(best.get(p.card_id) ?? 0, p.interval_days));
  let mastered = 0;
  for (const interval of best.values()) if (interval >= MASTERED_DAYS) mastered += 1;
  const learning = best.size - mastered;
  return { fresh: Math.max(0, totalCards - best.size), learning, mastered };
}
