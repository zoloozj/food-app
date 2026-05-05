-- Хэрэглэгчийн хайлтын түүх.
-- Mobile дээр "Сүүлд хайсан" хэсэгт харуулна.
CREATE TABLE IF NOT EXISTS public.search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  query text NOT NULL,
  result_count int NOT NULL DEFAULT 0,
  clicked_recipe_id uuid REFERENCES public.recipes(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT search_history_query_not_blank CHECK (btrim(query) <> '')
);

CREATE INDEX IF NOT EXISTS idx_search_history_user
  ON public.search_history(user_id, created_at DESC);

ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own search history" ON public.search_history;
CREATE POLICY "Users own search history"
  ON public.search_history FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can manage search history" ON public.search_history;
CREATE POLICY "Service role can manage search history"
  ON public.search_history FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
