/** Spaced repetition scheduling (simplified SM-2) for one card in one mode. */
export type SrsState = { streak: number; interval_days: number; ease: number; due_at: string | null };

export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const RETRY_MINUTES = 10;
export const MASTERED_DAYS = 21;
const DAY_MS = 86_400_000;

export function scheduleReview(prev: Partial<SrsState> | undefined, correct: boolean, now: Date): SrsState {
  const streak = prev?.streak ?? 0;
  const ease = prev?.ease ?? DEFAULT_EASE;
  const interval = prev?.interval_days ?? 0;
  if (!correct) {
    return {
      streak: 0,
      interval_days: 0,
      ease: Math.max(MIN_EASE, Math.round((ease - 0.2) * 100) / 100),
      due_at: new Date(now.getTime() + RETRY_MINUTES * 60_000).toISOString(),
    };
  }
  const nextStreak = streak + 1;
  const nextInterval =
    nextStreak === 1 ? 1 : nextStreak === 2 ? 3 : Math.max(interval + 1, Math.round(interval * ease));
  return {
    streak: nextStreak,
    interval_days: nextInterval,
    ease,
    due_at: new Date(now.getTime() + nextInterval * DAY_MS).toISOString(),
  };
}

/** A card with progress is due when its due time has passed (older rows without a due time count as due). */
export function isDue(p: { due_at: string | null } | undefined, now: Date): boolean {
  if (!p) return false;
  return p.due_at === null || new Date(p.due_at).getTime() <= now.getTime();
}

/**
 * Lower values are practised first: due cards (most overdue first), then new
 * cards, then cards that are not due yet (soonest first).
 */
export function sessionPriority(p: { due_at: string | null } | undefined, now: Date): number {
  if (!p) return 0;
  const offsetDays = p.due_at === null ? 30 : (now.getTime() - new Date(p.due_at).getTime()) / DAY_MS;
  if (isDue(p, now)) return -10 - Math.min(30, Math.max(0, offsetDays));
  return 10 + Math.min(365, -offsetDays);
}
