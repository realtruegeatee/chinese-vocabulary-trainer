export type SplitMode = "lessons" | "single" | "size";
export type DeckSplit = { mode: SplitMode; size: number };
export type DeckPlan<T> = { name: string; lesson: string; items: T[] };

type WithLesson = { lesson: string };

export const FALLBACK_LESSON = "Sonstige";

export function lessonNames(rows: WithLesson[]): string[] {
  return [...new Set(rows.map((row) => row.lesson.trim()))];
}

/** Decides which decks an upload becomes; the stored cards never keep the lesson. */
export function planDecks<T extends WithLesson>(rows: T[], name: string, split: DeckSplit): DeckPlan<T>[] {
  const base = name.trim();
  if (!rows.length) return [];
  if (split.mode === "single") return [{ name: base, lesson: "", items: rows }];
  if (split.mode === "size") {
    const size = Math.max(1, Math.floor(split.size) || 1);
    const plans: DeckPlan<T>[] = [];
    for (let start = 0; start < rows.length; start += size) {
      plans.push({ name: "", lesson: "", items: rows.slice(start, start + size) });
    }
    return plans.map((plan, index) => ({
      ...plan,
      name: plans.length > 1 ? `${base} · Teil ${index + 1}` : base,
    }));
  }
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = row.lesson.trim();
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups].map(([lesson, items]) => ({
    name: groups.size > 1 || lesson ? `${base} · ${lesson || FALLBACK_LESSON}` : base,
    lesson,
    items,
  }));
}

/** Renaming a lesson to an existing name merges the two. */
export function renameLesson<T extends WithLesson>(rows: T[], from: string, to: string): T[] {
  const target = to.trim();
  return rows.map((row) => (row.lesson.trim() === from.trim() ? { ...row, lesson: target } : row));
}

export function newLessonName(rows: WithLesson[]): string {
  const taken = new Set(lessonNames(rows));
  if (!taken.has("Neue Lektion")) return "Neue Lektion";
  let number = 2;
  while (taken.has(`Neue Lektion ${number}`)) number += 1;
  return `Neue Lektion ${number}`;
}

/** Starts a new lesson at `index`: that word and the later words of its lesson move into it. */
export function splitLessonAt<T extends WithLesson>(rows: T[], index: number): T[] {
  const start = rows[index];
  if (!start) return rows;
  const lesson = start.lesson.trim();
  const name = newLessonName(rows);
  return rows.map((row, i) => (i >= index && row.lesson.trim() === lesson ? { ...row, lesson: name } : row));
}

/** Moves one word to the end of another lesson, so the order of the lessons stays as it is. */
export function moveToLesson<T extends WithLesson>(rows: T[], index: number, lesson: string): T[] {
  const row = rows[index];
  const target = lesson.trim();
  if (!row || row.lesson.trim() === target) return rows;
  const rest = rows.filter((_, i) => i !== index);
  const last = rest.findLastIndex((other) => other.lesson.trim() === target);
  const at = last === -1 ? rest.length : last + 1;
  return [...rest.slice(0, at), { ...row, lesson: target }, ...rest.slice(at)];
}
