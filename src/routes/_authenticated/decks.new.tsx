import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Scissors, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { extractVocab } from "@/lib/vocab.functions";
import {
  FALLBACK_LESSON,
  lessonNames,
  moveToLesson,
  planDecks,
  renameLesson,
  splitLessonAt,
  type SplitMode,
} from "@/lib/deck-split";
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

const SPLIT_MODES: { mode: SplitMode; label: string }[] = [
  { mode: "lessons", label: "Nach Lektionen" },
  { mode: "single", label: "Ein Stapel" },
  { mode: "size", label: "Feste Größe" },
];
const SIZE_PRESETS = [10, 20, 30, 50];

function LessonName({ value, onRename }: { value: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState(value);
  const commit = () => {
    if (draft.trim() !== value) onRename(draft);
  };
  return (
    <Input
      aria-label="Name der Lektion"
      className="font-display text-lg font-bold text-primary"
      value={draft}
      placeholder="Ohne Lektion"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}

function NewDeck() {
  const navigate = useNavigate();
  const extract = useServerFn(extractVocab);
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [mode, setMode] = useState<SplitMode>("lessons");
  const [size, setSize] = useState(20);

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
    const plans = planDecks(clean, name, { mode, size });
    let lastId = "";
    for (const { name: deckName, items } of plans) {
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
    if (plans.length > 1) {
      toast.success(`${plans.length} Stapel angelegt`);
      navigate({ to: "/decks" });
    } else navigate({ to: "/decks/$id", params: { id: lastId } });
  }

  const update = (i: number, k: keyof Row, v: string) =>
    setRows((rs) => rs?.map((r, j) => (j === i ? { ...r, [k]: v } : r)) ?? null);

  const indexed = (rows ?? []).map((row, index) => ({ ...row, index }));
  const plans = planDecks(indexed, name, { mode, size });
  const lessons = lessonNames(rows ?? []);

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
          <fieldset className="space-y-2 rounded-lg border bg-card p-3">
            <legend className="px-1 text-sm font-medium">Aufteilung</legend>
            <div className="grid grid-cols-3 gap-2">
              {SPLIT_MODES.map((option) => (
                <Button
                  key={option.mode}
                  type="button"
                  size="sm"
                  variant={mode === option.mode ? "default" : "outline"}
                  aria-pressed={mode === option.mode}
                  className="h-auto min-h-9 whitespace-normal px-2 py-1.5"
                  onClick={() => setMode(option.mode)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            {mode === "size" && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {SIZE_PRESETS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    size="sm"
                    variant={size === preset ? "default" : "outline"}
                    aria-pressed={size === preset}
                    onClick={() => setSize(preset)}
                  >
                    {preset}
                  </Button>
                ))}
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    aria-label="Wörter pro Stapel"
                    className="w-20"
                    value={size}
                    onChange={(e) => setSize(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
                  />
                  Wörter pro Stapel
                </label>
              </div>
            )}
          </fieldset>
          <p className="text-sm text-muted-foreground" role="status">
            {rows.length} Wörter gefunden – prüfe und korrigiere sie.{" "}
            {plans.length > 1 ? `Es werden ${plans.length} Stapel angelegt.` : "Es wird ein Stapel angelegt."}
          </p>
          {plans.map((plan, planIndex) => (
            <section key={mode === "lessons" ? `lesson:${plan.lesson}` : planIndex} className="space-y-2">
              {mode === "lessons" && (lessons.length > 1 || plan.lesson) && (
                <div className="space-y-1 pt-3">
                  <LessonName value={plan.lesson} onRename={(to) => setRows(renameLesson(rows, plan.lesson, to))} />
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {plan.items.length} Wörter{plan.lesson ? "" : ` · wird als „${FALLBACK_LESSON}“ gespeichert`}
                    </span>
                    {planIndex > 0 && (
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs"
                        onClick={() => setRows(renameLesson(rows, plan.lesson, plans[planIndex - 1]?.lesson ?? ""))}
                      >
                        Mit vorheriger zusammenführen
                      </Button>
                    )}
                  </div>
                </div>
              )}
              {mode === "size" && plans.length > 1 && (
                <h2 className="pt-3 font-display text-lg font-bold text-primary">
                  Teil {planIndex + 1} <span className="text-xs font-normal text-muted-foreground">· {plan.items.length} Wörter</span>
                </h2>
              )}
              <ul className="space-y-2">
                {plan.items.map((r, position) => {
                  const i = r.index;
                  return (
                    <li key={i} className="space-y-2 rounded-lg border bg-card p-2">
                      <div className="grid grid-cols-[4rem_1fr_auto] items-center gap-2">
                        <Input className="font-han text-lg" aria-label="Zeichen" value={r.hanzi} onChange={(e) => update(i, "hanzi", e.target.value)} />
                        <div className="space-y-1">
                          <Input aria-label="Pinyin" value={r.pinyin} onChange={(e) => update(i, "pinyin", e.target.value)} />
                          <Input aria-label="Deutsch" value={r.german} onChange={(e) => update(i, "german", e.target.value)} />
                        </div>
                        <Button variant="ghost" size="icon" aria-label="Wort löschen" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                          <Trash2 />
                        </Button>
                      </div>
                      {mode === "lessons" && (
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                          {lessons.length > 1 ? (
                            <select
                              aria-label="Lektion des Wortes"
                              className="h-8 min-w-0 rounded-md border bg-background px-2 text-xs"
                              value={r.lesson.trim()}
                              onChange={(e) => setRows(moveToLesson(rows, i, e.target.value))}
                            >
                              {lessons.map((lesson) => (
                                <option key={lesson} value={lesson}>
                                  {lesson || "Ohne Lektion"}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span />
                          )}
                          {position > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs"
                              onClick={() => setRows(splitLessonAt(rows, i))}
                            >
                              <Scissors /> Ab hier neue Lektion
                            </Button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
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
