import { z } from "zod";
import { usesExistingWords, type GrammarLevel } from "./grammar";

export const readingTextSchema = z.object({
  title: z.string(),
  sentences: z.array(z.object({ tokens: z.array(z.string()), pinyin: z.string(), german: z.string() })),
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()), answer: z.number().int() })),
});
export type ReadingText = z.infer<typeof readingTextSchema>;
export const READING_LENGTHS = { short: { label: "Kurz", sentences: 4 }, medium: { label: "Mittel", sentences: 7 }, long: { label: "Lang", sentences: 12 } } as const;
export const readingLengthSchema = z.enum(["short", "medium", "long"]);
export type ReadingLength = z.infer<typeof readingLengthSchema>;
export const readingSessionSchema = z.object({
  text: readingTextSchema.nullable(), level: z.enum(["basic", "hard", "advanced"]), length: readingLengthSchema,
  showPinyin: z.boolean(), showGerman: z.boolean(), answers: z.array(z.number().int().nullable()), checked: z.boolean(),
});

/** Keeps only sentences built from complete existing cards and well-formed questions; null if too little remains. */
export function validReadingText(text: ReadingText, vocabulary: ReadonlySet<string>, _level: GrammarLevel = "basic"): ReadingText | null {
  const allowed = new Set([...vocabulary].map((w) => w.normalize("NFC").replace(/\s/gu, "")).filter(Boolean));
  const sentences = text.sentences.filter((s) => s.german.trim() && s.pinyin.trim() && s.tokens.length >= 2 &&
    s.tokens.every((t) => /\p{Script=Han}/u.test(t) && usesExistingWords(t, allowed)));
  if (sentences.length < 2) return null;
  const questions = text.questions.filter((q) => q.question.trim() && q.options.length >= 2 && q.options.length <= 4 &&
    q.options.every((o) => o.trim()) && q.answer >= 0 && q.answer < q.options.length).slice(0, 5);
  return { title: text.title.trim() || "Lesetext", sentences, questions };
}
