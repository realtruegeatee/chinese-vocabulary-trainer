import { z } from "zod";

export const STARTER_DECKS = [
  { level: 1, name: "HSK 1", words: 150, file: "/starter/hsk1.json", description: "Die ersten 150 Wörter: Zahlen, Familie, Alltag." },
  { level: 2, name: "HSK 2", words: 147, file: "/starter/hsk2.json", description: "147 weitere Grundwörter für einfache Gespräche." },
  { level: 3, name: "HSK 3", words: 298, file: "/starter/hsk3.json", description: "298 Wörter für Reisen, Schule und Freizeit." },
] as const;

export const starterFileSchema = z.object({
  level: z.number().int(),
  name: z.string().min(1),
  cards: z.array(z.object({ hanzi: z.string().min(1), pinyin: z.string().min(1), german: z.string().min(1) })).min(1),
});
export type StarterFile = z.infer<typeof starterFileSchema>;

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
