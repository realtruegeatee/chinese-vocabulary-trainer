export const MODES = {
  "de-hanzi": { label: "Deutsch → Zeichen zeichnen", short: "Zeichen" },
  "de-pinyin": { label: "Deutsch → Pinyin schreiben", short: "Pinyin" },
  "hanzi-de": { label: "Zeichen → Deutsch", short: "Zeichen→DE" },
  "pinyin-de": { label: "Pinyin → Deutsch", short: "Pinyin→DE" },
  "pinyin-hanzi": { label: "Pinyin → Zeichen zeichnen", short: "Pinyin→Zeichen" },
} as const;
export type Mode = keyof typeof MODES;
export const isMode = (m: string): m is Mode => m in MODES;
