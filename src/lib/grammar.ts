import { z } from "zod";

export const grammarExerciseSchema = z.object({
  topic: z.string(),
  german: z.string(),
  tokens: z.array(z.string()),
  pinyin: z.string(),
  explanation: z.string(),
});

export type GrammarExercise = z.infer<typeof grammarExerciseSchema>;

export const GRAMMAR_LEVELS = { basic: "Grundlagen", hard: "Anspruchsvoll", advanced: "Fortgeschritten" } as const;
export const GRAMMAR_COUNTS = [5, 10, 15] as const;
export const grammarLevelSchema = z.enum(["basic", "hard", "advanced"]);
export type GrammarLevel = z.infer<typeof grammarLevelSchema>;
export const grammarLimits = {
  basic: { min: 3, max: 12 },
  hard: { min: 6, max: 16 },
  advanced: { min: 8, max: 20 },
} as const;

export function usesExistingWords(token: string, vocabulary: ReadonlySet<string>) {
  const text = token.normalize("NFC").replace(/\s/gu, "");
  const reachable = new Set([0]);
  for (let start = 0; start < text.length; start++) {
    if (!reachable.has(start)) continue;
    for (let end = start + 1; end <= text.length; end++) {
      if (vocabulary.has(text.slice(start, end))) reachable.add(end);
    }
  }
  return text.length > 0 && reachable.has(text.length);
}

export function validGrammarExercises(exercises: GrammarExercise[], level: GrammarLevel = "basic", count = 5, vocabulary?: ReadonlySet<string>) {
  const limits = grammarLimits[level];
  const allowed = vocabulary === undefined ? undefined : new Set([...vocabulary].map((word) => word.normalize("NFC").replace(/\s/gu, "")).filter(Boolean));
  return exercises.filter((exercise) =>
    exercise.topic.trim() && exercise.german.trim() && exercise.pinyin.trim() &&
    exercise.explanation.trim() && exercise.tokens.length >= limits.min && exercise.tokens.length <= limits.max &&
    exercise.tokens.every((token) => token.trim() && /\p{Script=Han}/u.test(token) &&
      (allowed === undefined || usesExistingWords(token, allowed))),
  ).slice(0, count);
}

export function checkGrammarOrder(tokens: string[], order: number[]) {
  if (order.length !== tokens.length || new Set(order).size !== tokens.length) return false;
  if (order.some((index) => !Number.isInteger(index) || index < 0 || index >= tokens.length)) return false;
  return order.map((index) => tokens[index]).join("") === tokens.join("");
}

export function shuffledGrammarTokens(tokens: string[]) {
  const order = tokens.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const left = order[i];
    const right = order[j];
    if (left === undefined || right === undefined) continue;
    order[i] = right;
    order[j] = left;
  }
  if (checkGrammarOrder(tokens, order)) order.push(...order.splice(0, 1));
  return order;
}