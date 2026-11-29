import { Link } from "@tanstack/react-router";
import { ChevronRight, Flame, RotateCcw } from "lucide-react";
import { useStudyStats } from "@/hooks/use-study-stats";

export function GoalRing({ value, goal, size = 64 }: { value: number; goal: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal ? value / goal : 0);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value} von ${goal} Wörtern heute`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} className="stroke-secondary" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} strokeLinecap="round" className="stroke-primary transition-[stroke-dashoffset] duration-700"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-foreground text-[13px] font-semibold">{value}/{goal}</text>
    </svg>
  );
}

export function StudySummary() {
  const { data } = useStudyStats();
  return (
    <Link to="/stats" className="mt-6 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary" aria-label="Lernstatistik öffnen">
      <GoalRing value={data?.todayReviews ?? 0} goal={data?.goal ?? 20} />
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-1.5 font-medium">
          <Flame className={`size-5 shrink-0 ${data?.streak ? "text-primary" : "text-muted-foreground"}`} />
          {data ? (data.streak === 1 ? "1 Tag in Folge" : `${data.streak} Tage in Folge`) : "…"}
        </div>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <RotateCcw className="size-4 shrink-0" />
          {data ? `${data.dueCount} Wiederholungen fällig` : "…"}
        </div>
        <div className="text-sm text-muted-foreground">{data && data.todayReviews >= data.goal ? "Tagesziel erreicht 🎉" : "Tagesziel"}</div>
      </div>
      <ChevronRight className="size-5 text-muted-foreground" />
    </Link>
  );
}
