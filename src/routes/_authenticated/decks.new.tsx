import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { extractVocab } from "@/lib/vocab.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/decks/new")({
  head: () => ({
    meta: [
      { title: "Vokabeln hochladen – Hanzi Heft" },
      { name: "description", content: "Lade ein Foto oder PDF deiner Vokabeln hoch." },
      { property: "og:title", content: "Vokabeln hochladen – Hanzi Heft" },
      { property: "og:description", content: "Lade ein Foto oder PDF deiner Vokabeln hoch." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewDeck,
});

type Row = { hanzi: string; pinyin: string; german: string; lesson: string };

const SHEET_EXT = /\.(numbers|xlsx|xls|csv|ods)$/i;

async function toUpload(file: File) {
  if (file.type === "application/pdf") {
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { name: file.name, mime: file.type, base64: btoa(bin) };
  }
  // Downscale images to keep uploads small
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * scale;
  c.height = img.height * scale;
  const context = c.getContext("2d");
  if (!context) throw new Error("Das Bild konnte nicht gelesen werden.");
  context.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const url = c.toDataURL("image/jpeg", 0.85);
  return { name: file.name, mime: "image/jpeg", base64: url.split(",")[1] ?? "" };
}

function groupByLesson(rows: Row[]) {
  const map = new Map<string, Row[]>();
  for (const r of rows) {
    const k = r.lesson.trim();
    map.set(k, [...(map.get(k) ?? []), r]);
  }
  return map;
}

function NewDeck() {
  const navigate = useNavigate();
  const extract = useServerFn(extractVocab);
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setProgress("Vokabeln werden gelesen…");
    try {
      const list = [...files];
      const sheets = list.filter((f) => SHEET_EXT.test(f.name));
      const others = list.filter((f) => !SHEET_EXT.test(f.name));
      const { sheetToBatches } = await import("@/lib/sheet-import");
      const [uploads, sheetBatches] = await Promise.all([
        Promise.all(others.map(toUpload)),
        Promise.all(sheets.map(sheetToBatches)),
      ]);
      const jobs = [
        ...(uploads.length ? [{ files: uploads, texts: [] }] : []),
        ...sheetBatches.flat().map((text) => ({ files: [], texts: [text] })),
      ];
      const cards: Row[] = [];
      for (const [index, job] of jobs.entries()) {
        setProgress(`Vokabeln werden gelesen… ${index + 1} / ${jobs.length}`);
        const res = await extract({ data: job });
        cards.push(...res.cards);
      }
      if (!cards.length) toast.error("Keine Vokabeln gefunden.");
      else setRows(cards);
      const first = list[0];
      if (!name && first) setName(first.name.replace(/\.[^.]+$/, ""));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Fehler beim Lesen");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  async function save() {
    if (!rows?.length || !name.trim()) return;
    setBusy(true);
    const clean = rows.filter((r) => r.hanzi.trim() && r.german.trim());
    const groups = groupByLesson(clean);
    let lastId = "";
    for (const [lesson, items] of groups) {
      const deckName = groups.size > 1 || lesson ? `${name.trim()} · ${lesson || "Sonstige"}` : name.trim();
      const { data: deck, error } = await supabase.from("decks").insert({ name: deckName }).select().single();
      if (error || !deck) {
        toast.error("Speichern fehlgeschlagen");
        setBusy(false);
        return;
      }
      lastId = deck.id;
      const { error: e2 } = await supabase
        .from("cards")
        .insert(items.map(({ hanzi, pinyin, german }) => ({ hanzi, pinyin, german, deck_id: deck.id })));
      if (e2) toast.error("Wörter konnten nicht gespeichert werden");
    }
    if (groups.size > 1) {
      toast.success(`${groups.size} Stapel nach Lektionen angelegt`);
      navigate({ to: "/decks" });
    } else navigate({ to: "/decks/$id", params: { id: lastId } });
  }

  const update = (i: number, k: keyof Row, v: string) =>
    setRows((rs) => rs?.map((r, j) => (j === i ? { ...r, [k]: v } : r)) ?? null);

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <Link to="/decks" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" /> Zurück
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold">Vokabeln hochladen</h1>

      {!rows && (
        <label className="mt-6 flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed border-primary/50 bg-card p-10 text-center">
          {busy ? (
            <>
              <Loader2 className="size-8 animate-spin text-primary" />
              <span role="status">{progress}</span>
            </>
          ) : (
            <>
              <Upload className="size-8 text-primary" />
              <span className="font-medium">Foto, PDF oder Tabelle auswählen</span>
              <span className="text-sm text-muted-foreground">Auch Numbers-, Excel- und CSV-Tabellen</span>
            </>
          )}
          <input
            type="file"
            accept="image/*,application/pdf,.numbers,.xlsx,.xls,.csv,.ods"
            multiple
            className="hidden"
            disabled={busy}
            onChange={(e) => onFiles(e.target.files)}
          />
        </label>
      )}

      {rows && (
        <div className="mt-6 space-y-4">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, z.B. Lektion 3" />
          <p className="text-sm text-muted-foreground">
            {rows.length} Wörter gefunden – prüfe und korrigiere sie.
            {groupByLesson(rows).size > 1 &&
              ` Sie werden in ${groupByLesson(rows).size} Stapel nach Lektionen aufgeteilt.`}
          </p>
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <Fragment key={i}>
              {r.lesson && r.lesson !== rows[i - 1]?.lesson && (
                <li className="pt-3 font-display text-lg font-bold text-primary">{r.lesson}</li>
              )}
              <li className="grid grid-cols-[4rem_1fr_auto] items-center gap-2 rounded-lg border bg-card p-2">
                <Input className="font-han text-lg" value={r.hanzi} onChange={(e) => update(i, "hanzi", e.target.value)} />
                <div className="space-y-1">
                  <Input value={r.pinyin} onChange={(e) => update(i, "pinyin", e.target.value)} />
                  <Input value={r.german} onChange={(e) => update(i, "german", e.target.value)} />
                </div>
                <Button variant="ghost" size="icon" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                  <Trash2 />
                </Button>
              </li>
              </Fragment>
            ))}
          </ul>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setRows([...rows, { hanzi: "", pinyin: "", german: "", lesson: rows.at(-1)?.lesson ?? "" }])}
          >
            Wort hinzufügen
          </Button>
          <Button size="lg" className="w-full" onClick={save} disabled={busy || !name.trim()}>
            Stapel speichern
          </Button>
        </div>
      )}
    </main>
  );
}
