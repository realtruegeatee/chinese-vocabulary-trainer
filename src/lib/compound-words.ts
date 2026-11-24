export type LessonDeck = { id: string; name: string };
export type Word = { hanzi: string; pinyin: string; german: string };

function lessonIdentity(name: string) {
  const match = /^(.*?)\s*·\s*((?:lektion|kapitel|unit|lesson)\s*)(\d+)\s*$/i.exec(name);
  if (!match) return null;
  return { book: match[1]?.trim().toLowerCase(), kind: match[2]?.trim().toLowerCase(), number: Number(match[3]) };
}

export function eligibleLessons(current: LessonDeck, decks: LessonDeck[]) {
  const identity = lessonIdentity(current.name);
  if (!identity) return [current];
  return decks.filter((deck) => {
    if (deck.id === current.id) return true;
    const other = lessonIdentity(deck.name);
    return other !== null && other.book === identity.book && other.kind === identity.kind && other.number < identity.number;
  }).sort((a, b) => (lessonIdentity(a.name)?.number ?? 0) - (lessonIdentity(b.name)?.number ?? 0));
}

export function hanziCharacters(words: { hanzi: string }[]) {
  return new Set(words.flatMap((word) => [...word.hanzi].filter((char) => /\p{Script=Han}/u.test(char))));
}

export function validCompoundWords(words: Word[], allowed: Set<string>, existing: Set<string>) {
  const seen = new Set(existing);
  return words.filter((word) => {
    const chars = [...word.hanzi.trim()];
    if (chars.length < 2 || !word.pinyin.trim() || !word.german.trim() || seen.has(word.hanzi.trim())) return false;
    if (!chars.every((char) => allowed.has(char))) return false;
    seen.add(word.hanzi.trim());
    return true;
  }).map((word) => ({ hanzi: word.hanzi.trim(), pinyin: word.pinyin.trim(), german: word.german.trim() }));
}