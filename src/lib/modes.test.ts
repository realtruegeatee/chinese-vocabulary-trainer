import { describe, expect, it } from "vitest";
import { isMode, MODES } from "./modes";

describe("modes", () => {
  it("has five practice modes including pinyin → hanzi", () => {
    expect(Object.keys(MODES)).toEqual(["de-hanzi", "de-pinyin", "hanzi-de", "pinyin-de", "pinyin-hanzi"]);
  });
  it("pinyin-hanzi shows the pinyin and asks for a drawn character", () => {
    expect(MODES["pinyin-hanzi"].label).toBe("Pinyin → Zeichen zeichnen");
  });
  it("isMode accepts the new mode", () => expect(isMode("pinyin-hanzi")).toBe(true));
});
