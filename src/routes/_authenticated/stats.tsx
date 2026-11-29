import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Flame, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { studyStatsKey, useStudyStats } from "@/hooks/use-study-stats";
import { GoalRing } from "@/components/StudySummary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/stats")({
  head: () => ({
    meta: [
      { title: "Lernstatistik – Hanzi Heft" },
      { name: "description", content: "Dein Lern-Streak, Tagesziel und Fortschritt beim Chinesisch-Lernen." },
      { property: "og:title", content: "Lernstatistik – Hanzi Heft" },
      { property: "og:description", content: "Dein Lern-Streak, Tagesziel und Fortschritt beim Chinesisch-Lernen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Stats,
});

const GOAL_PRESETS = [10, 20, 30, 50];
const weekday = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("de-DE", { weekday: "narrow" });

function Stats() {
  const { data } = useStudyStats();
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveGoal(goal: number) {
    if (!Number.isInteger(goal) || goal < 1 || goal > 1000) { toast.error("Bitte eine Zahl zwischen 1 und 1000 eingeben."); return; }
    setSaving(true);
    const { error } = await supabase.from("learning_settings").upsert({ user_id: user.id, daily_goal: goal, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error("Tagesziel konnte nicht gespeichert werden."); return; }
    setCustom("");
    toast.success(`Tagesziel: ${goal} Wörter`);
    await qc.invalidateQueries({ queryKey: studyStatsKey });
  }

  if (!data) return <main className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" /></main>;
  const max = Math.max(data.goal, ...data.recent.map((d) => d.reviews));
  const total = data.mastery.fresh + data.mastery.learning + data.mastery.mastered;
  const pct = (n: number) => (total ? `${(n / total) * 100}%` : "0%");

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 py-8">
      <Link to="/decks" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Stapel</Link>
      <h1 className="mt-2 font-display text-3xl font-bold">Lernstatistik</h1>

      <section className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-lg border bg-card p-4 text-center">
          <Flame className={`mx-auto size-8 ${data.streak ? "text-primary" : "text-muted-foreground"}`} />
          <div className="mt-1 font-display text-3xl font-bold">{data.streak}</div>
          <div className="text-sm text-muted-foreground">{data.streak === 1 ? "Tag in Folge" : "Tage in Folge"}</div>
        </div>
        <div className="flex flex-col items-center rounded-lg border bg-card p-4 text-center">
          <GoalRing value={data.todayReviews} goal={data.goal} size={72} />
          <div className="mt-1 text-sm text-muted-foreground">{data.todayReviews >= data.goal ? "Ziel erreicht 🎉" : "heute geübt"}</div>
        </div>
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold">Letzte 14 Tage</h2>
          <span className="text-sm text-muted-foreground">{data.dueCount} fällig</span>
        </div>
        <div className="mt-4 flex h-28 items-end gap-1" role="img" aria-label="Geübte Wörter pro Tag in den letzten 14 Tagen">
          {data.recent.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <div className={`w-full rounded-t-sm ${d.reviews >= data.goal ? "bg-primary" : d.reviews ? "bg-primary/45" : "bg-secondary"}`} style={{ height: `${Math.max(4, (d.reviews / max) * 96)}px` }} title={`${d.day}: ${d.reviews}`} />
              <span className="text-[10px] text-muted-foreground">{weekday(d.day)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <h2 className="font-display text-lg font-bold">Deine Wörter</h2>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-secondary">
          <div className="bg-primary" style={{ width: pct(data.mastery.mastered) }} />
          <div className="bg-primary/45" style={{ width: pct(data.mastery.learning) }} />
        </div>
        <dl className="mt-3 grid grid-cols-3 text-center">
          <div><dt className="text-sm text-muted-foreground">Neu</dt><dd className="font-display text-2xl font-bold">{data.mastery.fresh}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Im Lernen</dt><dd className="font-display text-2xl font-bold">{data.mastery.learning}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Gemeistert</dt><dd className="font-display text-2xl font-bold">{data.mastery.mastered}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">Gemeistert = in einem Modus mindestens 3 Wochen Wiederholungsabstand.</p>
      </section>

      <section className="mt-4 rounded-lg border bg-card p-4">
        <h2 className="font-display text-lg font-bold">Tagesziel</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {GOAL_PRESETS.map((g) => (
            <Button key={g} variant={data.goal === g ? "default" : "secondary"} disabled={saving} onClick={() => void saveGoal(g)} aria-pressed={data.goal === g}>{g}</Button>
          ))}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void saveGoal(Number(custom)); }}>
          <Input type="number" min={1} max={1000} placeholder="Eigenes Ziel" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Eigenes Tagesziel" />
          <Button type="submit" variant="outline" disabled={saving || !custom}>Speichern</Button>
        </form>
      </section>

      <Button asChild size="lg" className="mt-6 w-full"><Link to="/practice">Jetzt üben</Link></Button>
    </main>
  );
}
