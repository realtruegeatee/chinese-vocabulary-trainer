import { useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { useSavedTest } from "@/hooks/use-saved-test";
import { grammarSessionSchema, testSessionKey } from "@/lib/test-session";
import { useServerFn } from "@tanstack/react-start";
import { BookOpenCheck, Check, Loader2, RotateCcw, Undo2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateGrammarExercises } from "@/lib/vocab.functions";
import { checkGrammarOrder, shuffledGrammarTokens, GRAMMAR_LEVELS, GRAMMAR_COUNTS, type GrammarLevel, type GrammarExercise } from "@/lib/grammar";

export function GrammarExercises({ deckIds }: { deckIds: string[] }) {
  const generate = useServerFn(generateGrammarExercises);
  const { user } = useRouteContext({ from: "/_authenticated" });
  const saved = useSavedTest(testSessionKey(user.id, "grammar", deckIds), () => ({
    exercises: [] as GrammarExercise[], index: 0, pool: [] as number[], answer: [] as number[],
    checked: false, score: 0, level: "hard" as GrammarLevel, count: 5,
  }), grammarSessionSchema);
  const { exercises, index, pool, answer, checked, score, level, count } = saved.state;
  const setExercises = saved.field("exercises"), setIndex = saved.field("index"), setPool = saved.field("pool"), setAnswer = saved.field("answer");
  const setChecked = saved.field("checked"), setScore = saved.field("score"), setLevel = saved.field("level"), setCount = saved.field("count");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = exercises[index];
  const finished = exercises.length > 0 && index >= exercises.length;
  const correct = current ? checkGrammarOrder(current.tokens, answer) : false;

  function prepare(exercise: GrammarExercise) {
    setPool(shuffledGrammarTokens(exercise.tokens));
    setAnswer([]);
    setChecked(false);
  }

  async function start() {
    setBusy(true);
    setError("");
    try {
      const result = await generate({ data: { deckIds, level, count } });
      const first = result.exercises[0];
      if (!first) throw new Error("Keine passenden Übungen gefunden.");
      setExercises(result.exercises);
      setIndex(0);
      setScore(0);
      prepare(first);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Übungen konnten nicht erstellt werden.");
    } finally { setBusy(false); }
  }

  function next() {
    const nextIndex = index + 1;
    setIndex(nextIndex);
    const exercise = exercises[nextIndex];
    if (exercise) prepare(exercise);
  }

  if (!saved.ready) return <p role="status" className="mt-6 text-muted-foreground">Test wird geladen…</p>;

  return <section className="mt-8 border-t pt-6" aria-labelledby="grammar-heading">
    <h2 id="grammar-heading" className="font-display text-xl font-bold">Grammatik</h2>
    {(!current || finished) && <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Schwierigkeit">
      {(Object.keys(GRAMMAR_LEVELS) as GrammarLevel[]).map((value) => <Button key={value} size="sm" variant={level === value ? "default" : "outline"} aria-pressed={level === value} disabled={busy} onClick={() => setLevel(value)}>{GRAMMAR_LEVELS[value]}</Button>)}
    </div>}
    {(!current || finished) && <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Anzahl Sätze">
      {GRAMMAR_COUNTS.map((n) => <Button key={n} size="sm" variant={count === n ? "default" : "outline"} aria-pressed={count === n} disabled={busy} onClick={() => setCount(n)}>{n} Sätze</Button>)}
    </div>}
    {(!current || finished) && <Button className="mt-3" variant="secondary" onClick={start} disabled={busy || !deckIds.length}>
      {busy ? <Loader2 className="animate-spin" /> : <BookOpenCheck />}
      {busy ? "Übungen werden erstellt…" : finished ? "Neue Grammatikrunde" : "Grammatik üben"}
    </Button>}
    {busy && <p role="status" className="mt-3 text-sm text-muted-foreground">Passende Sätze werden zusammengestellt…</p>}
    {saved.saveError && <p role="alert" className="mt-3 text-sm text-destructive">Der Test konnte auf diesem Gerät nicht gespeichert werden.</p>}
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {finished && <p role="status" className="mt-4 font-medium">{score} / {exercises.length} Sätze richtig</p>}
    {current && !busy && <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{index + 1} / {exercises.length}</span><span>{current.topic}</span>
      </div>
      <p className="text-lg font-medium">{current.german}</p>
      <div aria-label="Dein Satz" className="flex min-h-20 flex-wrap content-start gap-2 rounded-md border bg-card p-3">
        {answer.length === 0 && <span className="self-center text-sm text-muted-foreground">Dein Satz</span>}
        {answer.map((tokenIndex) => <Button key={tokenIndex} variant="secondary" className="h-auto min-h-10 whitespace-normal font-han text-xl" disabled={checked} aria-label={`${current.tokens[tokenIndex]} zurücklegen`} onClick={() => setAnswer(answer.filter((value) => value !== tokenIndex))}>{current.tokens[tokenIndex]}</Button>)}
      </div>
      <div aria-label="Wörter" className="flex min-h-16 flex-wrap gap-2">
        {pool.map((tokenIndex) => <Button key={tokenIndex} variant="outline" className="h-auto min-h-10 whitespace-normal font-han text-xl" disabled={checked || answer.includes(tokenIndex)} onClick={() => setAnswer([...answer, tokenIndex])}>{current.tokens[tokenIndex]}</Button>)}
      </div>
      {!checked ? <div className="flex gap-2">
        <Button variant="outline" size="icon" aria-label="Letztes Wort zurücknehmen" title="Letztes Wort zurücknehmen" disabled={!answer.length} onClick={() => setAnswer(answer.slice(0, -1))}><Undo2 /></Button>
        <Button variant="outline" size="icon" aria-label="Satz zurücksetzen" title="Satz zurücksetzen" disabled={!answer.length} onClick={() => setAnswer([])}><RotateCcw /></Button>
        <Button className="flex-1" disabled={answer.length !== current.tokens.length} onClick={() => { setChecked(true); if (correct) setScore(score + 1); }}><Check />Prüfen</Button>
      </div> : <div className="space-y-3 border-t pt-4">
        <p role="status" className={correct ? "font-medium text-success" : "font-medium text-destructive"}>{correct ? "Richtig!" : "Noch nicht ganz."}</p>
        <p className="break-words font-han text-2xl">{current.tokens.join("")}</p>
        <p className="font-pinyin text-primary">{current.pinyin.normalize("NFC")}</p>
        <p className="text-sm text-muted-foreground">{current.explanation}</p>
        <Button className="w-full" onClick={next}>{index + 1 === exercises.length ? "Ergebnis anzeigen" : "Nächster Satz"}<ArrowRight /></Button>
      </div>}
    </div>}
  </section>;
}