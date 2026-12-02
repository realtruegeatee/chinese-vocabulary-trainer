import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Keyboard, Loader2, PenLine, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { gradeDrawing } from "@/lib/vocab.functions";
import { checkGerman, checkPinyin, type Verdict } from "@/lib/answer";
import { isMode, MODES } from "@/lib/modes";
import { loadAllPracticeCards, parsePracticeSearch, selectSessionCards } from "@/lib/practice";
import { isDue, scheduleReview, sessionPriority } from "@/lib/srs";
import { localDay } from "@/lib/stats";
import { StrokeOrder } from "@/components/StrokeOrder";
import { PronounceButton } from "@/components/PronounceButton";
import { useSavedTest } from "@/hooks/use-saved-test";
import { vocabularySessionSchema, testSessionKey, type DrawingStrokes } from "@/lib/test-session";
import { DrawPad, type DrawPadHandle } from "@/components/DrawPad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { SpeakButton } from "@/components/SpeakButton";
import { createRecorderSession } from "@/lib/recorder";

export const Route = createFileRoute("/_authenticated/decks/$id_/practice/$mode")({
  beforeLoad: ({ params }) => {
    if (!isMode(params.mode)) throw notFound();
  },
  validateSearch: parsePracticeSearch,
  head: () => ({
    meta: [
      { title: "Üben – Hanzi Heft" },
      { name: "description", content: "Übe deine Chinesisch-Vokabeln." },
      { property: "og:title", content: "Üben – Hanzi Heft" },
      { property: "og:description", content: "Übe deine Chinesisch-Vokabeln." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Practice,
});

type Card = { id: string; hanzi: string; pinyin: string; german: string };
type ProgressRow = { card_id: string; streak: number; wrong: number; correct: number; due_at: string | null; interval_days: number; ease: number };
const SESSION = 10;

function Practice() {
  const { id, mode } = Route.useParams();
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const m = mode as keyof typeof MODES;
  const deckIds = search.decks?.length ? search.decks : [id];
  const count = search.count ?? SESSION;
  const { data } = useQuery({
    queryKey: ["practice", deckIds, m, count],
    staleTime: Infinity,
    queryFn: async () => {
      const cards = await loadAllPracticeCards(async (from, to) => {
        const { data: page, error } = await supabase.from("cards").select("id, hanzi, pinyin, german").in("deck_id", deckIds).order("id").range(from, to);
        if (error) throw error;
        return page ?? [];
      });
      const { data: prog } = await supabase
        .from("card_progress")
        .select("card_id, streak, wrong, correct, due_at, interval_days, ease")
        .eq("mode", m)
        .in("card_id", cards?.map((c) => c.id) ?? []);
      return { all: cards ?? [], prog: prog ?? [] };
    },
  });

  if (!data) return <Center><Loader2 className="animate-spin" /></Center>;
  if (!data.all.length) return <Center>Dieser Stapel ist leer.</Center>;
  const dueOnly = search.due === true;
  const now = new Date();
  const progById = new Map(data.prog.map((p) => [p.card_id, p]));
  const pool = dueOnly ? data.all.filter((c) => isDue(progById.get(c.id), now)) : data.all;
  if (!pool.length) {
    return (
      <Center>
        <div className="max-w-sm px-6 text-center">
          <div className="font-han text-6xl text-primary">好</div>
          <h1 className="mt-4 font-display text-2xl font-bold text-foreground">Heute nichts fällig</h1>
          <p className="mt-2">Alle Wiederholungen in diesem Modus sind erledigt. Komm morgen wieder oder übe neue Wörter.</p>
          <Button asChild className="mt-6"><Link to="/practice">Zur Übungsauswahl</Link></Button>
        </div>
      </Center>
    );
  }
  const sessionKey = testSessionKey(user.id, "vocab", deckIds, `${m}:${count}${dueOnly ? ":due" : ""}`);
  return <Session key={sessionKey} storageKey={sessionKey} all={pool} count={count} prog={data.prog} mode={m} deckId={id} multi={deckIds.length > 1} />;
}

function Center({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center text-muted-foreground">{children}</main>;
}

function Session({
  all,
  count,
  prog,
  mode,
  deckId,
  multi,
  storageKey,
}: {
  all: Card[];
  count: number;
  prog: ProgressRow[];
  mode: keyof typeof MODES;
  deckId: string;
  multi: boolean;
  storageKey: string;
}) {
  const grade = useServerFn(gradeDrawing);
  const pad = useRef<DrawPadHandle>(null);
  const progMap = useMemo(() => new Map(prog.map((p) => [p.card_id, { ...p }])), [prog]);
  // Fresh rounds re-pick from the whole pool with the latest progress, so a new
  // test does not repeat the same words.
  const pickRound = () => {
    const now = new Date();
    const score = new Map(all.map((c) => [c.id, sessionPriority(progMap.get(c.id), now)]));
    return selectSessionCards(all, score, count);
  };
  const saved = useSavedTest(storageKey, () => {
    const initial = pickRound();
    return {
      initial, queue: initial, done: 0, score: { right: 0, total: 0 }, answer: "", typing: false,
      strokes: [] as DrawingStrokes, result: null as { verdict: Verdict; text?: string } | null,
    };
  }, vocabularySessionSchema);
  const { queue, done, score, answer, typing, strokes, result } = saved.state;
  const setQueue = saved.field("queue"), setDone = saved.field("done"), setScore = saved.field("score"), setAnswer = saved.field("answer");
  const setTyping = saved.field("typing"), setResult = saved.field("result"), setStrokes = saved.field("strokes");
  const [busy, setBusy] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const card = queue[0];
  const [microphone] = useState(createRecorderSession);
  const roundFinished = !card;
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") microphone.release(); };
    const release = () => microphone.release();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", release);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", release);
      microphone.release();
    };
  }, [microphone]);
  useEffect(() => { if (roundFinished) microphone.release(); }, [microphone, roundFinished]);

  const drawingHanzi = mode === "de-hanzi" || mode === "pinyin-hanzi";
  const drawMode = drawingHanzi || (mode === "de-pinyin" && !typing);

  async function check() {
    if (!card || busy || result) return;
    setBusy(true);
    let r: { verdict: Verdict; text?: string };
    try {
      if (drawMode) {
        const img = pad.current?.toDataURL();
        if (!img) {
          toast("Bitte zuerst schreiben.");
          setBusy(false);
          return;
        }
        const g = await grade({
          data: { image: img, expected: drawingHanzi ? card.hanzi : card.pinyin, kind: drawingHanzi ? "hanzi" : "pinyin" },
        });
        r = { verdict: g.verdict, text: g.feedback };
      } else if (mode === "de-pinyin") {
        r = { verdict: checkPinyin(answer, card.pinyin) };
      } else {
        r = { verdict: checkGerman(answer, card.german) };
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Prüfen fehlgeschlagen");
      setBusy(false);
      return;
    }
    if (hintUsed && r.verdict === "correct") r = { verdict: "almost", text: `Mit Strichfolge-Hilfe gelöst. ${r.text ?? ""}`.trim() };
    setResult(r);
    setBusy(false);
    const ok = r.verdict === "correct";
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    const p = progMap.get(card.id);
    const nextState = scheduleReview(p, ok, new Date());
    const updated: ProgressRow = {
      card_id: card.id,
      ...nextState,
      wrong: (p?.wrong ?? 0) + (ok ? 0 : 1),
      correct: (p?.correct ?? 0) + (ok ? 1 : 0),
    };
    progMap.set(card.id, updated);
    supabase
      .from("card_progress")
      .upsert({ ...updated, mode, updated_at: new Date().toISOString() })
      .then(({ error }) => error && console.error(error));
    supabase.rpc("record_review", { p_day: localDay(), p_correct: ok }).then(({ error }) => error && console.error(error));
  }

  function next() {
    const ok = result?.verdict === "correct";
    setQueue((q) => {
      const [first, ...rest] = q;
      if (!first || ok) return rest;
      const at = Math.min(rest.length, 3);
      return [...rest.slice(0, at), first, ...rest.slice(at)];
    });
    if (ok) setDone((d) => d + 1);
    setResult(null);
    setHintUsed(false);
    setAnswer("");
    setStrokes([]);
    pad.current?.clear();
  }

  if (!saved.ready) return <Center><Loader2 className="animate-spin" /></Center>;

  if (!card) {
    const pct = score.total ? Math.round((score.right / score.total) * 100) : 0;
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="font-han text-7xl text-primary">好</div>
        <h1 className="mt-4 font-display text-3xl font-bold">Geschafft!</h1>
        <p className="mt-2 text-muted-foreground">
          {score.right} von {score.total} Antworten direkt richtig ({pct}%)
        </p>
        <div className="mt-8 grid w-full gap-3">
          <Button size="lg" onClick={() => { const round = pickRound(); saved.setState({ initial: round, queue: round, done: 0, score: { right: 0, total: 0 }, answer: "", typing: false, strokes: [], result: null }); }}>Nochmal üben</Button>
          <Button asChild variant="secondary" size="lg">
            {multi ? <Link to="/decks">Zu den Stapeln</Link> : <Link to="/decks/$id" params={{ id: deckId }}>Zum Stapel</Link>}
          </Button>
        </div>
      </main>
    );
  }

  const prompt =
    mode === "hanzi-de" ? (
      <span className="font-han text-7xl">{card.hanzi}</span>
    ) : mode === "pinyin-de" || mode === "pinyin-hanzi" ? (
      <span lang="zh-Latn" className="font-pinyin min-w-0 max-w-full break-words text-5xl leading-relaxed">{card.pinyin.normalize("NFC")}</span>
    ) : (
      <span className="font-display text-3xl font-bold">{card.german}</span>
    );

  const verdictStyle =
    result?.verdict === "correct"
      ? "border-success bg-success/10"
      : result?.verdict === "almost"
        ? "border-warning bg-warning/15"
        : "border-destructive bg-destructive/10";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      {saved.saveError && <p role="alert" className="mb-3 text-sm text-destructive">Der Test konnte auf diesem Gerät nicht gespeichert werden.</p>}
      <div className="flex items-center gap-3">
        <Link to="/decks/$id" params={{ id: deckId }} aria-label="Beenden">
          <ArrowLeft className="size-5 text-muted-foreground" />
        </Link>
        <Progress value={(done / saved.state.initial.length) * 100} className="h-2" />
        <span className="text-sm text-muted-foreground">{done}/{saved.state.initial.length}</span>
      </div>
      <p className="mt-4 text-center text-xs uppercase tracking-widest text-muted-foreground">{MODES[mode].label}</p>
      <div className={`my-6 flex min-h-24 items-center justify-center text-center ${drawMode ? "drawing-no-select" : ""}`}>{prompt}</div>
      {!result && (mode === "hanzi-de" || mode === "pinyin-de" || mode === "pinyin-hanzi") &&
        <div className="mb-3 flex justify-center"><SpeakButton text={card.hanzi} /></div>}

      {mode === "de-pinyin" && !result && (
        <div className="mb-3 flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setTyping(!typing)}>
            {typing ? <><PenLine /> Lieber schreiben</> : <><Keyboard /> Lieber tippen</>}
          </Button>
        </div>
      )}

      {!result && (
        <>
          {drawMode ? (
            <>
              <DrawPad ref={pad} grid={drawingHanzi} initialStrokes={strokes} onStrokesChange={setStrokes} />
              {drawingHanzi && (
                <div className="mt-3">
                  {hintUsed ? (
                    <StrokeOrder text={card.hanzi} size={96} />
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setHintUsed(true)}>Hilfe: Strichfolge zeigen</Button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <Input
                autoFocus
                className="h-12 text-lg"
                placeholder={mode === "de-pinyin" ? "z.B. ni3 hao3 oder nǐ hǎo" : "Deutsche Bedeutung"}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && check()}
              />
              {mode === "de-pinyin" && (
                <div className="flex gap-2">
                  {["1 ā", "2 á", "3 ǎ", "4 à"].map((t) => (
                    <Button key={t} variant="secondary" size="sm" onClick={() => setAnswer((a) => a + t[0])}>
                      {t}
                    </Button>
                  ))}
                  <Button variant="secondary" size="sm" onClick={() => setAnswer((a) => a + "ü")}>ü</Button>
                </div>
              )}
            </div>
          )}
          <Button size="lg" className="mt-auto w-full" onClick={check} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : "Prüfen"}
          </Button>
          {busy && drawMode && (
            <p role="status" className="mt-2 text-center text-sm text-muted-foreground">Deine Schrift wird geprüft – das kann bis zu einer Minute dauern.</p>
          )}
        </>
      )}

      {result && (
        <>
          <div className={`rounded-lg border-2 p-5 text-center ${verdictStyle}`}>
            <div className="flex items-center justify-center gap-2 font-medium">
              {result.verdict === "correct" ? <Check /> : <X />}
              {result.verdict === "correct" ? "Richtig!" : result.verdict === "almost" ? "Fast richtig" : "Leider falsch"}
            </div>
            {result.text && <p className="mt-2 text-sm text-muted-foreground">{result.text}</p>}
            <div className="mt-4 font-han text-6xl">{card.hanzi}</div>
            <div lang="zh-Latn" className="font-pinyin mt-1 break-words text-lg leading-relaxed text-primary">{card.pinyin.normalize("NFC")}</div>
            <div className="text-lg">{card.german}</div>
            <div className="mt-3 flex flex-wrap justify-center gap-2"><SpeakButton text={card.hanzi} /><PronounceButton key={card.id} hanzi={card.hanzi} pinyin={card.pinyin} session={microphone} /></div>
          </div>
          <div className="mt-4"><StrokeOrder text={card.hanzi} size={96} collapsible /></div>
          <Button size="lg" className="mt-auto w-full" onClick={next} autoFocus>
            Weiter
          </Button>
        </>
      )}
    </main>
  );
}
