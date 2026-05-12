-- Single category → multi-category array
ALTER TABLE recipes
  ADD COLUMN IF NOT EXISTS categories recipe_category[] NOT NULL DEFAULT '{}';

-- Existing rows: backfill from single category field
UPDATE recipes SET categories = ARRAY[category] WHERE categories = '{}';

-- GIN index for fast array containment queries
CREATE INDEX IF NOT EXISTS recipes_categories_gin_idx ON recipes USING gin(categories);
