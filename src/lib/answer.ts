const TONES: Record<string, [string, number]> = {};
const groups: Record<string, string> = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" };
for (const [base, marks] of Object.entries(groups)) {
  [...marks].forEach((m, i) => (TONES[m] = [base, i + 1]));
}

/** Converts pinyin (tone marks or numbers) to a canonical "syllable+tone" form, e.g. "nǐ hǎo" -> "ni3hao3". */
export function normalizePinyin(input: string): string {
  const s = input.toLowerCase().normalize("NFC").replace(/v/g, "ü").replace(/u:/g, "ü");
  const out: string[] = [];
  for (const word of s.split(/[^a-zü0-9āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/).filter(Boolean)) {
    // Split by existing tone numbers or keep whole and mark tone from diacritics
    const syllables = word.match(/[^0-9]+[0-9]?/g) ?? [];
    for (const syl of syllables) {
      let tone = 0;
      let plain = "";
      for (const ch of syl) {
        if (TONES[ch]) {
          plain += TONES[ch][0];
          tone = TONES[ch][1];
        } else if (/[0-9]/.test(ch)) {
          tone = Number(ch) === 5 ? 0 : Number(ch);
        } else plain += ch;
      }
      out.push(plain + (tone || ""));
    }
  }
  // Without number separators, diacritic words stay merged; compare letters and tone sequence
  const joined = out.join("");
  const letters = joined.replace(/[0-9]/g, "");
  const tones = joined.replace(/[^0-9]/g, "");
  return `${letters}|${tones}`;
}

export type Verdict = "correct" | "almost" | "wrong";

export function checkPinyin(answer: string, expected: string): Verdict {
  const a = normalizePinyin(answer);
  const e = normalizePinyin(expected);
  if (a === e) return "correct";
  const [al, at] = a.split("|");
  const [el] = e.split("|");
  if (al === el) return at === "" ? "almost" : "almost";
  return "wrong";
}

function clean(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/^(der|die|das|ein|eine|sich|zu)\s+/g, "")
    .replace(/[^a-zäöüß\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function distance(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}

/** Expected may list several meanings separated by , ; or / */
export function checkGerman(answer: string, expected: string): Verdict {
  const a = clean(answer);
  if (!a) return "wrong";
  const options = expected.split(/[,;/]/).map(clean).filter(Boolean);
  if (options.includes(a)) return "correct";
  if (options.some((o) => distance(a, o) <= (o.length > 4 ? 2 : 1))) return "almost";
  return "wrong";
}
