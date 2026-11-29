import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { loadAllPracticeCards } from "@/lib/practice";
import { isDue } from "@/lib/srs";
import { computeStreak, lastDays, localDay, masteryCounts } from "@/lib/stats";

export const DEFAULT_DAILY_GOAL = 20;
export const studyStatsKey = ["study-stats"] as const;

export function useStudyStats() {
  return useQuery({
    queryKey: studyStatsKey,
    queryFn: async () => {
      const today = localDay();
      const since = lastDays(today, 120)[0] ?? today;
      const [days, settings, cardCount, progress] = await Promise.all([
        supabase.from("study_days").select("day, reviews, correct").gte("day", since).order("day"),
        supabase.from("learning_settings").select("daily_goal").maybeSingle(),
        supabase.from("cards").select("id", { count: "exact", head: true }),
        loadAllPracticeCards(async (from, to) => {
          const { data, error } = await supabase.from("card_progress").select("card_id, mode, interval_days, due_at").order("card_id").order("mode").range(from, to);
          if (error) throw error;
          return data ?? [];
        }),
      ]);
      if (days.error) throw days.error;
      const byDay = new Map((days.data ?? []).map((d) => [d.day, d]));
      const now = new Date();
      const todayRow = byDay.get(today);
      return {
        today,
        goal: settings.data?.daily_goal ?? DEFAULT_DAILY_GOAL,
        todayReviews: todayRow?.reviews ?? 0,
        todayCorrect: todayRow?.correct ?? 0,
        streak: computeStreak([...byDay.values()].filter((d) => d.reviews > 0).map((d) => d.day), today),
        dueCount: progress.filter((p) => isDue(p, now)).length,
        mastery: masteryCounts(cardCount.count ?? 0, progress),
        recent: lastDays(today, 14).map((day) => ({ day, reviews: byDay.get(day)?.reviews ?? 0, correct: byDay.get(day)?.correct ?? 0 })),
      };
    },
  });
}
