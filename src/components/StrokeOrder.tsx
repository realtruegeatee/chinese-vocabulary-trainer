import { useEffect, useMemo, useRef, useState } from "react";
import { PenLine, Play } from "lucide-react";
import type HanziWriterType from "hanzi-writer";
import { Button } from "@/components/ui/button";

const HAN = /\p{Script=Han}/u;

/** Convert any CSS color (including oklch tokens) to rgb() so the stroke library can animate it. */
function toRgb(cssColor: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "#333333";
  ctx.fillStyle = cssColor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r ?? 0}, ${g ?? 0}, ${b ?? 0})`;
}

export function StrokeOrder({ text, size = 96, collapsible = false }: { text: string; size?: number; collapsible?: boolean }) {
  const [open, setOpen] = useState(!collapsible);
  const chars = useMemo(() => [...text].filter((c) => HAN.test(c)).slice(0, 8), [text]);
  if (!chars.length) return null;
  if (!open) {
    return (
      <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
        <PenLine /> Strichfolge ansehen
      </Button>
    );
  }
  return <StrokeOrderPanel chars={chars} size={size} />;
}

function StrokeOrderPanel({ chars, size }: { chars: string[]; size: number }) {
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const palette = useRef<HTMLDivElement>(null);
  const writers = useRef<HanziWriterType[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [tracing, setTracing] = useState(false);
  const [traced, setTraced] = useState(0);
  const key = chars.join("");

  async function animateAll() {
    setTracing(false);
    for (const w of writers.current) {
      w.showCharacter();
      await new Promise<void>((resolve) => { void w.animateCharacter({ onComplete: () => resolve() }); });
    }
  }

  function traceAll() {
    setTracing(true);
    setTraced(0);
    for (const w of writers.current) {
      void w.quiz({ onComplete: () => setTraced((n) => n + 1), showHintAfterMisses: 2, highlightOnComplete: true });
    }
  }

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    void (async () => {
      const { default: HanziWriter } = await import("hanzi-writer");
      if (cancelled) return;
      const swatch = palette.current?.children;
      const color = (i: number, fallback: string) => {
        const el = swatch?.[i];
        return el ? toRgb(getComputedStyle(el).color) : fallback;
      };
      const ink = color(0, "#222222"), accent = color(1, "#c0392b"), faint = color(2, "#dddddd");
      let failed = false;
      let loaded = 0;
      writers.current = chars.map((char, i) => {
        const el = boxes.current[i];
        if (el) el.innerHTML = "";
        return HanziWriter.create(el as HTMLElement, char, {
          width: size,
          height: size,
          padding: 4,
          showOutline: true,
          strokeColor: ink,
          radicalColor: accent,
          outlineColor: faint,
          drawingColor: accent,
          highlightColor: accent,
          strokeAnimationSpeed: 1.2,
          delayBetweenStrokes: 250,
          onLoadCharDataError: () => { failed = true; if (!cancelled) setStatus("failed"); },
          onLoadCharDataSuccess: () => {
            loaded += 1;
            if (!cancelled && !failed && loaded === chars.length) setStatus("ready");
          },
        });
      });
      void animateAll();
    })();
    return () => {
      cancelled = true;
      for (const el of boxes.current) if (el) el.innerHTML = "";
      writers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, size]);

  return (
    <section aria-label="Strichfolge" className="rounded-lg border bg-card p-3">
      <div ref={palette} aria-hidden className="hidden">
        <span className="text-foreground" /><span className="text-primary" /><span className="text-muted-foreground/30" />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {chars.map((char, i) => (
          <div key={`${char}-${i}`} ref={(el) => { boxes.current[i] = el; }} className="tian-grid rounded-md border" style={{ width: size, height: size }} />
        ))}
      </div>
      {status === "failed" ? (
        <p className="mt-2 text-center text-sm text-muted-foreground">Die Strichfolge ist gerade nicht verfügbar (Internet nötig).</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" size="sm" disabled={status !== "ready"} onClick={() => void animateAll()}><Play /> Abspielen</Button>
            <Button variant="secondary" size="sm" disabled={status !== "ready"} onClick={traceAll}><PenLine /> Nachzeichnen</Button>
          </div>
          {tracing && (
            <p className="mt-2 text-center text-sm text-muted-foreground" role="status">
              {traced >= chars.length ? "Super, alle Striche richtig nachgezeichnet!" : "Zeichne die Striche in der richtigen Reihenfolge nach."}
            </p>
          )}
        </>
      )}
    </section>
  );
}
