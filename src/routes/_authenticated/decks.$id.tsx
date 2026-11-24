import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MODES, type Mode } from "@/lib/modes";
import { Button } from "@/components/ui/button";
import { CompoundWords } from "@/components/CompoundWords";
import { GrammarExercises } from "@/components/GrammarExercises";
import { SpeakButton } from "@/components/SpeakButton";

export const Route = createFileRoute("/_authenticated/decks/$id")({
  head: () => ({
    meta: [
      { title: "Stapel – Hanzi Heft" },
      { name: "description", content: "Wähle einen Lernmodus für deinen Vokabelstapel." },
      { property: "og:title", content: "Stapel – Hanzi Heft" },
      { property: "og:description", content: "Wähle einen Lernmodus für deinen Vokabelstapel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Deck,
});

function Deck() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["deck", id],
    queryFn: async () => {
      const [deck, cards, prog] = await Promise.all([
        supabase.from("decks").select("*").eq("id", id).single(),
        supabase.from("cards").select("*").eq("deck_id", id).order("created_at"),
        supabase.from("card_progress").select("card_id, mode, streak").in(
          "card_id",
          (await supabase.from("cards").select("id").eq("deck_id", id)).data?.map((c) => c.id) ?? [],
        ),
      ]);
      return { deck: deck.data, cards: cards.data ?? [], progress: prog.data ?? [] };
    },
  });

  async function remove() {
    if (!confirm("Stapel wirklich löschen?")) return;
    await supabase.from("decks").delete().eq("id", id);
    navigate({ to: "/decks" });
  }

  const known = (m: Mode) => data?.progress.filter((p) => p.mode === m && p.streak >= 2).length ?? 0;

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <div className="flex items-center justify-between">
        <Link to="/decks" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="size-4" /> Stapel
        </Link>
        <Button variant="ghost" size="icon" onClick={remove} aria-label="Löschen">
          <Trash2 />
        </Button>
      </div>
      <h1 className="mt-2 font-display text-3xl font-bold">{data?.deck?.name ?? "…"}</h1>
      <p className="text-muted-foreground">{data?.cards.length ?? 0} Wörter</p>

      <div className="mt-6 grid gap-3">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <Link
            key={m}
            to="/decks/$id/practice/$mode"
            params={{ id, mode: m }}
            search={{ decks: [], count: undefined }}
            className="rounded-lg border bg-card p-4 transition-colors hover:border-primary"
          >
            <div className="font-medium">{MODES[m].label}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {known(m)} / {data?.cards.length ?? 0} sicher
            </div>
          </Link>
        ))}
      </div>

      {data?.deck && <GrammarExercises key={`grammar-${id}`} deckIds={[id]} />}
      {data?.deck && <CompoundWords key={id} deckId={id} name={data.deck.name} />}
      <h2 className="mt-8 font-display text-xl font-bold">Wörter</h2>
      <ul className="mt-3 divide-y rounded-lg border bg-card">
        {data?.cards.map((c) => (
          <li key={c.id} className="flex items-center gap-4 p-3">
            <span className="font-han text-2xl">{c.hanzi}</span>
            <div className="min-w-0 flex-1">
              <div className="text-sm text-primary">{c.pinyin}</div>
              <div>{c.german}</div>
            </div>
            <SpeakButton text={c.hanzi} label={`${c.hanzi} anhören`} />
          </li>
        ))}
      </ul>
    </main>
  );
}
