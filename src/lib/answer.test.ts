import { describe, expect, it } from "vitest";
import { checkGerman, checkPinyin } from "./answer";

describe("pinyin", () => {
  it("accepts tone marks", () => expect(checkPinyin("nǐ hǎo", "nǐ hǎo")).toBe("correct"));
  it("accepts tone numbers", () => expect(checkPinyin("ni3 hao3", "nǐ hǎo")).toBe("correct"));
  it("wrong tone is almost", () => expect(checkPinyin("nì hǎo", "nǐ hǎo")).toBe("almost"));
  it("missing tones is almost", () => expect(checkPinyin("ni hao", "nǐ hǎo")).toBe("almost"));
  it("different word is wrong", () => expect(checkPinyin("xiè xie", "nǐ hǎo")).toBe("wrong"));
});

describe("german", () => {
  it("any listed meaning counts", () => expect(checkGerman("Hallo", "Guten Tag, Hallo")).toBe("correct"));
  it("ignores article", () => expect(checkGerman("Buch", "das Buch")).toBe("correct"));
  it("small typo is almost", () => expect(checkGerman("Schuel", "Schule")).toBe("almost"));
  it("other word is wrong", () => expect(checkGerman("Hund", "Katze")).toBe("wrong"));
});
