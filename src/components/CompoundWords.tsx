import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generateCompoundWords } from "@/lib/vocab.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Word } from "@/lib/compound-words";

export function CompoundWords({ deckId, name }: { deckId: string; name: string }) {
  const generate = useServerFn(generateCompoundWords);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState<Word[] | null>(null);
  const [sources, setSources] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      const result = await generate({ data: { deckId } });
      setWords(result.words);
      setSources(result.sources.map((source) => source.name));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wörter konnten nicht erstellt werden.");
    } finally { setBusy(false); }
  }

  async function save() {
    if (!words?.length) return;
    setBusy(true);
    setError("");
    try {
      const { data: deck, error: deckError } = await supabase.from("decks").insert({ name: `${name} · Wörter` }).select().single();
      if (deckError || !deck) throw new Error("Stapel konnte nicht gespeichert werden.");
      const { error: wordsError } = await supabase.from("cards").insert(words.map((word) => ({ ...word, deck_id: deck.id })));
      if (wordsError) {
        await supabase.from("decks").delete().eq("id", deck.id);
        throw new Error("Wörter konnten nicht gespeichert werden.");
      }
      toast.success("Neue Wörter gespeichert");
      await navigate({ to: "/decks/$id", params: { id: deck.id } });
    } catch (e) { setError(e instanceof Error ? e.message : "Speichern fehlgeschlagen."); }
    finally { setBusy(false); }
  }

  return <section className="mt-8 border-t pt-6">
    <h2 className="font-display text-xl font-bold">Wörter aus bekannten Zeichen</h2>
    <Button className="mt-3" variant="secondary" onClick={create} disabled={busy}>
      {busy ? <Loader2 className="animate-spin" /> : <Plus />}
      {busy ? "Wörter werden erstellt…" : "Neue Wörter zusammenstellen"}
    </Button>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {words && <>
      <details className="mt-3 text-sm text-muted-foreground">
        <summary className="cursor-pointer">Zeichen aus {sources.length} Lektion{sources.length === 1 ? "" : "en"}</summary>
        <ul className="mt-2 space-y-1">{sources.map((source) => <li key={source}>{source}</li>)}</ul>
      </details>
      {sources.length === 1 && <p className="mt-1 text-sm text-muted-foreground">Nur diese Lektion; keine früheren nummerierten Lektionen derselben Liste gefunden.</p>}
      {words.length === 0 ? <p role="status" className="mt-3 text-sm">Keine weiteren Wörter gefunden.</p> : <>
        <ul className="mt-3 divide-y border-y">
          {words.map((word) => <li key={word.hanzi} className="flex items-center gap-3 py-3">
            <span className="font-han text-2xl">{word.hanzi}</span>
            <div className="min-w-0 flex-1"><p className="text-sm text-primary">{word.pinyin}</p><p>{word.german}</p></div>
            <Button variant="ghost" size="icon" disabled={busy} aria-label={`${word.hanzi} entfernen`} onClick={() => setWords(words.filter((w) => w.hanzi !== word.hanzi))}><Trash2 /></Button>
          </li>)}
        </ul>
        <Button className="mt-3 w-full" disabled={busy} onClick={save}>Wörter als Übungsstapel speichern</Button>
      </>}
    </>}
  </section>;
}