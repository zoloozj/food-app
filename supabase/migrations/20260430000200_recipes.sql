-- Жорын үндсэн хүснэгт.
CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_mn text NOT NULL,
  name_en text,
  category recipe_category NOT NULL DEFAULT 'mongol',
  meal_type meal_type NOT NULL,
  calories integer NOT NULL DEFAULT 0,
  protein_g numeric(6,2) NOT NULL DEFAULT 0,
  carbs_g numeric(6,2) NOT NULL DEFAULT 0,
  fat_g numeric(6,2) NOT NULL DEFAULT 0,
  suitable_for text[] NOT NULL DEFAULT '{}',
  avoid_if text[] NOT NULL DEFAULT '{}',
  prep_minutes integer NOT NULL DEFAULT 30,
  difficulty difficulty_level NOT NULL DEFAULT 'easy',
  image_url text,
  description_mn text,
  instructions_mn text,
  is_published boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz,
  CONSTRAINT recipes_calories_nonnegative_check CHECK (calories >= 0),
  CONSTRAINT recipes_protein_nonnegative_check CHECK (protein_g >= 0),
  CONSTRAINT recipes_carbs_nonnegative_check CHECK (carbs_g >= 0),
  CONSTRAINT recipes_fat_nonnegative_check CHECK (fat_g >= 0),
  CONSTRAINT recipes_prep_minutes_positive_check CHECK (prep_minutes > 0),
  CONSTRAINT recipes_view_count_nonnegative_check CHECK (view_count >= 0)
);

CREATE INDEX IF NOT EXISTS recipes_meal_type_idx ON public.recipes (meal_type);
CREATE INDEX IF NOT EXISTS recipes_category_idx ON public.recipes (category);
CREATE INDEX IF NOT EXISTS recipes_is_published_idx ON public.recipes (is_published);
CREATE INDEX IF NOT EXISTS recipes_suitable_for_gin_idx ON public.recipes USING gin (suitable_for);
CREATE INDEX IF NOT EXISTS recipes_calories_idx ON public.recipes (calories);

-- updated_at талбарыг автоматаар шинэчлэх shared function.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_recipes_updated_at ON public.recipes;
CREATE TRIGGER set_recipes_updated_at
  BEFORE UPDATE ON public.recipes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published recipes" ON public.recipes;
CREATE POLICY "Public can view published recipes"
  ON public.recipes
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Service role can manage recipes" ON public.recipes;
CREATE POLICY "Service role can manage recipes"
  ON public.recipes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
