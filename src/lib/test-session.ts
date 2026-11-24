import { z } from "zod";
import { grammarExerciseSchema, grammarLevelSchema } from "./grammar";

const point = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });
export const drawingSchema = z.array(z.array(point));
export type DrawingStrokes = z.infer<typeof drawingSchema>;
const card = z.object({ id: z.string(), hanzi: z.string(), pinyin: z.string(), german: z.string() });
export const grammarSessionSchema = z.object({
  exercises: z.array(grammarExerciseSchema), index: z.number().int().nonnegative(),
  pool: z.array(z.number().int().nonnegative()), answer: z.array(z.number().int().nonnegative()),
  checked: z.boolean(), score: z.number().int().nonnegative(), level: grammarLevelSchema, count: z.number().int().positive(),
});
export const vocabularySessionSchema = z.object({
  initial: z.array(card), queue: z.array(card), done: z.number().int().nonnegative(),
  score: z.object({ right: z.number().int().nonnegative(), total: z.number().int().nonnegative() }),
  answer: z.string(), typing: z.boolean(), strokes: drawingSchema,
  result: z.object({ verdict: z.enum(["correct", "almost", "wrong"]), text: z.string().optional() }).nullable(),
});
export const practiceSetupSchema = z.object({
  selected: z.array(z.string()), mode: z.enum(["de-hanzi", "de-pinyin", "hanzi-de", "pinyin-de", "pinyin-hanzi"]),
  count: z.number().int().nonnegative(), kind: z.enum(["vocab", "grammar", "reading"]),
});
const PREFIX = "hanzi-heft-test:v1:";
export function testSessionKey(userId: string, kind: string, decks: string[] = [], variant = "") {
  return PREFIX + JSON.stringify([userId, kind, [...new Set(decks)].sort(), variant]);
}
export function readTestSession<T>(key: string, schema: z.ZodType<T>): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch { return undefined; }
}
export function writeTestSession(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
export function clearTestSessions() {
  for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
}