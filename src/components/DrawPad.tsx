import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Eraser, Undo2 } from "lucide-react";
import type { DrawingStrokes } from "@/lib/test-session";
import { Button } from "@/components/ui/button";

export type DrawPadHandle = { toDataURL: () => string | null; clear: () => void };

export const DrawPad = forwardRef<DrawPadHandle, { grid?: boolean; initialStrokes?: DrawingStrokes; onStrokesChange?: (strokes: DrawingStrokes) => void }>(function DrawPad({ grid = true, initialStrokes = [], onStrokesChange }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<DrawingStrokes>(initialStrokes.map((stroke) => stroke.map((point) => ({ ...point }))));
  const drawing = useRef(false);

  function redraw() {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const ink = getComputedStyle(c).color;
    ctx.strokeStyle = ink;
    ctx.lineWidth = c.width / 40;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      ctx.beginPath();
      s.forEach((p, i) => (i ? ctx.lineTo(p.x * c.width, p.y * c.height) : ctx.moveTo(p.x * c.width, p.y * c.height)));
      const first = s[0];
      if (s.length === 1 && first) ctx.lineTo(first.x * c.width + 0.1, first.y * c.height);
      ctx.stroke();
    }
  }

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const size = c.clientWidth * (window.devicePixelRatio || 1);
    c.width = size;
    c.height = size;
    redraw();
  }, []);

  function pos(e: React.PointerEvent) {
    const c = e.currentTarget as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  }

  useImperativeHandle(ref, () => ({
    clear: () => {
      strokes.current = [];
      redraw();
      onStrokesChange?.([]);
    },
    toDataURL: () => {
      const c = canvas.current;
      if (!c || !strokes.current.length) return null;
      const out = document.createElement("canvas");
      out.width = 512;
      out.height = 512;
      const ctx = out.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(c, 0, 0, 512, 512);
      return out.toDataURL("image/png");
    },
  }));

  return (
    <div className="drawing-no-select">
      <canvas
        ref={canvas}
        className={`drawing-no-select aspect-square w-full touch-none rounded-lg border-2 border-primary/60 text-foreground ${grid ? "tian-grid" : "bg-paper"}`}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          strokes.current.push([pos(e)]);
          redraw();
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          strokes.current.at(-1)?.push(pos(e));
          redraw();
        }}
        onPointerUp={() => { drawing.current = false; onStrokesChange?.(strokes.current.map((stroke) => [...stroke])); }}
        onPointerCancel={() => { drawing.current = false; onStrokesChange?.(strokes.current.map((stroke) => [...stroke])); }}
      />
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            strokes.current.pop();
            redraw();
            onStrokesChange?.(strokes.current.map((stroke) => [...stroke]));
          }}
        >
          <Undo2 /> Zurück
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            strokes.current = [];
            redraw();
            onStrokesChange?.([]);
          }}
        >
          <Eraser /> Löschen
        </Button>
      </div>
    </div>
  );
});
