-- Орцын үндсэн сан.
CREATE TABLE IF NOT EXISTS public.ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_mn text NOT NULL UNIQUE,
  name_en text,
  category text NOT NULL,
  calories_per_100g numeric(6,2) NOT NULL DEFAULT 0,
  protein_per_100g numeric(5,2) NOT NULL DEFAULT 0,
  carbs_per_100g numeric(5,2) NOT NULL DEFAULT 0,
  fat_per_100g numeric(5,2) NOT NULL DEFAULT 0,
  is_allergen boolean NOT NULL DEFAULT false,
  store_section text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ingredients_category_check CHECK (
    category IN ('meat', 'vegetable', 'dairy', 'grain', 'fruit', 'spice', 'oil', 'other')
  ),
  CONSTRAINT ingredients_calories_nonnegative_check CHECK (calories_per_100g >= 0),
  CONSTRAINT ingredients_protein_nonnegative_check CHECK (protein_per_100g >= 0),
  CONSTRAINT ingredients_carbs_nonnegative_check CHECK (carbs_per_100g >= 0),
  CONSTRAINT ingredients_fat_nonnegative_check CHECK (fat_per_100g >= 0)
);

CREATE INDEX IF NOT EXISTS ingredients_category_idx ON public.ingredients (category);
CREATE INDEX IF NOT EXISTS ingredients_is_allergen_idx ON public.ingredients (is_allergen);

ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view ingredients" ON public.ingredients;
CREATE POLICY "Public can view ingredients"
  ON public.ingredients
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Service role can manage ingredients" ON public.ingredients;
CREATE POLICY "Service role can manage ingredients"
  ON public.ingredients
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
