ALTER TABLE public.card_progress
  ADD COLUMN due_at timestamptz,
  ADD COLUMN interval_days real NOT NULL DEFAULT 0,
  ADD COLUMN ease real NOT NULL DEFAULT 2.5;
CREATE INDEX card_progress_user_due_idx ON public.card_progress (user_id, due_at);

CREATE TABLE public.study_days (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  day date NOT NULL,
  reviews integer NOT NULL DEFAULT 0,
  correct integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_days TO authenticated;
GRANT ALL ON public.study_days TO service_role;
ALTER TABLE public.study_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own study days" ON public.study_days FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.learning_settings (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  daily_goal integer NOT NULL DEFAULT 20 CHECK (daily_goal BETWEEN 1 AND 1000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_settings TO authenticated;
GRANT ALL ON public.learning_settings TO service_role;
ALTER TABLE public.learning_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own learning settings" ON public.learning_settings FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.record_review(p_day date, p_correct boolean)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  INSERT INTO public.study_days (user_id, day, reviews, correct)
  SELECT auth.uid(), p_day, 1, CASE WHEN p_correct THEN 1 ELSE 0 END
  WHERE auth.uid() IS NOT NULL AND p_day BETWEEN current_date - 1 AND current_date + 1
  ON CONFLICT (user_id, day) DO UPDATE
    SET reviews = public.study_days.reviews + 1,
        correct = public.study_days.correct + EXCLUDED.correct;
$$;
REVOKE ALL ON FUNCTION public.record_review(date, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_review(date, boolean) TO authenticated;