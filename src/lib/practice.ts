export const SESSION_OPTIONS = [10, 20, 30, 50, 100, 200, 500] as const;
export const ALL_WORDS = Number.MAX_SAFE_INTEGER;
export const DEFAULT_SESSION = 10;

export type PracticeSearch = { decks: string[]; count: number | undefined; due?: true };

export function parsePracticeSearch(search: Record<string, unknown>): PracticeSearch {
  const rawDecks: unknown = search["decks"];
  const decks = Array.isArray(rawDecks)
    ? rawDecks.filter((id): id is string => typeof id === "string")
    : [];
  const rawCount: unknown = search["count"];
  const count =
    typeof rawCount === "number" && Number.isFinite(rawCount) && rawCount > 0
      ? Math.min(Math.floor(rawCount), ALL_WORDS)
      : undefined;
  return search["due"] === true ? { decks, count, due: true } : { decks, count };
}

export function selectSessionCards<T extends { id: string }>(
  cards: T[],
  score: Map<string, number>,
  count: number,
  random: () => number = Math.random,
): T[] {
  const sorted = [...cards].sort(
    (a, b) => (score.get(a.id) ?? -1) + random() * 2 - ((score.get(b.id) ?? -1) + random() * 2),
  );
  return sorted.slice(0, count);
}

export async function loadAllPracticeCards<T>(fetchPage: (from: number, to: number) => Promise<T[]>): Promise<T[]> {
  const cards: T[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const page = await fetchPage(from, from + pageSize - 1);
    cards.push(...page);
    if (page.length < pageSize) return cards;
  }
}
