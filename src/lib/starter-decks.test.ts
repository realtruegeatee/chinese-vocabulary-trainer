import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chunk, STARTER_DECKS, starterFileSchema } from "./starter-decks";

describe("HSK starter decks", () => {
  for (const deck of STARTER_DECKS) {
    it(`${deck.name} ships ${deck.words} complete, unique words`, () => {
      const file = starterFileSchema.parse(JSON.parse(readFileSync(join(process.cwd(), "public", deck.file), "utf8")));
      expect(file.name).toBe(deck.name);
      expect(file.cards).toHaveLength(deck.words);
      expect(new Set(file.cards.map((c) => c.hanzi)).size).toBe(deck.words);
      for (const c of file.cards) expect(c.pinyin).toBe(c.pinyin.normalize("NFC"));
    });
  }
  it("splits large imports into batches", () => {
    expect(chunk(Array.from({ length: 298 }, (_, i) => i), 200).map((c) => c.length)).toEqual([200, 98]);
  });
});
