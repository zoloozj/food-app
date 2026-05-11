-- ALTER DATABASE SET permission denied гэх Supabase хязгаарлалтаас зайлсхийхийн тулд
-- _app_secrets table ашиглан secretуудыг хадгална

-- 1. Secrets хадгалах table
CREATE TABLE IF NOT EXISTS _app_secrets (
  key   text PRIMARY KEY,
  value text NOT NULL
);

-- Зөвхөн postgres/service_role л харж чадна
REVOKE ALL ON _app_secrets FROM anon, authenticated;

-- 2. Secretуудыг оруулах
-- ⚠️ supabase_url, supabase_anon_key-г Supabase dashboard-аас авч SQL Editor-т гараар тохируулна:
--    UPDATE _app_secrets SET value = 'https://xxxx.supabase.co' WHERE key = 'supabase_url';
--    UPDATE _app_secrets SET value = 'eyJ...' WHERE key = 'supabase_anon_key';
INSERT INTO _app_secrets (key, value) VALUES
  ('supabase_url',    'https://YOUR_PROJECT.supabase.co'),
  ('supabase_anon_key', 'YOUR_ANON_KEY'),
  -- function_secret: анх тохируулагдаагүй бол санамсаргүй утга үүсгэнэ (дарахгүй)
  ('function_secret', md5(random()::text || clock_timestamp()::text))
ON CONFLICT (key) DO NOTHING;

-- 3. Хуучин trigger function устгах
DROP FUNCTION IF EXISTS trigger_embedding_on_publish() CASCADE;

-- 4. Шинэ function — _app_secrets-аас уншина
CREATE OR REPLACE FUNCTION trigger_embedding_on_publish()
RETURNS TRIGGER AS $$
DECLARE
  v_url         text;
  v_anon_key    text;
  v_secret      text;
BEGIN
  IF (NEW.is_published = true AND
     (OLD.is_published = false OR OLD.embedding IS NULL)) THEN

    SELECT value INTO v_url       FROM _app_secrets WHERE key = 'supabase_url';
    SELECT value INTO v_anon_key  FROM _app_secrets WHERE key = 'supabase_anon_key';
    SELECT value INTO v_secret    FROM _app_secrets WHERE key = 'function_secret';

    PERFORM net.http_post(
      url     := v_url || '/functions/v1/generate-embedding',
      headers := jsonb_build_object(
        'Content-Type',      'application/json',
        'Authorization',     'Bearer ' || v_anon_key,
        'x-function-secret', v_secret
      ),
      body    := jsonb_build_object('recipe_id', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Trigger дахин үүсгэх
DROP TRIGGER IF EXISTS on_recipe_published ON recipes;
CREATE TRIGGER on_recipe_published
  AFTER UPDATE ON recipes
  FOR EACH ROW
  EXECUTE FUNCTION trigger_embedding_on_publish();
