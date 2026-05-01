-- Хэрэглэгчийн идсэн хоолны тэмдэглэл.
CREATE TABLE IF NOT EXISTS public.meal_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  meal_type meal_type NOT NULL,
  eaten_at timestamptz NOT NULL DEFAULT now(),
  portion_size numeric(4,2) NOT NULL DEFAULT 1.0,
  calories_consumed integer,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT meal_logs_portion_size_positive_check CHECK (portion_size > 0)
);

-- AI хүсэлтийн бүртгэл. Rate limit шалгахад ашиглана.
CREATE TABLE IF NOT EXISTS public.ai_request_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_request_logs_endpoint_not_blank_check CHECK (btrim(endpoint) <> '')
);

CREATE INDEX IF NOT EXISTS meal_logs_user_id_eaten_at_idx ON public.meal_logs (user_id, eaten_at DESC);
CREATE INDEX IF NOT EXISTS meal_logs_recipe_id_idx ON public.meal_logs (recipe_id);
CREATE INDEX IF NOT EXISTS ai_request_logs_user_id_created_at_idx ON public.ai_request_logs (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_meal_log_calories_consumed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recipe_calories integer;
BEGIN
  SELECT calories
  INTO recipe_calories
  FROM public.recipes
  WHERE id = NEW.recipe_id;

  IF recipe_calories IS NULL THEN
    RAISE EXCEPTION 'Recipe % not found', NEW.recipe_id;
  END IF;

  NEW.calories_consumed = round(recipe_calories * NEW.portion_size)::integer;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_meal_logs_calories_consumed ON public.meal_logs;
CREATE TRIGGER set_meal_logs_calories_consumed
  BEFORE INSERT OR UPDATE OF recipe_id, portion_size ON public.meal_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_meal_log_calories_consumed();

ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_request_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own meal logs" ON public.meal_logs;
CREATE POLICY "Users can view own meal logs"
  ON public.meal_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own meal logs" ON public.meal_logs;
CREATE POLICY "Users can insert own meal logs"
  ON public.meal_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own meal logs" ON public.meal_logs;
CREATE POLICY "Users can update own meal logs"
  ON public.meal_logs
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own meal logs" ON public.meal_logs;
CREATE POLICY "Users can delete own meal logs"
  ON public.meal_logs
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can manage meal logs" ON public.meal_logs;
CREATE POLICY "Service role can manage meal logs"
  ON public.meal_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own AI request logs" ON public.ai_request_logs;
CREATE POLICY "Users can view own AI request logs"
  ON public.ai_request_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own AI request logs" ON public.ai_request_logs;
CREATE POLICY "Users can insert own AI request logs"
  ON public.ai_request_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can manage AI request logs" ON public.ai_request_logs;
CREATE POLICY "Service role can manage AI request logs"
  ON public.ai_request_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
