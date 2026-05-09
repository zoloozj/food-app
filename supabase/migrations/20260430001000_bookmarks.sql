CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  collection text NOT NULL DEFAULT 'default',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookmarks_recipe ON public.bookmarks(recipe_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_collection ON public.bookmarks(user_id, collection);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users own bookmarks" ON public.bookmarks;
CREATE POLICY "Users own bookmarks"
  ON public.bookmarks FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE VIEW public.user_bookmarks
WITH (security_invoker = true)
AS
SELECT
  b.id AS bookmark_id,
  b.user_id,
  b.collection,
  b.notes,
  b.created_at AS bookmarked_at,
  r.id,
  r.name_mn,
  r.name_en,
  r.meal_type,
  r.calories,
  r.protein_g,
  r.carbs_g,
  r.fat_g,
  r.suitable_for,
  r.avoid_if,
  r.prep_minutes,
  r.difficulty,
  r.image_url,
  r.description_mn,
  r.instructions_mn
FROM public.bookmarks b
JOIN public.recipes r ON r.id = b.recipe_id
WHERE r.is_published = true;
