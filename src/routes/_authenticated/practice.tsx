import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useSavedTest } from "@/hooks/use-saved-test";
import { practiceSetupSchema, testSessionKey } from "@/lib/test-session";
import { ArrowLeft, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { MODES, type Mode } from "@/lib/modes";
import { ALL_WORDS, SESSION_OPTIONS } from "@/lib/practice";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { GrammarExercises } from "@/components/GrammarExercises";
import { ReadingExercise } from "@/components/ReadingExercise";

export const Route = createFileRoute("/_authenticated/practice")({
  head: () => ({
    meta: [
      { title: "Übung zusammenstellen – Hanzi Heft" },
      { name: "description", content: "Wähle Lektionen, Lernmodus und Wortanzahl für deine Übung." },
      { property: "og:title", content: "Übung zusammenstellen – Hanzi Heft" },
      { property: "og:description", content: "Wähle Lektionen, Lernmodus und Wortanzahl für deine Übung." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PracticeSetup,
});

function PracticeSetup() {
  const navigate = useNavigate();
  const { data: decks, isLoading } = useQuery({
    queryKey: ["decks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("decks")
        .select("id, name, created_at, cards(count)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const { user } = Route.useRouteContext();
  const saved = useSavedTest(testSessionKey(user.id, "setup"), () => ({ selected: [] as string[], mode: "de-hanzi" as Mode, count: 10, kind: "vocab" as "vocab" | "grammar" | "reading" }), practiceSetupSchema);
  const selected = new Set(saved.state.selected);
  const { mode, count, kind } = saved.state;
  const setSelected = (value: Set<string>) => saved.field("selected")([...value]);
  const setMode = saved.field("mode"), setCount = saved.field("count"), setKind = saved.field("kind");

  const [dueOnly, setDueOnly] = useState(false);
  const selectedIds = [...selected].sort();
  const { data: dueCount } = useQuery({
    queryKey: ["due-count", selectedIds, mode],
    enabled: selectedIds.length > 0 && kind === "vocab",
    queryFn: async () => {
      const { count, error } = await supabase
        .from("card_progress")
        .select("card_id, cards!inner(deck_id)", { count: "exact", head: true })
        .eq("mode", mode)
        .in("cards.deck_id", selectedIds)
        .or(`due_at.is.null,due_at.lte.${new Date().toISOString()}`);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const totalWords =
    decks?.filter((d) => selected.has(d.id)).reduce((sum, d) => sum + ((d.cards as { count: number }[])[0]?.count ?? 0), 0) ?? 0;

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  }

  function start() {
    const ids = [...selected];
    const first = ids[0];
    if (!first) return;
    navigate({
      to: "/decks/$id/practice/$mode",
      params: { id: first, mode },
      search: dueOnly ? { decks: ids, count, due: true as const } : { decks: ids, count },
    });
  }

  if (!saved.ready) return <main className="mx-auto max-w-md px-5 py-8" role="status">Auswahl wird geladen…</main>;

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <Link to="/decks" className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" /> Stapel
      </Link>
      {saved.saveError && <p role="alert" className="text-sm text-destructive">Die Auswahl konnte auf diesem Gerät nicht gespeichert werden.</p>}
      <h1 className="mt-2 font-display text-3xl font-bold">Üben</h1>
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1" role="group" aria-label="Übungsart">
        <Button variant={kind === "vocab" ? "default" : "ghost"} aria-pressed={kind === "vocab"} onClick={() => setKind("vocab")}>Vokabeln</Button>
        <Button variant={kind === "grammar" ? "default" : "ghost"} aria-pressed={kind === "grammar"} onClick={() => setKind("grammar")}>Grammatik</Button>
        <Button variant={kind === "reading" ? "default" : "ghost"} aria-pressed={kind === "reading"} onClick={() => setKind("reading")}>Lesen</Button>
      </div>

      <h2 className="mt-6 font-display text-xl font-bold">Lektionen</h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={!decks?.length} onClick={() => setSelected(new Set(decks?.filter((d) => ((d.cards as { count: number }[])[0]?.count ?? 0) > 0).map((d) => d.id)))}>Alle auswählen</Button>
        <Button variant="ghost" size="sm" disabled={!selected.size} onClick={() => setSelected(new Set())}>Auswahl aufheben</Button>
        <span className="text-sm text-muted-foreground">{selected.size} Lektionen · {totalWords} Wörter</span>
      </div>
      {isLoading && <p className="mt-3 text-muted-foreground">Lädt…</p>}
      {decks?.length === 0 && (
        <p className="mt-3 rounded-lg border border-dashed p-6 text-center text-muted-foreground">
          Noch keine Stapel. Lade zuerst Vokabeln hoch.
        </p>
      )}
      <ul className="mt-3 space-y-2">
        {decks?.map((d) => (
          <li key={d.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border bg-card p-4 transition-colors has-[[data-state=checked]]:border-primary">
              <Checkbox checked={selected.has(d.id)} onCheckedChange={() => toggle(d.id)} aria-label={d.name} />
               <span className="min-w-0 flex-1 break-words font-medium">{d.name}</span>
               <span className="shrink-0 text-sm text-muted-foreground">{(d.cards as { count: number }[])[0]?.count ?? 0} Wörter</span>
            </label>
          </li>
        ))}
      </ul>

      {kind === "reading" ? (selected.size ? <ReadingExercise key={[...selected].sort().join()} deckIds={[...selected]} /> : <p className="mt-6 text-sm text-muted-foreground">Wähle Lektionen für den Lesetext aus.</p>) : kind === "grammar" ? (selected.size ? <GrammarExercises key={[...selected].sort().join()} deckIds={[...selected]} /> : <p className="mt-6 text-sm text-muted-foreground">Wähle Lektionen für den Grammatiktest aus.</p>) : <>
      <h2 className="mt-6 font-display text-xl font-bold">Modus</h2>
      <div className="mt-3 grid gap-2">
        {(Object.keys(MODES) as Mode[]).map((m) => (
          <Button key={m} variant={mode === m ? "default" : "secondary"} className="justify-start" onClick={() => setMode(m)}>
            {MODES[m].label}
          </Button>
        ))}
      </div>

      <h2 className="mt-6 font-display text-xl font-bold">Wörter pro Runde</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {SESSION_OPTIONS.map((n) => (
          <Button key={n} variant={count === n ? "default" : "secondary"} onClick={() => setCount(n)}>
            {n}
          </Button>
        ))}
        <Button variant={count === ALL_WORDS ? "default" : "secondary"} onClick={() => setCount(ALL_WORDS)}>
          Alle
        </Button>
      </div>

      <label className="mt-4 block text-sm font-medium" htmlFor="custom-count">Eigene Wortanzahl</label>
      <Input id="custom-count" className="mt-2" type="number" min={1} max={Number.MAX_SAFE_INTEGER - 1} step={1} placeholder="Wortanzahl" value={count === ALL_WORDS ? "" : count || ""} onChange={(event) => setCount(Math.max(0, Math.floor(Number(event.target.value))))} />

      <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-lg border bg-card p-4">
        <Switch checked={dueOnly} onCheckedChange={setDueOnly} aria-label="Nur fällige Wiederholungen" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Nur fällige Wiederholungen</span>
          <span className="block text-sm text-muted-foreground">
            {selected.size ? `${dueCount ?? "…"} Wörter in diesem Modus heute fällig` : "Wähle zuerst Lektionen aus."}
          </span>
        </span>
      </label>
      <p className="mt-2 text-xs text-muted-foreground">Auch ohne diese Option kommen fällige Wörter zuerst dran, danach neue Wörter.</p>

      <Button size="lg" className="mt-6 h-auto min-h-11 w-full whitespace-normal" disabled={!selected.size || !totalWords || !count || !Number.isSafeInteger(count) || (dueOnly && dueCount === 0)} onClick={start}>
        <Play /> Übung starten{selected.size > 0 && (dueOnly ? ` (${Math.min(count, dueCount ?? 0)} fällige Wörter)` : ` (${Math.min(count, totalWords)} von ${totalWords} Wörtern)`)}
      </Button>
      </>}
    </main>
  );
}
