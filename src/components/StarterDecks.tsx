import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { chunk, STARTER_DECKS, starterFileSchema } from "@/lib/starter-decks";
import { Button } from "@/components/ui/button";

export function StarterDecks({ existingNames }: { existingNames: string[] }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<number | null>(null);
  const have = new Set(existingNames);

  async function add(level: number) {
    const deck = STARTER_DECKS.find((d) => d.level === level);
    if (!deck || busy !== null) return;
    setBusy(level);
    let deckId: string | null = null;
    try {
      const res = await fetch(deck.file);
      if (!res.ok) throw new Error("Die Wortliste konnte nicht geladen werden.");
      const file = starterFileSchema.parse(await res.json());
      const { data: created, error } = await supabase.from("decks").insert({ name: deck.name }).select("id").single();
      if (error || !created) throw new Error("Der Stapel konnte nicht angelegt werden.");
      deckId = created.id;
      for (const part of chunk(file.cards, 200)) {
        const { error: cardError } = await supabase.from("cards").insert(part.map((c) => ({ ...c, deck_id: created.id })));
        if (cardError) throw new Error("Die Wörter konnten nicht gespeichert werden.");
      }
      toast.success(`${deck.name} mit ${file.cards.length} Wörtern hinzugefügt.`);
      deckId = null;
      await qc.invalidateQueries({ queryKey: ["decks"] });
    } catch (error) {
      if (deckId) await supabase.from("decks").delete().eq("id", deckId);
      toast.error(error instanceof Error ? error.message : "Hinzufügen fehlgeschlagen.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-8" aria-labelledby="starter-heading">
      <h2 id="starter-heading" className="flex items-center gap-2 font-display text-xl font-bold"><BookOpen className="size-5 text-primary" /> HSK-Starterstapel</h2>
      <p className="mt-1 text-sm text-muted-foreground">Offizielle HSK-Wortlisten mit Pinyin und deutscher Bedeutung – mit einem Tipp hinzufügen.</p>
      <ul className="mt-3 space-y-2">
        {STARTER_DECKS.map((d) => {
          const added = have.has(d.name);
          return (
            <li key={d.level} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border bg-card p-4">
              <div className="min-w-0">
                <div className="font-medium">{d.name} <span className="text-sm font-normal text-muted-foreground">· {d.words} Wörter</span></div>
                <div className="text-sm text-muted-foreground">{d.description}</div>
              </div>
              <Button size="sm" variant={added ? "secondary" : "default"} disabled={added || busy !== null} onClick={() => void add(d.level)} aria-label={added ? `${d.name} hinzugefügt` : `${d.name} hinzufügen`}>
                {busy === d.level ? <Loader2 className="animate-spin" /> : added ? <><Check /> Drin</> : "Hinzufügen"}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
