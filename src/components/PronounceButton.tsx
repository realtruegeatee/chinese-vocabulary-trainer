import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Mic, Square, X } from "lucide-react";
import { toast } from "sonner";
import { checkPronunciation } from "@/lib/pronunciation.functions";
import type { PronunciationResult } from "@/lib/pronunciation";
import { MAX_SECONDS, startRecording, type Recording } from "@/lib/recorder";
import { Button } from "@/components/ui/button";

type Phase = "idle" | "recording" | "checking";

export function PronounceButton({ hanzi, pinyin }: { hanzi: string; pinyin: string }) {
  const check = useServerFn(checkPronunciation);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const recording = useRef<Recording | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    recording.current?.cancel();
  }, []);

  async function begin() {
    setResult(null);
    try {
      recording.current = await startRecording();
      setPhase("recording");
      timer.current = setTimeout(() => void finish(), MAX_SECONDS * 1000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Aufnahme fehlgeschlagen.");
      setPhase("idle");
    }
  }

  async function finish() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const rec = recording.current;
    recording.current = null;
    if (!rec) return;
    setPhase("checking");
    try {
      const audio = await rec.stop();
      if (audio.seconds < 0.3 || audio.peak < 0.01) {
        toast("Ich habe nichts gehört. Sprich etwas lauter oder näher ans Mikrofon.");
        setPhase("idle");
        return;
      }
      setResult(await check({ data: { audio: audio.base64, hanzi, pinyin } }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Die Aussprache konnte nicht geprüft werden.");
    } finally {
      setPhase("idle");
    }
  }

  const style =
    result?.verdict === "correct" ? "border-success bg-success/10" : result?.verdict === "almost" ? "border-warning bg-warning/15" : "border-destructive bg-destructive/10";

  return (
    <>
      {phase === "recording" ? (
        <Button variant="destructive" size="icon" className="shrink-0 animate-pulse" onClick={() => void finish()} aria-label="Aufnahme beenden">
          <Square />
        </Button>
      ) : (
        <Button variant="outline" size="icon" className="shrink-0" disabled={phase === "checking"} onClick={() => void begin()} aria-label={phase === "checking" ? "Aussprache wird geprüft…" : "Aussprache prüfen"} aria-busy={phase === "checking"}>
          {phase === "checking" ? <Loader2 className="animate-spin" /> : <Mic />}
        </Button>
      )}
      {(phase === "recording" || result) && (
        <div className="basis-full">
          {phase === "recording" && <p className="mt-2 text-center text-sm text-muted-foreground" role="status">Sprich jetzt „{hanzi}“ – tippe auf Stopp, wenn du fertig bist.</p>}
          {result && phase !== "recording" && (
            <div className={`mt-2 rounded-md border p-3 text-left text-sm ${style}`} role="status">
              <div className="flex items-center gap-2 font-medium">
                {result.verdict === "correct" ? <Check className="size-4" /> : <X className="size-4" />}
                {result.verdict === "correct" ? "Aussprache richtig!" : result.verdict === "almost" ? "Fast richtig" : "Noch nicht ganz"}
              </div>
              {result.heard && <p className="mt-1">Gehört: <span lang="zh-Latn" className="font-pinyin">{result.heard.normalize("NFC")}</span></p>}
              <p className="mt-1 text-muted-foreground">{result.feedback}</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
