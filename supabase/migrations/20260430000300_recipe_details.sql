-- Жорын орцын дэлгэрэнгүй.
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE RESTRICT,
  amount numeric(8,2) NOT NULL,
  unit text NOT NULL,
  notes_mn text,
  sort_order integer NOT NULL DEFAULT 0,
  CONSTRAINT recipe_ingredients_amount_positive_check CHECK (amount > 0),
  CONSTRAINT recipe_ingredients_unit_not_blank_check CHECK (btrim(unit) <> ''),
  CONSTRAINT recipe_ingredients_recipe_ingredient_unique UNIQUE (recipe_id, ingredient_id)
);

-- Жорын алхмууд.
CREATE TABLE IF NOT EXISTS public.recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  step_number integer NOT NULL,
  instruction_mn text NOT NULL,
  duration_minutes integer,
  image_url text,
  CONSTRAINT recipe_steps_step_number_positive_check CHECK (step_number > 0),
  CONSTRAINT recipe_steps_duration_nonnegative_check CHECK (duration_minutes IS NULL OR duration_minutes >= 0),
  CONSTRAINT recipe_steps_instruction_not_blank_check CHECK (btrim(instruction_mn) <> ''),
  CONSTRAINT recipe_steps_recipe_step_number_unique UNIQUE (recipe_id, step_number)
);

CREATE INDEX IF NOT EXISTS recipe_ingredients_recipe_id_idx ON public.recipe_ingredients (recipe_id);
CREATE INDEX IF NOT EXISTS recipe_steps_recipe_id_idx ON public.recipe_steps (recipe_id);

ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published recipe ingredients" ON public.recipe_ingredients;
CREATE POLICY "Public can view published recipe ingredients"
  ON public.recipe_ingredients
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
        AND recipes.is_published = true
    )
  );

DROP POLICY IF EXISTS "Service role can manage recipe ingredients" ON public.recipe_ingredients;
CREATE POLICY "Service role can manage recipe ingredients"
  ON public.recipe_ingredients
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view published recipe steps" ON public.recipe_steps;
CREATE POLICY "Public can view published recipe steps"
  ON public.recipe_steps
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.recipes
      WHERE recipes.id = recipe_steps.recipe_id
        AND recipes.is_published = true
    )
  );

DROP POLICY IF EXISTS "Service role can manage recipe steps" ON public.recipe_steps;
CREATE POLICY "Service role can manage recipe steps"
  ON public.recipe_steps
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
