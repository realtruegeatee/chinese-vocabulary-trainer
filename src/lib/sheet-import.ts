import * as XLSX from "xlsx";

export type SheetText = { name: string; text: string };
const ENTRIES_PER_BATCH = 25;
const LESSON_HEADER = /^(?:lektion|kapitel|lesson|unit)\s*\d+/i;

// Bound each AI response, not just the input size: a compact table can contain
// hundreds of characters that each need a generated translation and pinyin.
export function workbookToBatches(workbook: XLSX.WorkBook, name: string): SheetText[] {
  const batches: SheetText[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "", raw: false })
      .filter((row) => row.some((cell) => String(cell).trim()));
    if (!rows.length) continue;
    const header = rows[0] ?? [];
    const lessonColumns = header.flatMap((cell, index) =>
      LESSON_HEADER.test(String(cell).trim()) ? [{ index, lesson: String(cell).trim() }] : [],
    );
    if (lessonColumns.length === header.filter((cell) => String(cell).trim()).length && lessonColumns.length) {
      for (const { index, lesson } of lessonColumns) {
        const entries = rows.slice(1).map((row) => String(row[index] ?? "").trim()).filter(Boolean);
        for (let start = 0; start < entries.length; start += ENTRIES_PER_BATCH) {
          batches.push({ name, text: `## Blatt: ${sheetName}\n## ${lesson}\n${entries.slice(start, start + ENTRIES_PER_BATCH).join("\n")}` });
        }
      }
      continue;
    }
    let chunk: string[][] = [];
    let cells = 0;
    const flush = () => {
      if (!chunk.length) return;
      const csv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet([header, ...chunk]), { blankrows: false });
      batches.push({ name, text: `## Blatt: ${sheetName}\n${csv}` });
      chunk = [];
      cells = 0;
    };
    for (const row of rows.slice(1)) {
      const count = row.filter((cell) => String(cell).trim()).length;
      if (cells + count > ENTRIES_PER_BATCH) flush();
      chunk.push(row);
      cells += count;
    }
    flush();
    if (rows.length === 1) {
      const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
      batches.push({ name, text: `## Blatt: ${sheetName}\n${csv}` });
    }
  }
  return batches;
}

export async function sheetToBatches(file: File): Promise<SheetText[]> {
  const workbook = XLSX.read(await file.arrayBuffer());
  const batches = workbookToBatches(workbook, file.name);
  if (!batches.length) throw new Error("Die Tabelle enthält keine Vokabeln.");
  return batches;
}