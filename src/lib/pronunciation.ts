import { z } from "zod";
import { checkPinyin } from "./answer";

export const pronunciationResultSchema = z.object({
  verdict: z.enum(["correct", "almost", "wrong"]),
  heard: z.string(),
  feedback: z.string(),
});
export type PronunciationResult = z.infer<typeof pronunciationResultSchema>;

/** What the model reports after listening without knowing the expected word. */
export const transcriptionSchema = z.object({
  speech: z.boolean(),
  hanzi: z.string(),
  pinyin: z.string(),
});
export type Transcription = z.infer<typeof transcriptionSchema>;

/** ~6 s of 16 kHz 16-bit WAV is about 260 KB base64; allow headroom but reject huge uploads. */
export const MAX_AUDIO_BASE64 = 600_000;

export const pronunciationInputSchema = z.object({
  audio: z.string().min(100).max(MAX_AUDIO_BASE64).regex(/^[A-Za-z0-9+/=]+$/),
  hanzi: z.string().trim().min(1).max(40),
  pinyin: z.string().trim().max(120),
});

/**
 * Grades a blind transcription against the expected word. The model never sees the
 * expected word, so it cannot "hear" what it was told to expect.
 */
export function gradePronunciation(t: Transcription, expected: { hanzi: string; pinyin: string }): PronunciationResult {
  const heard = t.pinyin.trim().normalize("NFC");
  if (!t.speech || (!heard && !t.hanzi.trim())) {
    return {
      verdict: "wrong",
      heard: "",
      feedback: "Ich habe keine deutliche Sprache gehört. Sprich das Wort laut und nah am Mikrofon.",
    };
  }
  const sameHanzi = t.hanzi.replace(/\s+/g, "") === expected.hanzi.replace(/\s+/g, "");
  const verdict = expected.pinyin ? checkPinyin(heard, expected.pinyin) : sameHanzi ? "correct" : "wrong";
  const target = expected.pinyin.normalize("NFC") || expected.hanzi;
  if (verdict === "correct") return { verdict, heard, feedback: "Klar und mit den richtigen Tönen ausgesprochen." };
  if (verdict === "almost")
    return { verdict, heard, feedback: `Die Laute stimmen, aber die Töne noch nicht. Achte auf die Tonzeichen: ${target}.` };
  return {
    verdict,
    heard,
    feedback: `Das klang nach einem anderen Wort. Erwartet war „${target}“ – hör es dir nochmal an und sprich es nach.`,
  };
}
