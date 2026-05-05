DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'recipe_category') THEN
    CREATE TYPE recipe_category AS ENUM ('mongol', 'vegan', 'vegetarian', 'italian', 'asian', 'indian', 'fitness', 'kids', 'world');
  END IF;
END
$$;

ALTER TABLE public.recipes
  ADD COLUMN IF NOT EXISTS category recipe_category NOT NULL DEFAULT 'mongol';

CREATE INDEX IF NOT EXISTS recipes_category_idx ON public.recipes (category);
