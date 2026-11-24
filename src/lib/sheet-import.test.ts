import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { workbookToBatches } from "./sheet-import";

function workbook(rows: string[][]) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), "Tabelle1");
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([]), "Leer");
  return book;
}

describe("spreadsheet import batches", () => {
  it("preserves every character and its lesson in a wide Numbers-style table", () => {
    const lessons = Array.from({ length: 20 }, (_, i) => `Lektion ${i + 1}`);
    const values = Array.from({ length: 25 }, (_, r) => lessons.map((_, c) => `字${c}-${r}`));
    const batches = workbookToBatches(workbook([lessons, ...values]), "Vokabeln.numbers");
    expect(batches).toHaveLength(20);
    for (const [index, batch] of batches.entries()) {
      expect(batch.text.split("\n").slice(2)).toEqual(values.map((row) => row[index]));
      expect(batch.text.split("\n")[1]).toBe(`## Lektion ${index + 1}`);
    }
  });

  it("splits long lessons without dropping or duplicating entries", () => {
    const entries = Array.from({ length: 61 }, (_, i) => [`字${i}`]);
    const batches = workbookToBatches(workbook([["Lektion 3"], ...entries]), "Test.numbers");
    expect(batches.map((batch) => batch.text.split("\n").length - 2)).toEqual([25, 25, 11]);
    expect(batches.flatMap((batch) => batch.text.split("\n").slice(2))).toEqual(entries.flat());
    expect(batches.every((batch) => batch.text.includes("## Lektion 3\n"))).toBe(true);
  });

  it("repeats column headers across ordinary vocabulary table batches", () => {
    const rows = Array.from({ length: 20 }, () => ["你好", "nǐ hǎo", "Hallo", "Lektion 1"]);
    const batches = workbookToBatches(workbook([["Hanzi", "Pinyin", "Deutsch", "Lektion"], ...rows]), "Test.csv");
    expect(batches.length).toBeGreaterThan(1);
    expect(batches.every((batch) => batch.text.split("\n")[1] === "Hanzi,Pinyin,Deutsch,Lektion")).toBe(true);
    expect(batches.flatMap((batch) => batch.text.split("\n").slice(2))).toHaveLength(20);
  });
});