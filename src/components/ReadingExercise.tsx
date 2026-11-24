import { useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Check, Loader2 } from "lucide-react";
import { useSavedTest } from "@/hooks/use-saved-test";
import { testSessionKey } from "@/lib/test-session";
import { generateReadingText } from "@/lib/vocab.functions";
import { GRAMMAR_LEVELS, type GrammarLevel } from "@/lib/grammar";
import { READING_LENGTHS, readingSessionSchema, type ReadingLength, type ReadingText } from "@/lib/reading";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/SpeakButton";

export function ReadingExercise({ deckIds }: { deckIds: string[] }) {
  const generate = useServerFn(generateReadingText);
  const { user } = useRouteContext({ from: "/_authenticated" });
  const saved = useSavedTest(testSessionKey(user.id, "reading", deckIds), () => ({
    text: null as ReadingText | null, level: "basic" as GrammarLevel, length: "short" as ReadingLength,
    showPinyin: false, showGerman: false, answers: [] as (number | null)[], checked: false,
  }), readingSessionSchema);
  const { text, level, length, showPinyin, showGerman, answers, checked } = saved.state;
  const set = saved.setState;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true); setError("");
    try {
      const r = await generate({ data: { deckIds, level, length } });
      set((s) => ({ ...s, text: r.text, answers: r.text.questions.map(() => null), checked: false, showPinyin: false, showGerman: false }));
    } catch (e) { setError(e instanceof Error ? e.message : "Text konnte nicht erstellt werden."); }
    finally { setBusy(false); }
  }

  if (!saved.ready) return <p role="status" className="mt-6 text-muted-foreground">Text wird geladen…</p>;
  const score = text ? text.questions.filter((q, i) => answers[i] === q.answer).length : 0;

  return <section className="mt-8 border-t pt-6" aria-labelledby="reading-heading">
    <h2 id="reading-heading" className="font-display text-xl font-bold">Lesen</h2>
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Schwierigkeit">
      {(Object.keys(GRAMMAR_LEVELS) as GrammarLevel[]).map((v) => <Button key={v} size="sm" variant={level === v ? "default" : "outline"} aria-pressed={level === v} disabled={busy} onClick={() => saved.field("level")(v)}>{GRAMMAR_LEVELS[v]}</Button>)}
    </div>
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Textlänge">
      {(Object.keys(READING_LENGTHS) as ReadingLength[]).map((v) => <Button key={v} size="sm" variant={length === v ? "default" : "outline"} aria-pressed={length === v} disabled={busy} onClick={() => saved.field("length")(v)}>{READING_LENGTHS[v].label}</Button>)}
    </div>
    <Button className="mt-3" variant="secondary" onClick={start} disabled={busy || !deckIds.length}>
      {busy ? <Loader2 className="animate-spin" /> : <BookOpen />}{busy ? "Text wird geschrieben…" : text ? "Neuer Text" : "Lesetext erstellen"}
    </Button>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {text && !busy && <article className="mt-5 space-y-4">
      <h3 className="font-display text-lg font-bold">{text.title}</h3>
      <div className="flex flex-wrap gap-2">
        <SpeakButton text={text.sentences.map((s) => `${s.tokens.join("")}。`).join("")} label="Gesamten Text vorlesen" />
        <Button size="sm" variant={showPinyin ? "default" : "outline"} onClick={() => saved.field("showPinyin")(!showPinyin)}>Pinyin</Button>
        <Button size="sm" variant={showGerman ? "default" : "outline"} onClick={() => saved.field("showGerman")(!showGerman)}>Übersetzung</Button>
      </div>
      <div className="space-y-3 rounded-lg border bg-card p-4">
        {text.sentences.map((s, i) => <div key={i} className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
          <span className="block font-han text-2xl leading-relaxed">{s.tokens.join("")}。</span>
          {showPinyin && <span lang="zh-Latn" className="block font-pinyin text-primary">{s.pinyin.normalize("NFC")}</span>}
          {showGerman && <span className="block text-sm text-muted-foreground">{s.german}</span>}
          </div><SpeakButton text={`${s.tokens.join("")}。`} label={`Satz ${i + 1} vorlesen`} />
        </div>)}
      </div>
      {text.questions.length > 0 && <div className="space-y-4">
        <h4 className="font-medium">Verständnisfragen</h4>
        {text.questions.map((q, qi) => <fieldset key={qi} className="space-y-2">
          <legend className="text-sm font-medium">{q.question}</legend>
          {q.options.map((o, oi) => {
            const chosen = answers[qi] === oi;
            const style = checked ? (oi === q.answer ? "border-success bg-success/10" : chosen ? "border-destructive bg-destructive/10" : "") : "";
            return <Button key={oi} variant={chosen && !checked ? "default" : "outline"} className={`h-auto w-full justify-start whitespace-normal text-left ${style}`} disabled={checked}
              onClick={() => saved.field("answers")((a) => a.map((v, i) => (i === qi ? oi : v)))}>{o}</Button>;
          })}
        </fieldset>)}
        {!checked ? <Button className="w-full" disabled={answers.some((a) => a === null)} onClick={() => saved.field("checked")(true)}><Check />Antworten prüfen</Button>
          : <p role="status" className="font-medium">{score} / {text.questions.length} richtig</p>}
      </div>}
    </article>}
  </section>;
}
