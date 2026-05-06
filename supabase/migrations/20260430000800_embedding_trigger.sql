-- Жор нийтлэгдэх үед автоматаар embedding үүсгэх trigger

-- 1. pgnet extension (Edge Function дуудах)
CREATE EXTENSION IF NOT EXISTS pg_net;

-- 2. Trigger function
CREATE OR REPLACE FUNCTION trigger_embedding_on_publish()
RETURNS TRIGGER AS $$
DECLARE
  supabase_url text;
  supabase_anon_key text;
BEGIN
  -- Зөвхөн is_published TRUE болоход ажиллана
  IF (NEW.is_published = true AND
     (OLD.is_published = false OR OLD.embedding IS NULL)) THEN

    supabase_url := current_setting('app.supabase_url', true);
    supabase_anon_key := current_setting('app.supabase_anon_key', true);

    IF (supabase_url IS NULL OR supabase_url = '' OR supabase_anon_key IS NULL OR supabase_anon_key = '') THEN
      RETURN NEW;
    END IF;

    PERFORM net.http_post(
      url := supabase_url || '/functions/v1/generate-embedding',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || supabase_anon_key
      ),
      body := jsonb_build_object('recipe_id', NEW.id)
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Trigger-г recipes хүснэгтэд холбох
DROP TRIGGER IF EXISTS on_recipe_published ON recipes;
CREATE TRIGGER on_recipe_published
  AFTER UPDATE ON recipes
  FOR EACH ROW
  EXECUTE FUNCTION trigger_embedding_on_publish();

-- 4. Vector similarity search function
CREATE OR REPLACE FUNCTION search_recipes_by_embedding(
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  filter_meal_type text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  name_mn text,
  meal_type meal_type,
  calories int,
  suitable_for text[],
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    r.id,
    r.name_mn,
    r.meal_type,
    r.calories,
    r.suitable_for,
    1 - (r.embedding <=> query_embedding) AS similarity
  FROM recipes r
  WHERE
    r.is_published = true
    AND r.embedding IS NOT NULL
    AND (filter_meal_type IS NULL OR r.meal_type::text = filter_meal_type)
  ORDER BY r.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- 5. Index for fast vector search
CREATE INDEX IF NOT EXISTS recipes_embedding_idx
  ON recipes
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);
